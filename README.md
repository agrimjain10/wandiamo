<div align="center">

<h1>Wandiamo</h1>

<p><strong>Architectural India Trip Planner, Itinerary Builder &amp; Shared Group Workspace</strong></p>

<p>
  <a href="https://wandiamo-escape.vercel.app"><strong>Live App</strong></a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/DEPLOYMENT.md">Deployment</a> ·
  <a href="docs/IMAGES.md">Visual Assets</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16.4-0F172A?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-0F172A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-059669?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-0F172A?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

</div>

---

**Wandiamo** (`https://wandiamo-escape.vercel.app`) is a full-stack India travel planning workspace built for real trip logistics — combining a unified Architectural Twilight & Alabaster interface, seamless in-page authentication, route & calendar-night accounting, live weather previews, destination discovery across 39 Indian escapes, group expense tracking, printable itinerary exports, and shareable read-only trip summaries.

---

## Core Capabilities

| Area | What Is Included |
| --- | --- |
| **Unified Architectural UI & Auth** | Single visual language from landing page (`/`) through `/dashboard`, `/explore`, `/trips`, `/trips/new`, `/trips/[id]`, `/settings`, and `/share/[token]`. Visitors can browse curated destinations, open the **in-page Auth modal** without leaving the page, or use `/login` and `/register` directly. |
| **39 Curated Indian Destinations** | Verified destination catalog (`/api/discovery/catalog`) featuring Spiti Valley, Pondicherry, Hampi, Shillong, Coorg, Manali, Goa, Jaipur, Udaipur, Alleppey, Rishikesh, Dharamshala, Ladakh, and more — with database-synced `saved_places` bookmarks via `PATCH /api/me`. |
| **Smart Brief Parser & Wizard** | Three-step trip builder at `/trips/new` with natural-language English/Hinglish brief extraction (`/api/ai/understand-trip`) that populates origin, destination, traveler count, budget, travel mode, and interests directly into the editable form. |
| **Day-by-Day Itinerary & Overnight Accounting** | Structured plans distinguish transit nights from hotel nights (`calendar_accounting`), track per-stop completion (`PATCH /api/trips/{id}/progress`), support inline add/reorder/delete/edit of stops, and adapt estimates per travel mode (`Flexible`, `Bus`, `Train`, `Car`, `Flight`). |
| **Built-In Trip Adviser** | Workspace adviser panel (`POST /api/trips/{id}/ask`) answers trip-specific budget, pacing, packing, and routing questions grounded in your saved trip details and conversation history. |
| **Live 12-City Weather & Railheads** | Cached Open-Meteo forecasts (`/api/destination-weather`) for 12 highlighted cities plus curated railhead, stay-area, and distance references (`/api/discovery/live`). |
| **Collaborative Expense Ledger & Exports** | Split shared expenses, inspect per-person settlements, download styled **PDF itineraries** (ReportLab), export **JSON**, and publish/revoke tokenized **read-only share links** (`/share/[token]`). |

---

## Architecture at a Glance

```
wandiamo/
├── backend/
│   ├── main.py                # FastAPI entrypoint, JWT auth, trips, discovery, PDF export & CORS
│   ├── models.py              # SQLAlchemy ORM (User, Trip, SharedExpense, TripNote, TripVisual)
│   ├── schemas.py             # Pydantic validation schemas
│   ├── ai_service.py          # Structured route generation & update pipeline with local fallback
│   ├── concierge_service.py   # Natural-language brief extractor & grounded trip adviser
│   ├── starter_service.py     # Offline starter route enrichment & calendar-night accounting
│   ├── discovery_service.py   # 39 Indian destinations, regional filters & nearby route suggestions
│   ├── weather_service.py     # Cached Open-Meteo weather client for 12 destinations
│   ├── visual_service.py      # Optional custom destination cover renderer
│   ├── pdf_service.py         # Printable multi-section ReportLab itinerary generator
│   └── tests/                 # 26 unit & API regression tests (unittest + TestClient)
├── frontend/
│   ├── app/
│   │   ├── icon.svg           # Bespoke architectural mountain & route emblem
│   │   ├── page.tsx           # Hero landing canvas + live weather + in-page auth trigger
│   │   ├── dashboard/         # Bento command desk, Upcoming Trips & saved places
│   │   ├── explore/           # 39-destination filterable gallery & saved shortlist
│   │   ├── trips/             # Saved workspaces, 3-step trip wizard & full trip desk
│   │   ├── login/ & register/ # Seamless card pages sharing AppShell twilight backdrop
│   │   └── share/[token]/     # Read-only public itinerary summary
│   ├── components/            # AppShell, AuthForm, AIBrief, WorkspacePanels, Weather, Maps
│   ├── lib/                   # Typed API client, auth helpers & bundled destination catalog
│   └── public/images/         # Locally bundled photography & bespoke destination visuals
├── scripts/
│   └── check_repository.py    # Static & contract consistency verifier across frontend + backend
└── docs/                      # Architecture, deployment, visual asset notes & security setup
```

---

## Local Development Setup

### Prerequisites

- **Python** `3.11+`
- **Node.js** `20+` and `npm`

### 1. Clone the Repository

```bash
git clone https://github.com/agrimjain10/wandiamo.git
cd wandiamo
```

### 2. Backend (`http://127.0.0.1:8000`)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:

```env
DATABASE_URL=sqlite:///./tripgenie.db
JWT_SECRET=replace-with-a-strong-random-secret
FRONTEND_URL=http://127.0.0.1:3000
# Optional upstream language/cover configuration
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.1-flash-lite
```

Start the API server:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

> Uses SQLite locally by default (`sqlite:///./tripgenie.db`) and Neon PostgreSQL (`DATABASE_URL=postgresql+psycopg://...`) in production.

### 3. Frontend (`http://127.0.0.1:3000`)

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=/
BACKEND_API_URL=http://127.0.0.1:8000
```

Start the Next.js server:

```bash
npm run dev
```

---

## Verification & Quality Checks

Run the full repository checks from the project root:

```bash
# 1. Cross-stack contract & asset check
python scripts/check_repository.py

# 2. Backend API & logic test suite (26 tests)
cd backend && python -m unittest discover -s tests -v

# 3. Frontend TypeScript typecheck & production build
cd frontend && npm run typecheck && npm run build
```

---

## Deployment

- **Frontend:** Deployed on Vercel (`https://wandiamo-escape.vercel.app`) with Next.js server-side API proxying (`BACKEND_API_URL`).
- **Backend & Database:** FastAPI deployed as a serverless backend (`https://tripgenie-api.vercel.app`) backed by Neon PostgreSQL.
- **Health Check:** `GET /api/health` returns database connectivity and schema status.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full environment variable details.
