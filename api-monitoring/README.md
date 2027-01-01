# 🌐 API Monitoring Platform

A production-grade, full-stack **API Health & Latency Monitoring System** featuring a high-performance Express & TypeScript backend engine, automated background workers, status transition alerts, exponential retry logic, SSRF security protection, and a modern Vite + React glassmorphism dashboard.

---

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## 📐 System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                           React Dashboard UI                             │
│                  (Vite, TypeScript, Custom SVG Charts)                   │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ HTTP / REST APIs
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                              Express REST API                            │
│           (Routes → Controllers → Services → Repositories)               │
├────────────────────────────────────┬─────────────────────────────────────┤
│  Middleware & Security             │ Monitoring Engine & Workers         │
│  - SSRF Protection                 │ - In-Process Polling Worker         │
│  - In-Memory Rate Limiting         │ - Exponential Retry Strategy        │
│  - Centralized Error Handler       │ - Status Transition Alert Generator │
└─────────────────┬──────────────────┴──────────────────┬──────────────────┘
                  │                                     │
                  ▼                                     ▼
┌───────────────────────────────────────┐ ┌────────────────────────────────┐
│            PostgreSQL DB              │ │        External Targets        │
│       (Prisma ORM Persistence)        │ │    (Monitored API URLs)        │
└───────────────────────────────────────┘ └────────────────────────────────┘
```

---

## ⚡ Core Features

### 🖥️ Express REST API & Engine
- **Endpoint CRUD**: Register, update interval (5s - 86400s), pause/resume, or delete target URLs.
- **Automated Polling Engine**: In-process scheduler with per-endpoint locking, non-overlapping execution, and error isolation.
- **Configurable Retries**: Exponential retry strategy on failed requests (`MONITOR_RETRY_COUNT=1`).
- **Analytics Engine**: Calculates uptime percentages, min/max/avg latency, total checks, and recent failures over sliding time windows (`24h`, `7d`, `30d`, `all`).
- **Alert State Machine**: Detects state transitions (`HEALTHY ➔ FAILED` and `FAILED ➔ RECOVERED`) and persists immutable alert events (`AlertEvent`).
- **Security & Hardening**:
  - **SSRF Protection**: Blocks dangerous target URLs: loopback (`127.0.0.1`, `::1`), private and link-local ranges (`10.x`, `192.168.x`, `172.16-31.x`, `169.254.x`), carrier-grade NAT (`100.64/10`), multicast and reserved space, IPv6 unique-local (`fc00::/7`) and IPv4-mapped addresses, and the internal names `localhost`, `*.local`, `*.internal`. IPv6 literals are unwrapped from their brackets first, which is how they used to slip through. Every redirect hop is checked the same way before it is requested: a public URL answering 302 to `169.254.169.254` used to be followed and reported healthy.
  - **Rate Limiting**: Custom sliding window rate limiters for global API access and mutation endpoints.
  - **Graceful Shutdown**: SIGINT / SIGTERM handlers cleanly drain worker timers, HTTP sockets, and Prisma database connections.

### 🎨 React Dashboard
- **Glassmorphism UI System**: Modern dark theme with CSS variables, gradient accents, and responsive layout.
- **KPI Metrics Cards**: Total monitored endpoints, online count, offline count, system average latency, and average uptime.
- **Live Response Time Chart**: Interactive SVG latency line chart using real historical monitoring checks.
- **Availability Timeline**: Green/red visual status bar showing recent check outcomes.
- **Endpoint Management**: Form modals for adding/editing endpoints, instant pause/resume toggles, and deletion confirmations.
- **Detailed History Table**: Paginated check history with HTTP status codes, response times, and failure messages.
- **Alert Feed**: Real-time event log tracking endpoint failures and recoveries.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, SQLite, Axios, Zod, Helmet, Cors |
| **Frontend** | React, TypeScript, Vite, Axios, React Router, Custom SVG Visualization |
| **Testing** | Supertest, Automated TS Test Suite (`tsx tests/api.test.ts`) |
| **DevOps** | None required: the database is a local SQLite file. A `server/Dockerfile` is included for deployment |

---

## 🚀 Getting Started

From the project root, the two commands that do all of it: `npm run setup` then
`npm run dev:all` (API and client together, each on its own port).

### Prerequisites
- **Node.js**: 20 or newer (`engines` in `package.json` enforces it)

No database server and no Docker: the schema ships with SQLite and the data
file is created on setup.

---

### 1. Database & Backend Setup

Navigate to the `server/` directory:

```bash
cd server
```

Copy the environment configuration:

```bash
cp .env.example .env   # optional: the defaults already run
```

`.env` is optional. Without it the server uses `file:./dev.db` and the default
monitoring settings; copy the example to change the port, the timeouts, the
retry count or the database URL:

```env
PORT=5104
NODE_ENV=development
DATABASE_URL="file:./dev.db"
MONITOR_RETRY_COUNT=1
MONITOR_REQUEST_TIMEOUT_MS=10000
ALLOW_PRIVATE_IPS=false
```

Install dependencies and create the database:

```bash
npm install
npm run db:setup     # prisma generate + prisma db push, creates prisma/dev.db
```

Start the backend development server (starts API + background worker):

```bash
npm run dev
```

---

### 2. Dashboard Frontend Setup

In a new terminal window, navigate to the `dashboard/` directory:

```bash
cd dashboard
npm install
npm run dev
```

Open your browser at `http://localhost:3104`.

