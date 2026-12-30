# Developer API Gateway Platform

A production-grade **Developer API Gateway Platform** built with **React, TypeScript, Vite, Express, Prisma ORM, and SQLite**.

The platform provides a modern developer portal dashboard, multi-tenant API project management, one-time secret API key generation, interactive gateway testing console, customizable sliding-window rate limiting, request log inspection, analytics visualization, and administrative controls.

---

## Key Features

### Backend Gateway & Security Core
- 🔐 **Authentication & RBAC**: JWT session management with `DEVELOPER` and `ADMIN` roles. Account status checks reject suspended accounts.
- 📁 **Multi-Tenant Isolation**: Complete isolation between developers enforced at the service & database repository layers.
- 🔑 **API Key Management**:
  - Cryptographically secure API keys (`sk_live_...`).
  - **One-time secret reveal** upon key creation.
  - SHA-256 key hashing (plaintext secrets are never stored in the database or exposed in list endpoints).
  - Instant key revocation & expiration checks.
- ⚡ **API Gateway Core**:
  - Unified gateway endpoint: `/gateway/:projectId/*`.
  - Header-based authentication via `X-API-Key`.
  - Upstream demo proxy routing (`/demo-api/products`, `/demo-api/users`, `/demo-api/orders`).
  - Automatic `X-Request-ID` generation for every request.
- ⏱️ **Sliding-Window Rate Limiting**:
  - Per-project policy configuration (`requestsPerWindow`, `windowSeconds`).
  - Extensible `RateLimitStore` interface (`MemoryRateLimitStore` included, Redis-ready).
  - Injecting standard headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
  - Structured `429 Too Many Requests` error response.
- 📊 **Usage Logging & Analytics**:
  - Asynchronous logging of method, path, status, latency (ms), timestamp, IP, User-Agent, and error code.
  - Real analytics calculations: Total requests, success rate (%), failure count, rate-limited events, average latency, and method breakdowns.

### Developer Portal Frontend
- 💻 **Modern Technical UI**: Built with React, TypeScript, Vite, Lucide React, and custom dark-theme CSS design system.
- 📊 **Developer Dashboard**: Overview metric cards, active project listings, quick action banners, and live traffic activity feed.
- 🗂️ **Project Workspace**:
  - **Overview**: Gateway base URL, integration cURL guide, high-level metrics.
  - **API Keys**: One-time secret key generation modal with instant copy button and security warnings. Masked key listing with instant revocation button.
  - **Usage Analytics**: Breakdown metrics across methods, status codes, and top endpoints.
  - **Request Logs**: Filterable request table, timestamp sorting, and log detail drawer.
  - **Testing Console**: Interactive HTTP client inside the workspace to execute live gateway requests against `/gateway/:projectId/*`.
  - **Settings**: Rate limit policy configuration form and project status controls.
- 🧪 **Interactive Testing Console**: Issue real HTTP requests to the API Gateway and inspect headers, status, response body, `X-Request-ID`, and `X-RateLimit-*` headers in real time.
- 📖 **API Documentation**: Interactive documentation page with copyable cURL code snippets and error code guides.
- 🛡️ **Admin Portal**: System-wide user list with suspend/reactivate toggles, global project oversight, and system gateway analytics.

---

## Stack & Architecture

```text
api-gateway-platform/
├── server/                     # Express & Prisma Backend
│   ├── prisma/
│   │   ├── schema.prisma       # Relational database schema
│   │   └── seed.ts             # Database seed script
│   ├── src/
│   │   ├── config/             # Environment variables
│   │   ├── controllers/        # Express controllers
│   │   ├── db/                 # Prisma singleton
│   │   ├── middleware/         # Auth, RBAC, Zod validation, Error handler
│   │   ├── repositories/       # Prisma DB access layer
│   │   ├── routes/             # API & Gateway router
│   │   ├── services/           # Business logic & Rate limiter
│   │   ├── utils/              # Crypto, hashing, response formatters
│   │   └── server.ts           # Server entry point
│   └── tests/
│       ├── gateway.test.ts     # 32 Supertest scenarios: auth, keys, gateway, limits
│       └── coverage.test.ts    # 13 more: ownership, policy, key deletion, suspensions
├── client/                     # React + TypeScript + Vite Frontend
│   ├── src/
│   │   ├── api/                # Axios API client modules & Gateway tester
│   │   ├── components/         # Reusable UI design system (StatCard, Badge, Modal, CodeBlock)
│   │   ├── contexts/           # AuthContext (JWT session state)
│   │   ├── layouts/            # DashboardLayout (Sidebar, Topbar, Profile menu)
│   │   ├── pages/              # Auth, Dashboard, Projects, TestingConsole, ApiDocs, Admin
│   │   ├── types/              # TypeScript model interfaces
│   │   └── App.tsx             # React Router with ProtectedRoute
│   └── vite.config.ts          # Vite proxy configuration
├── docs/
│   └── architecture.md         # System architecture document
├── package.json                # Root package orchestration
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 20 or newer (`engines` in `package.json` enforces it) and `npm`

### One command

```bash
npm run setup     # installs server + client, creates server/.env, applies the schema, seeds demo data
npm run dev:all   # runs the API on :5103 and the portal on :3103 together
```

Open `http://localhost:3103` and sign in with a seeded account:

