# NXLP GRID — Product Requirements Document

## Vision
**NXLP GRID** — Global Capability Chamber Operating System with the tagline **"From Delegations to Delivery"**. A strategic industrial intelligence and capability orchestration platform for Chambers of Commerce, Governments, Industrial Ecosystems, and Strategic Institutions. It transforms event-driven chambers into Global Capability Chambers by converting delegations and MoUs into measurable production, export, investment, and partnership outcomes.

## Deployment Mode (Phase 1 — Strategic Validation)
**The platform is operating in RESTRICTED / STAGING / INVITE-ONLY mode.** It is NOT publicly indexed or marketed:
- **Pre-login Staging Gate** — a separate passcode (`NXLP-STAGING-2047`) is required before anyone reaches the login screen.
- **Invite-only Registration** — registration requires a one-time invite code (pattern `GRID-XXXX-XXXX`) minted by a Chamber Administrator.
- **Admin Ops Console** — Chamber Admins can mint, copy, revoke invite codes and deactivate/reactivate user accounts from inside the app (Profile → Admin Console).
- **Visible Confidentiality** — a persistent "RESTRICTED • STAGING ENVIRONMENT • STRATEGIC VALIDATION" banner appears on every authenticated screen.
- **Search Engine Exclusion** — web build emits `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex">` plus googlebot/bingbot/referrer policies.
- **Dedicated Staging DB** — MongoDB database `nxlp_grid` is used (separate from any future production DB).
- **Account Deactivation** — admins can revoke access instantly; deactivated users get 403 on login.

## MVP Scope (Mobile App — Expo React Native)

### 1. Authentication & Roles
- JWT-based login/register with bcrypt password hashing.
- 9 role types: Chamber Admin, Government Official, Industry, MSME, Startup, Academia, Investor, Foreign Delegate, Strategic Partner.
- Token stored via SecureStore (native) / localStorage (web).

### 2. Command Center (Tab 1)
- Live World Map widget (custom SVG) showing trade corridors from Gujarat to delegation source countries with status-coded pulse dots.
- DDI Composite Score (0-100).
- KPI tiles: Investment Realized, Exports Generated, Jobs Created, MoU Conversion, MSMEs Onboarded, Tech Transfers.
- Strategic alerts (dormant MoU detection).
- Intelligence feed (recent delegations + MoU stage transitions).

### 3. Delegation Registry (Tab 2)
- Searchable & filterable list (status filters: ALL, SCHEDULED, IN_PROGRESS, COMPLETED, DORMANT).
- Detail screen with hero, expected outcomes, realized impact KPIs.
- MoU Lifecycle Stepper (8 stages: Signed → Discussion Initiated → Working Group → Pilot → Commercial Eval → Production Integration → Export Outcome → Strategic Partnership).
- One-tap "Advance Stage" action.
- Stakeholder chips, production potential, tech transfer notes.

### 4. Capability Map (Tab 3)
- Three views: Sector Matrix (heatmap), Network Graph (radial), Node List.
- Sector × District intensity matrix (Aerospace, Defence, Semiconductors, Marine, Forging, AI, Energy × Gujarat districts).
- Capability node cards with scores, tags, export-ready flag.

### 5. Intelligence Hub (Tab 4)
- DDI dashboard with composite score and KPI breakdown.
- AI Matchmaking Engine (Claude Sonnet 4.5 via Emergent LLM Key) — input country/sector/requirement, returns strategic brief + ranked partner recommendations with match scores, rationales, and next steps. Deterministic fallback if AI unavailable.
- Dormancy Detection feed.

### 6. Profile (Tab 5)
- Operator identity card with role, organization, clearance.
- Access domains, sign-out.

## Backend (FastAPI + MongoDB)

### Endpoints (all under `/api`)
- **Staging Gate:** `GET /staging/status`, `POST /staging/verify`
- **Auth:** `POST /auth/register` (requires `invite_code`), `POST /auth/login`, `GET /auth/me`
- **Admin (chamber_admin only):** `GET /admin/invites`, `POST /admin/invites`, `DELETE /admin/invites/{code}`, `GET /admin/users`, `POST /admin/users/{id}/toggle-active`
- `GET /delegations`, `POST /delegations`, `GET /delegations/{id}` (returns nested mous + outcomes)
- `GET /mous`, `POST /mous`, `POST /mous/{id}/advance`
- `GET /capability/nodes`, `GET /capability/heatmap`
- `GET /dashboard/ddi`, `GET /dashboard/alerts`, `GET /dashboard/activity`
- `POST /ai/recommend` (Claude Sonnet 4.5 with deterministic fallback)
- `POST /seed` (idempotent Gujarat ecosystem seed; auto-run on startup)
- OpenAPI/Swagger docs are **disabled** (`docs_url=None`) in staging.

### Seeded Data
- 18 Capability Nodes (Gujarat ecosystem: IIT Gandhinagar, ISRO SAC, Dholera Semiconductor Zone, Rajkot Aerospace Forging Cluster, Mundra Port, Hazira Defence Yard, GIFT City, Pipavav, Khavda Renewable Park, etc.)
- 8 Delegations (Japan, UAE, Germany, Taiwan, France, South Korea, Israel, Singapore)
- 7 MoUs across all lifecycle stages
- 5 Outcome records
- 1 Demo chamber admin account

## Design Language
- Palette: Dark Navy `#0A1128`, Surface `#121A2F`, Steel `#475569`, Electric Cyan `#00E5FF`, Saffron `#FFB800`.
- 60% government/policy-grade + 40% futuristic industrial intelligence aesthetic.
- Geometric line icons (lucide-react-native, strokeWidth 1.5), no emojis.
- Flat surfaces with 1px borders, no heavy shadows, sharp corners (radius ≤ 2px).
- Inspired by G20 / UAE Vision / McKinsey / Palantir / supply chain command centers.

## Future Roadmap (Phase 2)
- Diplomacy CRM (Embassy Connect, relationship strength scoring).
- Knowledge & Policy Intelligence Engine (FTA tracking, tariff monitoring, sector reports).
- Execution Monitoring (working groups, project timelines, meeting minutes AI summaries).
- Advanced visualizations: 3D capability graph, China+1 opportunity dashboard, District Intelligence comparison.
- Document upload for MoUs (PDF intelligence extraction).