---

## 🧪 Automated Testing

The suite covers health, endpoint validation and CRUD, SSRF protection, a
persisted monitoring check, computed analytics, alert pagination and the alert
state machine, including a restart: the previous state is read from the stored
check, so a failure that was already known does not alert twice and a recovery
after a restart is still reported. A failed check records the time the request
took, not the backoff sleep between its retries, so a failure does not read as
half a second of latency on the dashboard. Four more drive the worker itself
with a fake repository and a fake check, so no request leaves the process: a due
endpoint is checked once and then skipped until its interval elapses, a paused
endpoint is never polled, a slow check is not started a second time while it is
still in flight, and one failing endpoint does not stop the worker from checking
the others. One more posts a list of internal targets at the endpoint route and
expects a 400 for each: IPv4 loopback, private, link-local and carrier-grade NAT
addresses, `localhost` with and without a trailing dot, a `.local` name, and the
IPv6 forms `[::1]`, `[fd00::1]`, `[fe80::1]` and `[::ffff:7f00:1]`, while a
public URL is still accepted. It runs against its own `prisma/test.db` (configured in
`.env.test`), so your development database is never opened or cleared:

```bash
cd server
npm run test
```

Expected output:

```text
========================================
 RUNNING BACKEND AUTOMATED TEST SUITE
========================================

  ✓ GET /api/health should return 200 OK with status UP
  ✓ POST /api/endpoints with invalid payload should return 400
  ✓ POST /api/endpoints with private IP / localhost should be blocked (SSRF)
  ✓ POST /api/endpoints should create a new endpoint
  ✓ POST /api/endpoints for a URL already monitored should return 409
  ✓ POST /api/endpoints with an unknown field should return 400
  ✓ PATCH /api/endpoints/:id with an unknown field should return 400
  ✓ PATCH /api/endpoints/:id onto a URL already monitored should return 409
  ✓ GET /api/endpoints should list endpoints including created endpoint
  ✓ GET /api/endpoints/:id should return endpoint details
  ✓ Monitoring Service should execute check and persist check result
  ✓ GET /api/endpoints/:id/stats should return computed metrics
  ✓ GET /api/analytics/overview should return system metrics
  ✓ GET /api/alerts should return alert event pagination
  ✓ alert transitions persist a validated type and object metadata
  ✓ a failed check does not count the retry backoff as latency
  ✓ a successful check records the request time
  ✓ an endpoint with no checks yet reports UNKNOWN and zero uptime, not a null or a NaN
  ✓ a restarted process reports the recovery instead of repeating the failure
  ✓ PATCH /api/endpoints/:id should update endpoint interval
  ✓ DELETE /api/endpoints/:id should remove endpoint
  ✓ GET /api/endpoints/:id on deleted endpoint should return 404
  ✓ the worker checks a due endpoint once and skips it until its interval elapses
  ✓ the worker never polls a paused endpoint
  ✓ a slow check is not started a second time while it is still running
  ✓ a failing endpoint does not stop the worker checking the others
  ✓ refuses an endpoint that points back into the host or the private network
  ✓ stats describe only the requested window
  ✓ a check history pages without repeating or skipping a row
  ✓ deleting an endpoint takes its checks and alerts with it
  ✓ one outage produces one failure alert and one recovery

========================================
 TEST SUMMARY: 33 PASSED, 0 FAILED
========================================
```

---

## 📡 API Endpoint Catalog

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health status & metadata |
| `POST` | `/api/endpoints` | Register a new monitored target URL |
| `GET` | `/api/endpoints` | List all monitored endpoints |
| `GET` | `/api/endpoints/:id` | Get single endpoint metadata |
| `PATCH` | `/api/endpoints/:id` | Update endpoint name, URL, interval, or status |
| `DELETE` | `/api/endpoints/:id` | Delete endpoint and cascade delete checks/alerts |
| `GET` | `/api/endpoints/:id/checks` | Get paginated check history (`?page=1&limit=20`) |
| `GET` | `/api/endpoints/:id/stats` | Get calculated analytics & status (`?range=24h\|7d\|30d`) |
| `GET` | `/api/endpoints/:id/status` | Get current online/offline status |
| `GET` | `/api/endpoints/:id/failures` | Get recent failed checks |
| `GET` | `/api/analytics/overview` | Global system KPI overview for dashboard |
| `GET` | `/api/alerts` | Get system status transition alert history |

---

## Switching to PostgreSQL later

The provider is carried by two files, and each keeps its own knowledge:

1. `server/prisma/schema.prisma`: change `provider = "sqlite"` to `"postgresql"`.
2. `server/src/domain/alert.ts`: the alert type is a `String` and the metadata a
   JSON document in a text column, validated and encoded in that one module,
   rather than a PostgreSQL enum and a `Json` column. For the native types,
   replace `ALERT_TYPES` with a Prisma enum, change those two columns, and drop
   `serializeMetadata` / `parseMetadata` from the repository. No other file
   knows about the encoding.

Then point `DATABASE_URL` at a `postgresql://` URL and run `npm run db:setup`.

## Deployment

There is no compose file: the database is a SQLite file next to the schema, so
nothing has to run beside the API. `server/Dockerfile` builds a production image
if you need one; give it a `DATABASE_URL` and a volume for the `.db` file.

---

## 📝 License

ISC License. Built for Software Engineering Portfolio Demonstration.
