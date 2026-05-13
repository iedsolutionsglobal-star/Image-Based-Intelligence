"""NXLP GRID — Backend API tests"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://industrial-nexus-17.preview.emergentagent.com").rstrip("/")


# ===== Auth =====
class TestAuth:
    def test_root(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        assert r.json().get("platform") == "NXLP GRID"

    def test_login_admin(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login",
                            json={"email": "admin@nxlpgrid.in", "password": "NxlpGrid@2047"})
        assert r.status_code == 200
        data = r.json()
        assert "access_token" in data
        assert data["user"]["role"] == "chamber_admin"
        assert data["user"]["email"] == "admin@nxlpgrid.in"
        assert "_id" not in data["user"]

    def test_login_invalid(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login",
                            json={"email": "admin@nxlpgrid.in", "password": "wrong"})
        assert r.status_code == 401

    def test_register_and_me(self, api_client, auth_headers):
        # Mint invite first (staging mode requires invite_code)
        mint = api_client.post(f"{BASE_URL}/api/admin/invites",
                               headers=auth_headers, json={"label": "TEST reg+me"})
        assert mint.status_code == 200
        code = mint.json()["code"]
        email = f"TEST_{uuid.uuid4().hex[:8]}@nxlpgrid.in"
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST User", "email": email, "password": "Pass@1234",
            "role": "industry", "organization": "TEST Org", "country": "India",
            "invite_code": code,
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["user"]["role"] == "industry"
        token = data["access_token"]

        me = api_client.get(f"{BASE_URL}/api/auth/me",
                            headers={"Authorization": f"Bearer {token}"})
        assert me.status_code == 200
        assert me.json()["email"] == email.lower()

    def test_me_requires_auth(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401


# ===== Delegations =====
class TestDelegations:
    def test_list_delegations(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/delegations", headers=auth_headers)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 8, f"Expected >=8 delegations, got {len(items)}"
        countries = {d["country"] for d in items}
        for c in ["Japan", "UAE", "Germany", "Taiwan", "France", "South Korea", "Israel", "Singapore"]:
            assert c in countries, f"Missing seeded country {c}"
        # No _id field
        for d in items:
            assert "_id" not in d

    def test_get_delegation_with_mous(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/delegations", headers=auth_headers)
        japan = next(d for d in r.json() if d["country"] == "Japan")
        detail = api_client.get(f"{BASE_URL}/api/delegations/{japan['id']}", headers=auth_headers)
        assert detail.status_code == 200
        body = detail.json()
        assert "mous" in body and "outcomes" in body
        assert isinstance(body["mous"], list) and len(body["mous"]) >= 1
        assert "_id" not in body


# ===== MoUs / advance =====
class TestMoUs:
    def test_advance_stage(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/mous", headers=auth_headers)
        assert r.status_code == 200
        mous = r.json()
        # Pick the Korea Smart Port (currently 'signed')
        target = next((m for m in mous if "Korea Smart Port" in m["title"]), mous[0])
        prev_history = len(target.get("stage_history", []))

        adv = api_client.post(f"{BASE_URL}/api/mous/{target['id']}/advance",
                              headers=auth_headers,
                              json={"stage": "pilot_project_started", "note": "TEST advance"})
        assert adv.status_code == 200, adv.text
        assert adv.json()["stage"] == "pilot_project_started"

        # Verify persistence
        check = api_client.get(f"{BASE_URL}/api/delegations/{target['delegation_id']}",
                               headers=auth_headers)
        assert check.status_code == 200
        updated = next(m for m in check.json()["mous"] if m["id"] == target["id"])
        assert updated["current_stage"] == "pilot_project_started"
        assert len(updated["stage_history"]) == prev_history + 1

    def test_advance_invalid_stage(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/mous", headers=auth_headers)
        mou_id = r.json()[0]["id"]
        bad = api_client.post(f"{BASE_URL}/api/mous/{mou_id}/advance",
                              headers=auth_headers, json={"stage": "not_a_stage"})
        assert bad.status_code == 400


# ===== Capability =====
class TestCapability:
    def test_capability_nodes(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/capability/nodes", headers=auth_headers)
        assert r.status_code == 200
        nodes = r.json()
        assert len(nodes) >= 15, f"Expected ~18 nodes, got {len(nodes)}"
        names = {n["name"] for n in nodes}
        assert any("IIT Gandhinagar" in n for n in names)
        assert any("ISRO SAC" in n for n in names)
        assert any("Dholera" in n for n in names)
        for n in nodes:
            assert "_id" not in n

    def test_capability_heatmap(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/capability/heatmap", headers=auth_headers)
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list) and len(rows) > 0
        row = rows[0]
        for key in ["sector", "district", "count", "avg_score"]:
            assert key in row


# ===== Dashboard =====
class TestDashboard:
    def test_ddi(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/dashboard/ddi", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        assert 0 <= d["ddi_score"] <= 100
        for key in ["delegations_count", "mous_count", "investment_realized_usd_m",
                    "exports_generated_usd_m", "jobs_created", "msmes_onboarded"]:
            assert key in d
        assert d["delegations_count"] >= 8
        assert d["mous_count"] >= 7

    def test_alerts(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/dashboard/alerts", headers=auth_headers)
        assert r.status_code == 200
        body = r.json()
        assert "dormant_mous" in body
        # Korea Smart Port should be dormant (>60 days from 2025-07-11)
        # NOTE: after test_advance_stage runs, Korea may be no longer dormant.
        # So just assert structure.
        assert isinstance(body["dormant_mous"], list)

    def test_activity(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/dashboard/activity", headers=auth_headers)
        assert r.status_code == 200
        feed = r.json()
        assert isinstance(feed, list) and len(feed) > 0
        types = {item["type"] for item in feed}
        assert "delegation" in types or "mou_stage" in types
        # Verify sort desc by date
        dates = [item["date"] for item in feed]
        assert dates == sorted(dates, reverse=True)


# ===== AI =====
class TestAI:
    def test_ai_recommend(self, api_client, auth_headers):
        r = api_client.post(f"{BASE_URL}/api/ai/recommend",
                            headers=auth_headers,
                            json={"delegation_country": "Japan",
                                  "sector": "Aerospace",
                                  "requirement": "Tier-2 precision forging supplier"},
                            timeout=90)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "summary" in data and isinstance(data["summary"], str)
        assert "recommendations" in data
        assert isinstance(data["recommendations"], list)
        assert len(data["recommendations"]) >= 1
        rec = data["recommendations"][0]
        for key in ["name", "match_score"]:
            assert key in rec