| Role | Email | Password |
| --- | --- | --- |
| Developer | `alex@developer.local` | `Password123!` |
| Admin | `admin@gateway.local` | `Password123!` |

### Manual steps

If you would rather run each piece yourself:

1. `cd server && npm install`, then `cd ../client && npm install`
2. Copy `server/.env.example` to `server/.env`
3. `cd server && npx prisma generate && npx prisma db push && npm run seed`
4. `cd server && npm run dev`, and in a second terminal `cd client && npm run dev`
5. Open `http://localhost:3103` in your browser.

---

## Testing & Verification

Run the backend integration suite (85 tests in 6 files, all green, on a
separate test database, no `.env` needed):

```bash
cd server
npm test
```

`limits.test.ts` covers two limits that did not hold: a page size of 200 on the
request log (the repository kept 100, so page 2 skipped rows the caller never
saw) and an API key expiry far enough in the future to overflow the date, which
answered 500 with the ORM call in the body instead of refusing the number.

`admin-requests.test.ts` covers the admin request listing: real request rows
rather than aggregate counts, filtering by project and by status, pagination with
the page size capped, a non-HTTP status refused, and a non-admin caller refused.

`admin-analytics.test.ts` covers the system-wide numbers on the admin portal over
1200 seeded requests: every figure counts the whole table, so the success and
error counts add up to the traffic count and the average latency is a real
average rather than the newest thousand rows, and a developer is refused.

`rate-limit-policy.test.ts` covers what a policy change does to counters that are
already running: shortening the window starts a fresh window instead of leaving
the client blocked for the rest of the old one, the shortened window is then
enforced, and a raised limit applies inside the window it belongs to. It also
pins the window's shape: the hits inside the last window are what counts, so a
client cannot spend the whole allowance just before a boundary and the whole
allowance again just after it.

`gateway.test.ts` walks the platform end to end: registration and login, project
ownership, one-time key reveal, the proxied demo API with and without a key,
rate-limit enforcement and isolation, request logs, usage analytics, revocation
and the admin endpoints. `coverage.test.ts` adds what the scenario walk left
out: another developer refused on a project update and delete, the admin project
listing, writing and reading back a rate-limit policy with a zero window
rejected, a deleted key no longer working at the gateway, a disabled project
refusing a fresh key, an owner deleting the project, an admin suspension blocking
the login and reactivation restoring it, the profile endpoint with a missing,
garbage and valid token, an expired key refused at the gateway, the demo
upstream echoing an unmapped path with a request id and answering 404 for a
product that does not exist, with `success: false` and the upstream's message
because a miss is not a success, the request log paging, and the global analytics
refusing a developer, log filtering by status code, another developer refused
on a project's logs, the usage summary, and a suspension taking effect on a token issued before it, and non-numeric query
parameters falling back instead of crashing the admin and log endpoints, and the user status
endpoint refusing a missing or unknown status instead of storing it, a policy
switched off not limiting the calls, and a token signed with another secret
being rejected, and the last admin account refusing to suspend itself (409
`LAST_ADMIN`), because a suspended admin cannot log in and nobody would be left
to lift the suspension.

Run TypeScript typechecks:

```bash
# Server
cd server && npm run typecheck

# Client
cd client && npm run typecheck
```

Build production bundles:

```bash
# Server
cd server && npm run build

# Client
cd client && npm run build
```

---

## Example Gateway Request via cURL

```bash
curl -X GET http://localhost:5103/gateway/YOUR_PROJECT_ID/demo-api/products \
  -H "X-API-Key: sk_live_your_api_key_here"
```

### Response Headers

```http
HTTP/1.1 200 OK
X-Request-ID: req_a1b2c3d4e5f67890
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 1774276000
Content-Type: application/json
```
