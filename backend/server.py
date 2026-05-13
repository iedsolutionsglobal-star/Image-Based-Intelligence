from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt as pyjwt
import asyncio

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Mongo
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGO = "HS256"
JWT_EXP_DAYS = 7
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
STAGING_PASSCODE = os.environ.get('STAGING_PASSCODE', 'NXLP-STAGING-2047')
INITIAL_INVITE_CODE = os.environ.get('INITIAL_INVITE_CODE', 'GRID-PARTNER-001')
ENVIRONMENT = os.environ.get('ENVIRONMENT', 'staging')

app = FastAPI(title="NXLP GRID API", docs_url=None, redoc_url=None, openapi_url=None)
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

# ====================== MODELS ======================

ROLE_VALUES = [
    "chamber_admin", "government_official", "industry", "msme",
    "startup", "academia", "investor", "foreign_delegate", "strategic_partner"
]

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Literal["chamber_admin", "government_official", "industry", "msme",
                  "startup", "academia", "investor", "foreign_delegate", "strategic_partner"]
    organization: Optional[str] = None
    country: Optional[str] = "India"
    invite_code: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    organization: Optional[str] = None
    country: Optional[str] = None
    created_at: str
    active: bool = True

class StagingVerify(BaseModel):
    passcode: str

class InviteCreate(BaseModel):
    label: Optional[str] = ""
    role_hint: Optional[str] = ""

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

MOU_LIFECYCLE_STAGES = [
    "signed", "discussion_initiated", "working_group_formed",
    "pilot_project_started", "commercial_evaluation",
    "production_integration", "export_outcome", "strategic_partnership"
]

class Delegation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    country: str
    country_code: str
    sector: str
    visit_date: str
    status: Literal["scheduled", "in_progress", "completed", "dormant"] = "scheduled"
    strategic_importance: Literal["critical", "high", "medium", "low"] = "high"
    lead_organization: str
    participants_count: int = 0
    summary: str
    expected_investment_usd_m: float = 0
    expected_jobs: int = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DelegationCreate(BaseModel):
    title: str
    country: str
    country_code: str
    sector: str
    visit_date: str
    strategic_importance: Optional[str] = "high"
    lead_organization: str
    participants_count: Optional[int] = 0
    summary: str
    expected_investment_usd_m: Optional[float] = 0
    expected_jobs: Optional[int] = 0

