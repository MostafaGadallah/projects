# 🌐 API Monitoring Platform

A production-grade, full-stack **API Health & Latency Monitoring System** featuring a high-performance Express & TypeScript backend engine, automated background workers, status transition alerts, exponential retry logic, SSRF security protection, and a modern Vite + React glassmorphism dashboard.

---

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
  - **SSRF Protection**: Blocks dangerous target URLs (loopback `127.0.0.1`, private IP ranges `10.x`, `192.168.x`, `172.16-31.x`, `localhost`).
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
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Axios, Zod, Helmet, Cors |
| **Frontend** | React, TypeScript, Vite, Axios, React Router, Custom SVG Visualization |
| **Testing** | Supertest, Custom Automated TS Test Suite (`tsx tests/api.test.ts`) |
| **DevOps** | Docker, Docker Compose, PostgreSQL Alpine |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **PostgreSQL**: v14.0 or higher (or running via Docker Compose)

---

### 1. Database & Backend Setup

Navigate to the `server/` directory:

```bash
cd server
```

Copy the environment configuration:

```bash
cp .env.example .env
```

Configure environment variables in `.env`:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/api_monitoring?schema=public"
MONITOR_RETRY_COUNT=1
MONITOR_REQUEST_TIMEOUT_MS=5000
ALLOW_PRIVATE_IPS=false
```

Install dependencies and setup Prisma:

```bash
npm install
npm run prisma:generate
npm run prisma:push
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

Open your browser at `http://localhost:5173`.

---

## 🧪 Automated Testing

The backend includes a comprehensive automated integration test suite testing Health, Endpoint CRUD, SSRF Security, Monitoring Checks, Analytics, and Alerts:

```bash
cd server
npm run test
```

Expected output:

```text
========================================
 RUNNING BACKEND AUTOMATED TEST SUITE
========================================

  ✓ GET /api/health should return 200 OK
  ✓ POST /api/endpoints with invalid payload should return 400
  ✓ POST /api/endpoints with private IP / localhost should be blocked (SSRF)
  ✓ POST /api/endpoints should create a new endpoint
  ✓ GET /api/endpoints should list endpoints
  ✓ GET /api/endpoints/:id should return endpoint details
  ✓ Monitoring Service should execute check and persist check result
  ✓ GET /api/endpoints/:id/stats should return computed metrics
  ✓ GET /api/analytics/overview should return system metrics
  ✓ GET /api/alerts should return alert event pagination
  ✓ PATCH /api/endpoints/:id should update endpoint interval
  ✓ DELETE /api/endpoints/:id should remove endpoint
  ✓ GET /api/endpoints/:id on deleted endpoint should return 404

========================================
 TEST SUMMARY: 13 PASSED, 0 FAILED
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

## 🐳 Docker Deployment

To spin up the PostgreSQL database and backend using Docker Compose:

```bash
docker-compose up --build -d
```

Check logs:

```bash
docker-compose logs -f backend
```

---

## 📝 License

ISC License. Built for Software Engineering Portfolio Demonstration.
