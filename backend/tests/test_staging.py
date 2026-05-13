"""NXLP GRID — Staging mode tests (iteration 2)
Covers: staging gate, invite-code registration, admin invites/users,
deactivation flow, and verifies existing flows still work.
"""
import os
import uuid
import pytest

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://industrial-nexus-17.preview.emergentagent.com").rstrip("/")

CORRECT_PASS = "NXLP-STAGING-2047"
INITIAL_INVITE = "GRID-PARTNER-001"


# ===================== Staging Gate =====================
class TestStagingGate:
    def test_status(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/staging/status")
        assert r.status_code == 200
        body = r.json()
        assert body.get("environment") == "staging"
        assert body.get("restricted") is True

    def test_verify_correct(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/staging/verify", json={"passcode": CORRECT_PASS})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("ok") is True
        assert body.get("grant") == "staging-verified"

    def test_verify_wrong(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/staging/verify", json={"passcode": "WRONG"})
        assert r.status_code == 403
        assert "Invalid staging passcode" in r.json().get("detail", "")


# ===================== Invite-only Registration =====================
class TestInviteRegistration:
    def test_register_missing_invite(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST NoInvite",
            "email": f"TEST_noinv_{uuid.uuid4().hex[:6]}@nxlpgrid.in",
            "password": "Pass@1234",
            "role": "industry",
        })
        assert r.status_code == 422, f"Expected 422 validation, got {r.status_code}: {r.text}"

    def test_register_invalid_invite(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST BadInvite",
            "email": f"TEST_bad_{uuid.uuid4().hex[:6]}@nxlpgrid.in",
            "password": "Pass@1234",
            "role": "industry",
            "invite_code": "GRID-NOTREAL-XXXX",
        })
        assert r.status_code == 403
        assert "Invalid or already-used invite code" in r.json().get("detail", "")

    def test_register_with_admin_minted_invite_and_consumes_it(self, api_client, auth_headers):
        # Mint a fresh invite via admin endpoint
        mint = api_client.post(f"{BASE_URL}/api/admin/invites",
                               headers=auth_headers,
                               json={"label": "TEST mint", "role_hint": "industry"})
        assert mint.status_code == 200, mint.text
        invite = mint.json()
        code = invite["code"]
        import re
        assert re.match(r"^GRID-[A-Z0-9]{4}-[A-Z0-9]{4}$", code), f"Bad code pattern: {code}"
        assert invite["active"] is True
        assert invite["used_by"] is None

        # Register with this invite
        email = f"TEST_reg_{uuid.uuid4().hex[:6]}@nxlpgrid.in"
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST Reg",
            "email": email,
            "password": "Pass@1234",
            "role": "industry",
            "organization": "TEST Org",
            "country": "India",
            "invite_code": code,
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert "access_token" in data
        assert data["user"]["email"] == email.lower()

        # Reuse should fail (already used)
        r2 = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST Reuse",
            "email": f"TEST_reuse_{uuid.uuid4().hex[:6]}@nxlpgrid.in",
            "password": "Pass@1234",
            "role": "industry",
            "invite_code": code,
        })
        assert r2.status_code == 403
        assert "Invalid or already-used" in r2.json().get("detail", "")


