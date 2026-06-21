# REVERSE — Collection Booking & Operations Dashboard

Full-stack implementation of the REVERSE Full Stack Developer Assignment:
a collection booking form, booking/assignment APIs, an operations dashboard,
activity timeline, reporting API, and the High Priority bonus feature.

**Stack:** FastAPI (Python) + PostgreSQL (SQLAlchemy ORM) + React (Vite) — fully Dockerized.

---

## 1. Setup Instructions

### Prerequisites
- Docker Desktop / Docker Engine + Compose plugin
- Nothing else — Node and Python both run inside containers.

### Run it (one command)

```bash
chmod +x setup.sh
./setup.sh
```

The script:
1. Scans your machine for free ports (starting at 4600) so it never collides
   with other containers you already have running, and writes them to `.env`.
2. Builds the backend, frontend, and Postgres images.
3. Starts everything with `docker compose up -d`.
4. Waits for the backend `/health` check, then prints the URLs to open.

Other commands:

```bash
./setup.sh logs    # tail all container logs
./setup.sh down    # stop everything (keeps DB data)
./setup.sh reset   # stop, wipe DB volume, rebuild from scratch
```

### Manual run (without the script)

```bash
cp .env.example .env   # or just use the committed .env
docker compose up --build -d
```

Open:
- Frontend: `http://localhost:<FRONTEND_PORT>`
- Backend Swagger docs: `http://localhost:<BACKEND_PORT>/docs`

(Ports are printed by `setup.sh`, or check `.env` after running it.)

---

## 2. Architecture Decisions

```
reverse-app/
├── backend/                 FastAPI service
│   ├── app/
│   │   ├── main.py          App factory, CORS, router registration
│   │   ├── db/session.py    SQLAlchemy engine/session
│   │   ├── models/          ORM models (Booking, BookingActivity)
│   │   ├── schemas/         Pydantic request/response contracts
│   │   └── routers/         bookings.py, dashboard.py
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                React (Vite) SPA
│   └── src/
│       ├── pages/BookingForm.jsx   Collection booking form
│       ├── pages/Dashboard.jsx     Ops dashboard: metrics, table, filters, assign modal
│       └── api/client.js           Thin axios wrapper around the API
├── db/schema.sql             Reference schema (mirrors the ORM models)
├── docker-compose.yml
├── setup.sh                  Automated build/run script with free-port detection
└── .env                      Generated/maintained by setup.sh
```

**Why this split:**
- **Routers separated from models/schemas** — keeps request validation (Pydantic),
  persistence (SQLAlchemy), and HTTP concerns (FastAPI routes) independently
  testable and easy to extend (e.g. adding a `reports` router later doesn't
  touch booking logic).
- **Activity timeline as its own table** (`booking_activities`), not a JSON
  blob on `bookings` — keeps the booking row lean, allows indexing/querying
  history independently, and matches the assignment's explicit recommendation.
- **Status transitions and priority flag computed server-side** (not trusted
  from the client) — `is_high_priority` is derived from
  `estimated_package_count > 100` at creation time, and every status/assignment
  change writes an activity log entry automatically.
- **Single FastAPI service** rather than splitting bookings/dashboard into
  separate microservices — at this scale a modular monolith with clear router
  boundaries is more maintainable than premature service decomposition.
- **React + Vite SPA served via Nginx in production** — fast dev loop, small
  static final image, and Nginx handles SPA routing fallback (`try_files`).

---

## 3. Database Design

Two tables:

**`bookings`**
| Column | Notes |
|---|---|
| `id` (UUID, PK) | |
| `customer_name`, `phone_number`, `email`, `address` | Customer/request info |
| `collection_type` | Enum: Household, Apartment, Office, Retail Store, Restaurant / Cafe |
| `estimated_package_count` | Integer, drives the High Priority bonus rule |
| `preferred_collection_date` | Timestamp |
| `notes` | Free text |
| `status` | Enum: Pending, Assigned, Collected, Cancelled |
| `is_high_priority` | Boolean, computed at creation (`count > 100`) |
| `agent_name`, `vehicle_id` | Populated by the assignment workflow |
| `created_at`, `updated_at` | Audit timestamps |

**`booking_activities`** (1-to-many with `bookings`, `ON DELETE CASCADE`)
| Column | Notes |
|---|---|
| `id` (UUID, PK) | |
| `booking_id` (FK) | |
| `event` | e.g. "Booking Created", "Assigned to Collection Agent", "Status Updated", "Collection Completed" |
| `detail` | Free text context, e.g. old → new status |
| `created_at` | Timestamp |

Why a separate activity table instead of embedding history in `bookings`:
it lets the timeline grow unboundedly without bloating the booking row,
supports independent indexing (`booking_id`), and keeps audit history
queryable/reportable on its own.

The schema is created automatically on backend startup
(`Base.metadata.create_all`). `db/schema.sql` is included as a static
reference of the same structure, in lieu of a full Alembic migration chain
(see Trade-offs).

---

## 4. API Reference

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/bookings` | Create a booking |
| `GET` | `/bookings?search=&status=&high_priority=` | List/search/filter bookings |
| `GET` | `/bookings/{id}` | Booking detail + activity timeline |
| `PATCH` | `/bookings/{id}/status` | Update status (logs an activity entry) |
| `POST` | `/bookings/{id}/assign` | Assign agent + vehicle (auto-moves Pending → Assigned) |
| `GET` | `/dashboard` | Summary metrics for the reporting API |
| `GET` | `/health` | Container health check |

Full interactive docs at `/docs` (Swagger UI) once running.

---

## 5. Trade-offs / What I'd improve with more time

- **Migrations:** Used `create_all()` at startup for simplicity instead of a
  full Alembic migration history. `db/schema.sql` documents the equivalent
  SQL. With more time I'd wire up Alembic so schema changes are versioned.
- **Auth:** No authentication/authorization layer — anyone hitting the API
  can create/update bookings. A real ops tool needs role-based access
  (ops vs. agent vs. customer).
- **Pagination:** `GET /bookings` returns the full result set. Fine for an
  assignment/demo; a production dashboard would need limit/offset or
  cursor-based pagination plus server-side sorting.
- **Testing:** No automated test suite yet. I'd add pytest coverage for the
  status-transition and priority-flag logic, and a few frontend component
  tests for the booking form.
- **Realtime updates:** Dashboard polls on filter change only; WebSocket/SSE
  push would make multi-operator usage feel more "live."
- **Activity timeline UI:** The backend captures full history
  (`GET /bookings/{id}` returns `activities`), but the dashboard table itself
  doesn't yet render a timeline view per booking — that's the next UI piece
  I'd build.

---

## 6. AI Usage Declaration

- **AI tool used:** Claude (Anthropic), via the Claude.ai chat interface.
- **How it was used:** Generated the initial project scaffold — FastAPI app
  structure, SQLAlchemy models/schemas, REST routers, React pages, Docker
  setup, and this README — from the assignment's README as the spec.
- **Major prompt that shaped the architecture:** the original assignment
  README (included in this repo) was given directly as the source of truth
  for required fields, statuses, endpoints, and the high-priority bonus rule.
- **What was reviewed/modified manually:** the docker-compose port mapping
  and the `setup.sh` free-port auto-detection logic were specifically tuned
  to this machine's existing Docker environment (many ports already in use
  by other projects) and verified against `docker ps` output before finalizing.