class MoU(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    delegation_id: str
    title: str
    country: str
    sector: str
    stakeholders: List[str] = []
    expected_investment_usd_m: float = 0
    expected_timeline_months: int = 12
    strategic_importance: Literal["critical", "high", "medium", "low"] = "high"
    production_potential: str = ""
    technology_transfer: str = ""
    export_impact_usd_m: float = 0
    current_stage: str = "signed"
    stage_history: List[dict] = []
    signed_date: str
    last_activity_date: str
    dormancy_days: int = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class MoUCreate(BaseModel):
    delegation_id: str
    title: str
    country: str
    sector: str
    stakeholders: List[str] = []
    expected_investment_usd_m: float = 0
    expected_timeline_months: int = 12
    strategic_importance: str = "high"
    production_potential: str = ""
    technology_transfer: str = ""
    export_impact_usd_m: float = 0
    signed_date: str

class StageUpdate(BaseModel):
    stage: str
    note: Optional[str] = ""

class CapabilityNode(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: Literal["msme", "industry", "startup", "institution", "lab", "port", "industrial_park", "semiconductor_zone", "defence_ecosystem"]
    sector: str
    district: str
    state: str = "Gujarat"
    export_ready: bool = False
    capability_score: int = 50  # 0-100
    description: str = ""
    tags: List[str] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Outcome(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    mou_id: str
    delegation_id: str
    investment_realized_usd_m: float = 0
    exports_generated_usd_m: float = 0
    jobs_created: int = 0
    production_value_usd_m: float = 0
    startups_integrated: int = 0
    msmes_onboarded: int = 0
    institutional_collaborations: int = 0
    tech_transfers_completed: int = 0
    recorded_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AIRecommendRequest(BaseModel):
    delegation_country: str
    requirement: str
    sector: str

class AIRecommendResponse(BaseModel):
    summary: str
    recommendations: List[dict]

# ====================== HELPERS ======================

def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_jwt(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Missing token")
    try:
        payload = pyjwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload.get("sub")
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        if user.get("active") is False:
            raise HTTPException(status_code=403, detail="Account deactivated")
        return user
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(current=Depends(get_current_user)):
    if current.get("role") != "chamber_admin":
        raise HTTPException(status_code=403, detail="Chamber admin clearance required")
    return current

# ====================== STAGING GATE ======================

@api_router.get("/staging/status")
async def staging_status():
    return {"environment": ENVIRONMENT, "restricted": True}

@api_router.post("/staging/verify")
async def staging_verify(payload: StagingVerify):
    if payload.passcode != STAGING_PASSCODE:
        raise HTTPException(status_code=403, detail="Invalid staging passcode")
    # Return an opaque grant that the client will store; we don't verify it server-side
    # because the real protection is at the auth layer. This gate keeps casual visitors out.
    return {"ok": True, "grant": "staging-verified", "environment": ENVIRONMENT}

# ====================== AUTH ======================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(payload: UserCreate):
    # Validate invite code
    invite = await db.invites.find_one({"code": payload.invite_code.strip(), "active": True, "used_by": None})
    if not invite:
        raise HTTPException(status_code=403, detail="Invalid or already-used invite code")
    existing = await db.users.find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "id": user_id,
        "name": payload.name,
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "organization": payload.organization,
        "country": payload.country,
        "created_at": now_iso,
        "active": True,
        "invite_code_used": payload.invite_code.strip(),
    }
    await db.users.insert_one(user_doc)
    await db.invites.update_one(
        {"code": payload.invite_code.strip()},
        {"$set": {"used_by": user_id, "used_at": now_iso}}
    )
    token = create_jwt(user_id, payload.role)
    user_out = UserOut(
        id=user_id, name=payload.name, email=payload.email.lower(),
        role=payload.role, organization=payload.organization,
        country=payload.country, created_at=now_iso, active=True
    )
    return TokenResponse(access_token=token, user=user_out)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(payload: UserLogin):
    user = await db.users.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.get("active") is False:
        raise HTTPException(status_code=403, detail="Account deactivated")
    token = create_jwt(user["id"], user["role"])
    user_out = UserOut(
        id=user["id"], name=user["name"], email=user["email"],
        role=user["role"], organization=user.get("organization"),
        country=user.get("country"), created_at=user["created_at"],
        active=user.get("active", True),
    )
    return TokenResponse(access_token=token, user=user_out)

@api_router.get("/auth/me", response_model=UserOut)
async def me(current=Depends(get_current_user)):
    return UserOut(
        id=current["id"], name=current["name"], email=current["email"],
        role=current["role"], organization=current.get("organization"),
        country=current.get("country"), created_at=current["created_at"],
        active=current.get("active", True),
    )

# ====================== ADMIN: INVITES & USERS ======================

@api_router.get("/admin/invites")
async def list_invites(admin=Depends(require_admin)):
    items = await db.invites.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items

@api_router.post("/admin/invites")
async def create_invite(payload: InviteCreate, admin=Depends(require_admin)):
    # Generate a memorable code: GRID-XXXX-XXXX
    import secrets, string
    alphabet = string.ascii_uppercase + string.digits
    code = f"GRID-{''.join(secrets.choice(alphabet) for _ in range(4))}-{''.join(secrets.choice(alphabet) for _ in range(4))}"
    doc = {
        "code": code,
        "label": payload.label or "",
        "role_hint": payload.role_hint or "",
        "active": True,
        "used_by": None,
        "used_at": None,
        "created_by": admin["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.invites.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.delete("/admin/invites/{code}")
async def revoke_invite(code: str, admin=Depends(require_admin)):
    res = await db.invites.update_one({"code": code}, {"$set": {"active": False}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Invite not found")
    return {"ok": True, "code": code, "revoked": True}

@api_router.get("/admin/users")
async def list_users(admin=Depends(require_admin)):
    items = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(500)
    return items

@api_router.post("/admin/users/{user_id}/toggle-active")
async def toggle_user(user_id: str, admin=Depends(require_admin)):
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot deactivate yourself")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    new_active = not user.get("active", True)
    await db.users.update_one({"id": user_id}, {"$set": {"active": new_active}})
    return {"ok": True, "user_id": user_id, "active": new_active}

# ====================== DELEGATIONS ======================

@api_router.get("/delegations")
async def list_delegations(country: Optional[str] = None, sector: Optional[str] = None, status: Optional[str] = None, current=Depends(get_current_user)):
    query = {}
    if country:
        query["country"] = country
    if sector:
        query["sector"] = sector
    if status:
        query["status"] = status
    items = await db.delegations.find(query, {"_id": 0}).sort("visit_date", -1).to_list(500)
    return items

@api_router.post("/delegations")
async def create_delegation(payload: DelegationCreate, current=Depends(get_current_user)):
    obj = Delegation(**payload.model_dump())
    await db.delegations.insert_one(obj.model_dump())
    return obj.model_dump()

@api_router.get("/delegations/{delegation_id}")
async def get_delegation(delegation_id: str, current=Depends(get_current_user)):
    item = await db.delegations.find_one({"id": delegation_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Not found")
    mous = await db.mous.find({"delegation_id": delegation_id}, {"_id": 0}).to_list(100)
    outcomes = await db.outcomes.find({"delegation_id": delegation_id}, {"_id": 0}).to_list(100)
    item["mous"] = mous
    item["outcomes"] = outcomes
    return item

# ====================== MoUs ======================

@api_router.get("/mous")
async def list_mous(current=Depends(get_current_user)):
    items = await db.mous.find({}, {"_id": 0}).sort("signed_date", -1).to_list(500)
    return items

@api_router.post("/mous")
async def create_mou(payload: MoUCreate, current=Depends(get_current_user)):
    obj = MoU(**payload.model_dump(), last_activity_date=payload.signed_date,
              stage_history=[{"stage": "signed", "date": payload.signed_date, "note": "MoU signed"}])
    await db.mous.insert_one(obj.model_dump())
    return obj.model_dump()

@api_router.post("/mous/{mou_id}/advance")
async def advance_stage(mou_id: str, payload: StageUpdate, current=Depends(get_current_user)):
    if payload.stage not in MOU_LIFECYCLE_STAGES:
        raise HTTPException(status_code=400, detail="Invalid stage")
    mou = await db.mous.find_one({"id": mou_id}, {"_id": 0})
    if not mou:
        raise HTTPException(status_code=404, detail="MoU not found")
    now_iso = datetime.now(timezone.utc).isoformat()
    history = mou.get("stage_history", [])
    history.append({"stage": payload.stage, "date": now_iso, "note": payload.note or ""})
    await db.mous.update_one(
        {"id": mou_id},
        {"$set": {"current_stage": payload.stage, "stage_history": history,
                  "last_activity_date": now_iso, "dormancy_days": 0}}
    )
    return {"ok": True, "stage": payload.stage}

# ====================== CAPABILITY ======================

@api_router.get("/capability/nodes")
async def list_nodes(sector: Optional[str] = None, district: Optional[str] = None, current=Depends(get_current_user)):
    query = {}
    if sector:
        query["sector"] = sector
    if district:
        query["district"] = district
    items = await db.capability_nodes.find(query, {"_id": 0}).to_list(1000)
    return items

@api_router.get("/capability/heatmap")
async def capability_heatmap(current=Depends(get_current_user)):
    pipeline = [
        {"$group": {
            "_id": {"sector": "$sector", "district": "$district"},
            "count": {"$sum": 1},
            "avg_score": {"$avg": "$capability_score"},
            "export_ready": {"$sum": {"$cond": ["$export_ready", 1, 0]}},
        }}
    ]
    rows = await db.capability_nodes.aggregate(pipeline).to_list(1000)
    out = [
        {
            "sector": r["_id"]["sector"],
            "district": r["_id"]["district"],
            "count": r["count"],
            "avg_score": round(r["avg_score"], 1),
            "export_ready": r["export_ready"],
        }
        for r in rows
    ]
    return out

# ====================== DASHBOARDS / DDI ======================

@api_router.get("/dashboard/ddi")
async def ddi(current=Depends(get_current_user)):
    delegations_count = await db.delegations.count_documents({})
    mous_count = await db.mous.count_documents({})
    active_partnerships = await db.mous.count_documents({"current_stage": "strategic_partnership"})

    pipeline = [{"$group": {
        "_id": None,
        "investment_realized": {"$sum": "$investment_realized_usd_m"},
        "exports_generated": {"$sum": "$exports_generated_usd_m"},
        "jobs_created": {"$sum": "$jobs_created"},
        "production_value": {"$sum": "$production_value_usd_m"},
        "startups_integrated": {"$sum": "$startups_integrated"},
        "msmes_onboarded": {"$sum": "$msmes_onboarded"},
        "institutional_collaborations": {"$sum": "$institutional_collaborations"},
        "tech_transfers_completed": {"$sum": "$tech_transfers_completed"},
    }}]
    agg = await db.outcomes.aggregate(pipeline).to_list(1)
    sums = agg[0] if agg else {}

    conversion_rate = round((active_partnerships / mous_count * 100) if mous_count else 0, 1)

    # Stage distribution
    stage_pipe = [{"$group": {"_id": "$current_stage", "count": {"$sum": 1}}}]
    stage_rows = await db.mous.aggregate(stage_pipe).to_list(20)
    stage_distribution = {row["_id"]: row["count"] for row in stage_rows}

    # DDI Score (composite 0-100)
    invest = sums.get("investment_realized", 0)
    exports = sums.get("exports_generated", 0)
    jobs = sums.get("jobs_created", 0)
    ddi_score = min(100, round(
        (conversion_rate * 0.3) +
        (min(invest / 50, 1) * 25) +
        (min(exports / 30, 1) * 25) +
        (min(jobs / 5000, 1) * 20)
    ))

    return {
        "ddi_score": ddi_score,
        "delegations_count": delegations_count,
        "mous_count": mous_count,
        "active_partnerships": active_partnerships,
        "conversion_rate_pct": conversion_rate,
        "investment_realized_usd_m": round(sums.get("investment_realized", 0), 1),
        "exports_generated_usd_m": round(sums.get("exports_generated", 0), 1),
        "jobs_created": int(sums.get("jobs_created", 0)),
        "production_value_usd_m": round(sums.get("production_value", 0), 1),
        "startups_integrated": int(sums.get("startups_integrated", 0)),
        "msmes_onboarded": int(sums.get("msmes_onboarded", 0)),
        "institutional_collaborations": int(sums.get("institutional_collaborations", 0)),
        "tech_transfers_completed": int(sums.get("tech_transfers_completed", 0)),
        "stage_distribution": stage_distribution,
    }

@api_router.get("/dashboard/alerts")
async def alerts(current=Depends(get_current_user)):
    # Dormant MoUs (no activity > 60 days) and inactive delegations
    now = datetime.now(timezone.utc)
    all_mous = await db.mous.find({}, {"_id": 0}).to_list(500)
    dormant = []
    for m in all_mous:
        try:
            last = datetime.fromisoformat(m["last_activity_date"].replace("Z", "+00:00"))
            if last.tzinfo is None:
                last = last.replace(tzinfo=timezone.utc)
            days = (now - last).days
            if days > 60:
                dormant.append({
                    "id": m["id"], "title": m["title"], "country": m["country"],
                    "days_dormant": days, "stage": m["current_stage"],
                    "level": "warning" if days < 120 else "critical"
                })
        except Exception:
            continue
    dormant.sort(key=lambda x: -x["days_dormant"])
    return {"dormant_mous": dormant[:10], "total_dormant": len(dormant)}

@api_router.get("/dashboard/activity")
async def activity_feed(current=Depends(get_current_user)):
    # Recent delegations & stage transitions
    dels = await db.delegations.find({}, {"_id": 0}).sort("visit_date", -1).limit(8).to_list(8)
    mous = await db.mous.find({}, {"_id": 0}).sort("last_activity_date", -1).limit(8).to_list(8)
    feed = []
    for d in dels:
        feed.append({
            "type": "delegation", "title": d["title"], "country": d["country"],
            "sector": d["sector"], "date": d["visit_date"], "id": d["id"],
            "status": d["status"]
        })
    for m in mous:
        feed.append({
            "type": "mou_stage", "title": m["title"], "country": m["country"],
            "sector": m["sector"], "date": m["last_activity_date"],
            "stage": m["current_stage"], "id": m["id"]
        })
    feed.sort(key=lambda x: x["date"], reverse=True)
    return feed[:12]

# ====================== AI ======================

@api_router.post("/ai/recommend", response_model=AIRecommendResponse)
async def ai_recommend(payload: AIRecommendRequest, current=Depends(get_current_user)):
    # Get capability nodes matching sector
    nodes = await db.capability_nodes.find(
        {"sector": {"$regex": payload.sector, "$options": "i"}}, {"_id": 0}
    ).to_list(50)
    if not nodes:
        nodes = await db.capability_nodes.find({}, {"_id": 0}).limit(30).to_list(30)

    catalog = "\n".join([
        f"- {n['name']} ({n['type']}, {n['district']}, score={n['capability_score']}, export_ready={n['export_ready']}, tags={','.join(n.get('tags', []))})"
        for n in nodes[:30]
    ])

    system_msg = (
        "You are NXLP GRID's strategic industrial intelligence engine. You match foreign delegation "
        "requirements with Gujarat's industrial capability ecosystem (MSMEs, institutions, startups, ports, labs). "
        "Be concise, policy-grade, and analytical. Output STRICTLY valid JSON with this exact schema: "
        '{"summary": "2-3 sentence strategic brief", "recommendations": [{"name": "...", "type": "...", '
        '"district": "...", "match_score": 0-100, "rationale": "1 sentence", "next_step": "1 actionable step"}]}. '
        "Return 4-6 recommendations. No prose outside JSON."
    )

    user_text = (
        f"Delegation Country: {payload.delegation_country}\n"
        f"Sector: {payload.sector}\n"
        f"Requirement: {payload.requirement}\n\n"
        f"Available Gujarat capability nodes:\n{catalog}\n\n"
        "Recommend the strongest matches with rationale."
    )

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"rec-{uuid.uuid4()}",
            system_message=system_msg,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        resp = await chat.send_message(UserMessage(text=user_text))
        # Parse JSON from response
        import json, re
        match = re.search(r"\{[\s\S]*\}", resp)
        if not match:
            raise ValueError("No JSON in response")
        data = json.loads(match.group(0))
        return AIRecommendResponse(
            summary=data.get("summary", ""),
            recommendations=data.get("recommendations", [])[:6]
        )
    except Exception as e:
        logger.error(f"AI recommend failed: {e}")
        # Fallback deterministic ranking
        ranked = sorted(nodes, key=lambda n: -n["capability_score"])[:5]
        return AIRecommendResponse(
            summary=f"Based on {payload.delegation_country}'s requirement in {payload.sector}, top Gujarat capability nodes ranked by score.",
            recommendations=[{
                "name": n["name"], "type": n["type"], "district": n["district"],
                "match_score": n["capability_score"],
                "rationale": f"{n['type'].title()} in {n['district']} with strong {payload.sector} capability.",
                "next_step": "Schedule a working group meeting and capability assessment visit."
            } for n in ranked]
        )

# ====================== SEED ======================

@api_router.post("/seed")
async def seed_data():
    """Idempotent: seeds Gujarat ecosystem data if empty."""
    if await db.delegations.count_documents({}) > 0:
        return {"ok": True, "seeded": False, "message": "Already seeded"}

    now_iso = datetime.now(timezone.utc).isoformat()

    # Capability Nodes - Gujarat Ecosystem
    nodes = [
        # Aerospace
        {"name": "Rajkot Aerospace Forging Cluster", "type": "msme", "sector": "Aerospace", "district": "Rajkot", "export_ready": True, "capability_score": 82, "tags": ["forging", "titanium", "aero-components"], "description": "350+ MSME cluster supplying aero-grade forgings to global OEMs."},
        {"name": "IIT Gandhinagar Aerospace Lab", "type": "institution", "sector": "Aerospace", "district": "Ahmedabad", "export_ready": True, "capability_score": 91, "tags": ["R&D", "composites", "structural-testing"], "description": "Premier R&D for advanced aerospace materials."},
        {"name": "ISRO SAC Ahmedabad", "type": "institution", "sector": "Aerospace", "district": "Ahmedabad", "export_ready": True, "capability_score": 96, "tags": ["satellite", "payload", "space-systems"], "description": "Space Applications Centre — satellite payload design."},
        # Defence
        {"name": "Rashtriya Raksha University", "type": "institution", "sector": "Defence", "district": "Gandhinagar", "export_ready": False, "capability_score": 84, "tags": ["security", "training", "policy"], "description": "Central defence university driving national security R&D."},
        {"name": "NFSU Forensic Sciences", "type": "institution", "sector": "Defence", "district": "Gandhinagar", "export_ready": False, "capability_score": 80, "tags": ["forensics", "cybersecurity"], "description": "National Forensic Sciences University."},
        {"name": "Hazira Defence Marine Yard", "type": "industry", "sector": "Defence", "district": "Hazira", "export_ready": True, "capability_score": 88, "tags": ["shipbuilding", "naval-platforms"], "description": "Integrated shipyard for naval platforms."},
        # Semiconductors
        {"name": "Dholera Semiconductor Zone", "type": "semiconductor_zone", "sector": "Semiconductors", "district": "Dholera", "export_ready": True, "capability_score": 89, "tags": ["fab", "ATMP", "compound-semis"], "description": "India's first dedicated semiconductor fab zone."},
        {"name": "Sanand Display & ATMP Cluster", "type": "industry", "sector": "Semiconductors", "district": "Ahmedabad", "export_ready": True, "capability_score": 78, "tags": ["ATMP", "display", "packaging"], "description": "Display fabs and assembly/test/packaging."},
        {"name": "GIFT City Chip Design Hub", "type": "startup", "sector": "Semiconductors", "district": "GIFT City", "export_ready": True, "capability_score": 75, "tags": ["fabless", "EDA", "RTL"], "description": "Fabless chip-design IFSC hub."},
        # Marine
        {"name": "Mundra Port Logistics", "type": "port", "sector": "Marine", "district": "Mundra", "export_ready": True, "capability_score": 94, "tags": ["container", "bulk", "logistics"], "description": "India's largest commercial port."},
        {"name": "Hazira Port & Industrial Hub", "type": "port", "sector": "Marine", "district": "Hazira", "export_ready": True, "capability_score": 90, "tags": ["LNG", "container", "heavy-cargo"], "description": "Multi-cargo deepwater port."},
        # Forging
        {"name": "Rajkot Forging MSME Cluster", "type": "msme", "sector": "Forging", "district": "Rajkot", "export_ready": True, "capability_score": 86, "tags": ["auto-forgings", "precision"], "description": "Asia's largest forging cluster for auto and industrial use."},
        {"name": "Vadodara Heavy Forging Lab", "type": "lab", "sector": "Forging", "district": "Vadodara", "export_ready": True, "capability_score": 79, "tags": ["heavy-forging", "metallurgy"], "description": "Independent testing & metallurgical lab."},
        # Electronics / AI
        {"name": "GIFT City Fintech AI Park", "type": "industrial_park", "sector": "AI", "district": "GIFT City", "export_ready": True, "capability_score": 85, "tags": ["fintech", "ML", "data-platforms"], "description": "AI-fintech corridor in IFSC."},
        {"name": "Surat AI Startup Cluster", "type": "startup", "sector": "AI", "district": "Surat", "export_ready": False, "capability_score": 68, "tags": ["computer-vision", "supply-chain-AI"], "description": "Emerging AI cluster for textile & diamond value chains."},
        # Energy
        {"name": "Khavda Renewable Park", "type": "industrial_park", "sector": "Energy", "district": "Kutch", "export_ready": True, "capability_score": 92, "tags": ["solar", "wind", "hybrid"], "description": "World's largest renewable energy park."},
        {"name": "Mundra Green Hydrogen Hub", "type": "industry", "sector": "Energy", "district": "Mundra", "export_ready": True, "capability_score": 81, "tags": ["green-hydrogen", "electrolyser"], "description": "Integrated green hydrogen production."},
        # Marine Defence shipyard
        {"name": "Pipavav Defence Shipyard", "type": "defence_ecosystem", "sector": "Defence", "district": "Pipavav", "export_ready": True, "capability_score": 87, "tags": ["warships", "submarine-refit"], "description": "Largest private defence shipyard."},
    ]
    for n in nodes:
        n["id"] = str(uuid.uuid4())
        n["state"] = "Gujarat"
        n["created_at"] = now_iso
    await db.capability_nodes.insert_many([dict(x) for x in nodes])

    # Delegations
    delegations = [
        {"title": "Japan Precision Manufacturing Mission", "country": "Japan", "country_code": "JP",
         "sector": "Aerospace", "visit_date": "2025-11-12", "status": "completed",
         "strategic_importance": "critical", "lead_organization": "JETRO",
         "participants_count": 32, "summary": "JETRO-led precision manufacturing delegation seeking Tier-2/3 partners.",
         "expected_investment_usd_m": 240, "expected_jobs": 4200},
        {"title": "UAE Strategic Energy & Logistics Forum", "country": "UAE", "country_code": "AE",
         "sector": "Energy", "visit_date": "2025-12-04", "status": "completed",
         "strategic_importance": "critical", "lead_organization": "Abu Dhabi Chamber",
         "participants_count": 28, "summary": "Green hydrogen, ports, renewable corridor partnership.",
         "expected_investment_usd_m": 510, "expected_jobs": 6100},
        {"title": "Germany Defence & Marine Engineering Visit", "country": "Germany", "country_code": "DE",
         "sector": "Defence", "visit_date": "2026-01-22", "status": "in_progress",
         "strategic_importance": "high", "lead_organization": "BDI",
         "participants_count": 21, "summary": "BDI defence consortium exploring shipyard & forging tie-ups.",
         "expected_investment_usd_m": 180, "expected_jobs": 2400},
        {"title": "Taiwan Semiconductor Roadshow", "country": "Taiwan", "country_code": "TW",
         "sector": "Semiconductors", "visit_date": "2026-02-08", "status": "scheduled",
         "strategic_importance": "critical", "lead_organization": "TSIA",
         "participants_count": 18, "summary": "ATMP & compound semiconductor co-investment discussions.",
         "expected_investment_usd_m": 720, "expected_jobs": 5800},
        {"title": "France Aerospace Composites Mission", "country": "France", "country_code": "FR",
         "sector": "Aerospace", "visit_date": "2025-09-19", "status": "completed",
         "strategic_importance": "high", "lead_organization": "Business France",
         "participants_count": 24, "summary": "Composites and avionics MSME partnership program.",
         "expected_investment_usd_m": 145, "expected_jobs": 1900},
        {"title": "South Korea Marine Tech Roadshow", "country": "South Korea", "country_code": "KR",
         "sector": "Marine", "visit_date": "2025-07-11", "status": "dormant",
         "strategic_importance": "medium", "lead_organization": "KOTRA",
         "participants_count": 19, "summary": "Smart port and marine engineering discussion (follow-up pending).",
         "expected_investment_usd_m": 95, "expected_jobs": 1200},
        {"title": "Israel Defence Innovation Bridge", "country": "Israel", "country_code": "IL",
         "sector": "Defence", "visit_date": "2025-10-29", "status": "completed",
         "strategic_importance": "critical", "lead_organization": "IAI",
         "participants_count": 17, "summary": "Defence electronics, UAV co-development, and cyber capabilities.",
         "expected_investment_usd_m": 210, "expected_jobs": 1800},
        {"title": "Singapore Smart Logistics Council", "country": "Singapore", "country_code": "SG",
         "sector": "Marine", "visit_date": "2026-03-15", "status": "scheduled",
         "strategic_importance": "high", "lead_organization": "Enterprise Singapore",
         "participants_count": 22, "summary": "Container port digitization and trade corridor integration.",
         "expected_investment_usd_m": 130, "expected_jobs": 900},
    ]
    delegation_ids = []
    for d in delegations:
        d["id"] = str(uuid.uuid4())
        d["created_at"] = now_iso
        delegation_ids.append(d["id"])
    await db.delegations.insert_many([dict(x) for x in delegations])

    # MoUs
    mous = [
        {"delegation_idx": 0, "title": "Japan-Gujarat Aero Forging Pact", "country": "Japan", "sector": "Aerospace",
         "stakeholders": ["JETRO", "Rajkot Aero Cluster", "IIT Gandhinagar"], "expected_investment_usd_m": 120,
         "expected_timeline_months": 18, "strategic_importance": "critical",
         "production_potential": "Tier-2 aero forgings supply to Japanese OEMs",
         "technology_transfer": "Vacuum forging & non-destructive testing",
         "export_impact_usd_m": 85, "signed_date": "2025-11-12",
         "current_stage": "production_integration", "dormancy_days": 0},
        {"delegation_idx": 1, "title": "UAE Green Hydrogen Corridor MoU", "country": "UAE", "sector": "Energy",
         "stakeholders": ["Abu Dhabi Chamber", "Mundra Hydrogen Hub", "GIFT City"],
         "expected_investment_usd_m": 320, "expected_timeline_months": 30, "strategic_importance": "critical",
         "production_potential": "1 GW green hydrogen production by 2028",
         "technology_transfer": "Electrolyser tech, hydrogen logistics",
         "export_impact_usd_m": 180, "signed_date": "2025-12-04",
         "current_stage": "pilot_project_started", "dormancy_days": 0},
        {"delegation_idx": 2, "title": "Germany-Gujarat Marine Engineering MoU", "country": "Germany", "sector": "Defence",
         "stakeholders": ["BDI", "Hazira Shipyard", "Pipavav Defence"],
         "expected_investment_usd_m": 90, "expected_timeline_months": 24, "strategic_importance": "high",
         "production_potential": "Naval auxiliary vessel co-production",
         "technology_transfer": "Hull design, propulsion systems",
         "export_impact_usd_m": 60, "signed_date": "2026-01-22",
         "current_stage": "working_group_formed", "dormancy_days": 0},
        {"delegation_idx": 3, "title": "Taiwan ATMP Co-Investment Framework", "country": "Taiwan", "sector": "Semiconductors",
         "stakeholders": ["TSIA", "Dholera SIR", "Sanand Cluster"],
         "expected_investment_usd_m": 480, "expected_timeline_months": 36, "strategic_importance": "critical",
         "production_potential": "20M chips/month ATMP throughput",
         "technology_transfer": "Advanced packaging, photonics",
         "export_impact_usd_m": 290, "signed_date": "2026-02-08",
         "current_stage": "discussion_initiated", "dormancy_days": 0},
        {"delegation_idx": 4, "title": "France Aerospace Composites Pact", "country": "France", "sector": "Aerospace",
         "stakeholders": ["Business France", "IIT Gandhinagar", "Rajkot Aero Cluster"],
         "expected_investment_usd_m": 75, "expected_timeline_months": 20, "strategic_importance": "high",
         "production_potential": "Composite structural components",
         "technology_transfer": "Autoclave processing, NDE",
         "export_impact_usd_m": 50, "signed_date": "2025-09-19",
         "current_stage": "commercial_evaluation", "dormancy_days": 0},
        {"delegation_idx": 5, "title": "Korea Smart Port MoU", "country": "South Korea", "sector": "Marine",
         "stakeholders": ["KOTRA", "Hazira Port"],
         "expected_investment_usd_m": 45, "expected_timeline_months": 24, "strategic_importance": "medium",
         "production_potential": "Smart port automation",
         "technology_transfer": "Port AI, autonomous cranes",
         "export_impact_usd_m": 18, "signed_date": "2025-07-11",
         "current_stage": "signed", "dormancy_days": 220},
        {"delegation_idx": 6, "title": "Israel Defence Electronics Pact", "country": "Israel", "sector": "Defence",
         "stakeholders": ["IAI", "RRU", "NFSU", "Hazira Defence Yard"],
         "expected_investment_usd_m": 140, "expected_timeline_months": 28, "strategic_importance": "critical",
         "production_potential": "UAV avionics co-production",
         "technology_transfer": "EW systems, radar",
         "export_impact_usd_m": 95, "signed_date": "2025-10-29",
         "current_stage": "strategic_partnership", "dormancy_days": 0},
    ]
    mou_objects = []
    for m in mous:
        idx = m.pop("delegation_idx")
        m["delegation_id"] = delegation_ids[idx]
        m["id"] = str(uuid.uuid4())
        # Build stage history up to current_stage
        cur_idx = MOU_LIFECYCLE_STAGES.index(m["current_stage"])
        history = []
        for i in range(cur_idx + 1):
            history.append({
                "stage": MOU_LIFECYCLE_STAGES[i],
                "date": m["signed_date"],
                "note": f"Reached {MOU_LIFECYCLE_STAGES[i].replace('_', ' ')}"
            })
        m["stage_history"] = history
        m["last_activity_date"] = m["signed_date"] if m["dormancy_days"] > 0 else now_iso
        m["created_at"] = now_iso
        mou_objects.append(m)
    await db.mous.insert_many([dict(x) for x in mou_objects])

    # Outcomes
    outcomes = [
        {"mou_idx": 0, "investment_realized_usd_m": 85, "exports_generated_usd_m": 42, "jobs_created": 1850,
         "production_value_usd_m": 110, "startups_integrated": 6, "msmes_onboarded": 38,
         "institutional_collaborations": 4, "tech_transfers_completed": 3},
        {"mou_idx": 1, "investment_realized_usd_m": 95, "exports_generated_usd_m": 18, "jobs_created": 1200,
         "production_value_usd_m": 60, "startups_integrated": 4, "msmes_onboarded": 22,
         "institutional_collaborations": 3, "tech_transfers_completed": 1},
        {"mou_idx": 2, "investment_realized_usd_m": 18, "exports_generated_usd_m": 4, "jobs_created": 320,
         "production_value_usd_m": 22, "startups_integrated": 2, "msmes_onboarded": 11,
         "institutional_collaborations": 2, "tech_transfers_completed": 1},
        {"mou_idx": 4, "investment_realized_usd_m": 40, "exports_generated_usd_m": 12, "jobs_created": 580,
         "production_value_usd_m": 35, "startups_integrated": 3, "msmes_onboarded": 18,
         "institutional_collaborations": 2, "tech_transfers_completed": 2},
        {"mou_idx": 6, "investment_realized_usd_m": 110, "exports_generated_usd_m": 64, "jobs_created": 1450,
         "production_value_usd_m": 130, "startups_integrated": 8, "msmes_onboarded": 24,
         "institutional_collaborations": 5, "tech_transfers_completed": 4},
    ]
    for o in outcomes:
        idx = o.pop("mou_idx")
        o["mou_id"] = mou_objects[idx]["id"]
        o["delegation_id"] = mou_objects[idx]["delegation_id"]
        o["id"] = str(uuid.uuid4())
        o["recorded_at"] = now_iso
    await db.outcomes.insert_many([dict(x) for x in outcomes])

    # Demo user (idempotent)
    demo_email = "admin@nxlpgrid.in"
    if not await db.users.find_one({"email": demo_email}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "name": "Chamber Admin",
            "email": demo_email,
            "password_hash": hash_password("NxlpGrid@2047"),
            "role": "chamber_admin",
            "organization": "Gujarat Chamber of Commerce",
            "country": "India",
            "created_at": now_iso,
            "active": True,
        })

    # Initial invite code (idempotent)
    if not await db.invites.find_one({"code": INITIAL_INVITE_CODE}):
        await db.invites.insert_one({
            "code": INITIAL_INVITE_CODE,
            "label": "Initial bootstrap invite",
            "role_hint": "",
            "active": True,
            "used_by": None,
            "used_at": None,
            "created_by": "system",
            "created_at": now_iso,
        })

    return {"ok": True, "seeded": True,
            "delegations": len(delegations),
            "mous": len(mous),
            "outcomes": len(outcomes),
            "capability_nodes": len(nodes)}

# ====================== ROOT ======================

@api_router.get("/")
async def root():
    return {"platform": "NXLP GRID", "tagline": "From Delegations to Delivery",
            "status": "operational", "environment": ENVIRONMENT, "restricted": True}

# ====================== APP MOUNT ======================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    # Auto-seed on startup
    try:
        if await db.delegations.count_documents({}) == 0:
            logger.info("Auto-seeding Gujarat ecosystem data...")
            await seed_data()
        # Idempotent migrations for staging mode
        await db.users.update_many({"active": {"$exists": False}}, {"$set": {"active": True}})
        if not await db.invites.find_one({"code": INITIAL_INVITE_CODE}):
            await db.invites.insert_one({
                "code": INITIAL_INVITE_CODE,
                "label": "Initial bootstrap invite",
                "role_hint": "",
                "active": True,
                "used_by": None,
                "used_at": None,
                "created_by": "system",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            logger.info(f"Seeded initial invite code: {INITIAL_INVITE_CODE}")
    except Exception as e:
        logger.error(f"Startup migration failed: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