# ===================== Admin: Invites =====================
class TestAdminInvites:
    def test_list_invites_no_auth(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/admin/invites")
        assert r.status_code == 401

    def test_list_invites_non_admin(self, api_client):
        # Create a non-admin via fresh invite
        mint_headers_admin = api_client.post(f"{BASE_URL}/api/auth/login",
                                             json={"email": "admin@nxlpgrid.in", "password": "NxlpGrid@2047"})
        admin_token = mint_headers_admin.json()["access_token"]
        ah = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}
        mint = api_client.post(f"{BASE_URL}/api/admin/invites", headers=ah, json={"label": "TEST nonadmin"})
        code = mint.json()["code"]

        reg = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST NonAdmin",
            "email": f"TEST_na_{uuid.uuid4().hex[:6]}@nxlpgrid.in",
            "password": "Pass@1234",
            "role": "industry",
            "invite_code": code,
        })
        assert reg.status_code == 200
        non_admin_token = reg.json()["access_token"]

        r = api_client.get(f"{BASE_URL}/api/admin/invites",
                           headers={"Authorization": f"Bearer {non_admin_token}"})
        assert r.status_code == 403
        assert "Chamber admin clearance required" in r.json().get("detail", "")

    def test_list_invites_admin_contains_initial(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/admin/invites", headers=auth_headers)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        codes = {i["code"] for i in items}
        assert INITIAL_INVITE in codes, f"Missing initial invite, got {list(codes)[:5]}"
        for i in items:
            assert "_id" not in i

    def test_revoke_invite(self, api_client, auth_headers):
        mint = api_client.post(f"{BASE_URL}/api/admin/invites",
                               headers=auth_headers, json={"label": "TEST revoke"})
        code = mint.json()["code"]
        rev = api_client.delete(f"{BASE_URL}/api/admin/invites/{code}", headers=auth_headers)
        assert rev.status_code == 200
        assert rev.json().get("revoked") is True

        # Verify active=false in list
        items = api_client.get(f"{BASE_URL}/api/admin/invites", headers=auth_headers).json()
        revoked = next(i for i in items if i["code"] == code)
        assert revoked["active"] is False


# ===================== Admin: Users =====================
class TestAdminUsers:
    def test_list_users_admin(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/admin/users", headers=auth_headers)
        assert r.status_code == 200
        users = r.json()
        assert isinstance(users, list) and len(users) >= 1
        for u in users:
            assert "password_hash" not in u
            assert "_id" not in u
        # Admin should be in list
        emails = {u["email"] for u in users}
        assert "admin@nxlpgrid.in" in emails

    def test_toggle_self_forbidden(self, api_client, auth_headers):
        # Find admin id
        users = api_client.get(f"{BASE_URL}/api/admin/users", headers=auth_headers).json()
        admin = next(u for u in users if u["email"] == "admin@nxlpgrid.in")
        r = api_client.post(f"{BASE_URL}/api/admin/users/{admin['id']}/toggle-active",
                            headers=auth_headers, json={})
        assert r.status_code == 400
        assert "yourself" in r.json().get("detail", "").lower()

    def test_toggle_user_and_login_blocked(self, api_client, auth_headers):
        # Mint invite, register, then deactivate, then login
        mint = api_client.post(f"{BASE_URL}/api/admin/invites",
                               headers=auth_headers, json={"label": "TEST deact"})
        code = mint.json()["code"]
        email = f"TEST_deact_{uuid.uuid4().hex[:6]}@nxlpgrid.in"
        password = "Pass@1234"
        reg = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST Deact", "email": email, "password": password,
            "role": "industry", "invite_code": code,
        })
        assert reg.status_code == 200
        uid = reg.json()["user"]["id"]

        # Login should work before deactivation
        lg = api_client.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
        assert lg.status_code == 200

        # Toggle to deactivate
        tg = api_client.post(f"{BASE_URL}/api/admin/users/{uid}/toggle-active",
                             headers=auth_headers, json={})
        assert tg.status_code == 200
        assert tg.json().get("active") is False

        # Login should now fail with 403
        lg2 = api_client.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
        assert lg2.status_code == 403
        assert "deactivated" in lg2.json().get("detail", "").lower()

        # Toggle back (cleanup) and verify
        tg2 = api_client.post(f"{BASE_URL}/api/admin/users/{uid}/toggle-active",
                              headers=auth_headers, json={})
        assert tg2.status_code == 200
        assert tg2.json().get("active") is True


# ===================== Existing flows still work =====================
class TestExistingFlows:
    def test_delegations(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/delegations", headers=auth_headers)
        assert r.status_code == 200
        assert len(r.json()) >= 8

    def test_ddi(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/dashboard/ddi", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        assert 0 <= d["ddi_score"] <= 100

    def test_ai_recommend(self, api_client, auth_headers):
        r = api_client.post(f"{BASE_URL}/api/ai/recommend", headers=auth_headers,
                            json={"delegation_country": "Japan", "sector": "Aerospace",
                                  "requirement": "Tier-2 precision forging"},
                            timeout=90)
        assert r.status_code == 200
        data = r.json()
        assert "summary" in data
        assert isinstance(data["recommendations"], list) and len(data["recommendations"]) >= 1
