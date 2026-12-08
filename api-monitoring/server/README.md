# API Monitoring Platform — Backend Services

Backend API server and automated monitoring engine built with Node.js, Express, TypeScript, SQLite, and Prisma.

## Current Architecture & Status
- **Milestone 1 — Backend Foundation**: Express App/Server separation, Zod env validation, centralized error handling.
- **Milestone 2 — Endpoint CRUD**: Full RESTful management of monitored endpoints (`MonitoredEndpoint`).
- **Milestone 3 — Monitoring Engine**: Automated polling worker, Axios HTTP requester, in-memory locking, check persistence.
- **Milestone 4 — Analytics APIs**: Calculated uptime percentage, min/max/avg latency, global overview statistics.
- **Milestone 5 — Dashboard Integration**: Centralized API contracts for React frontend dashboard.
- **Milestone 6 — Retries & Alerts**: Exponential request retries, `HEALTHY <-> FAILED` alert transition generator, NotificationService abstraction.
- **Milestone 7 — Automated Testing**: Automated test suite via Supertest & TS runner (`npm run test`).
- **Milestone 8 — Security & Hardening**: SSRF URL validation, sliding window rate limiters, graceful process shutdown.

## Quick Commands

```bash
# Install dependencies
npm install

# Create the SQLite database (prisma generate + prisma db push)
npm run db:setup

# Run automated tests (uses prisma/test.db, see .env.test)
npm run test

# Run typecheck & build
npm run typecheck
npm run build

# Start development mode
npm run dev
```

No database server, Docker or hosted service is needed: the schema ships with
SQLite and `.env` is optional (`file:./dev.db` is the default).
