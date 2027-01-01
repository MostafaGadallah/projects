# AI Customer Support Platform (Project 14)

A production-grade, enterprise-ready AI Customer Support Platform combining traditional support ticket management, an intelligent RAG (Retrieval-Augmented Generation) AI Assistant, Knowledge Base / FAQ content, agent assignment & workspace, zero-trust internal note privacy, role-based access control (RBAC), AI telemetry, and support analytics.

---

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## 🌟 Application Architecture

```text
React Client (Vite + TS)
      ↓
Axios API Client (`/api/...`)
      ↓
Express API Server (JWT Auth & RBAC Guards)
      ↓
Controllers & Services Layer
      ↓
RAG AI Engine (RAG KB Context, Prompt Sanitizer & AI Provider Abstraction)
      ↓
Prisma ORM (SQLite / PostgreSQL Database)
```

---

## 👥 Role Capabilities & User Flows

### 1. CUSTOMER ROLE
- **Dashboard:** Overview of active, waiting, resolved, and escalated support tickets.
- **Support Ticket Creation:** Validated ticket submission form with categories and priority options. Generates unique ticket number (`TKT-2026-XXXXXX`).
- **Ticket Thread:** Chronological message history. **Internal notes are 100% hidden from customers**.
- **AI Support Assistant:** Instant 24/7 AI chat using RAG Knowledge Base context with confidence indicators and automatic human escalation prompts.
- **Knowledge Base:** Public search for published articles, category filters, and tags.

### 2. SUPPORT AGENT ROLE
- **Agent Dashboard:** Operational metrics, assigned queue, urgent tickets, and priority escalation alerts.
- **Agent Ticket Workspace:** 
  - Change ticket status (`OPEN`, `IN_PROGRESS`, `WAITING_FOR_CUSTOMER`, `RESOLVED`, `CLOSED`, `ESCALATED`).
  - Assign/reassign tickets to agents.
  - Write **Internal Notes** (visually highlighted in amber, strictly hidden from customers).
  - **AI Reply Helper:** Generate AI suggested responses based on ticket context to speed up support handling.
- **Knowledge Base Management:** Full CRUD for creating, editing, publishing, and archiving knowledge articles.

### 3. ADMIN ROLE
- **System Support Analytics:** Overview metrics for total tickets, status distribution, user role distribution, and category breakdowns.
- **AI Telemetry Analytics:** Monitor AI interaction counts, prompt/response token usage, average latency (ms), escalation rates %, and telemetry logs.
- **User Management:** Search users, suspend/activate accounts, and update user permission roles (`CUSTOMER`, `AGENT`, `ADMIN`). A change that would leave no active administrator - the last one demoting or suspending itself - is refused with 409, so the desk cannot lock itself out.
- **Category Management:** Create, edit, and deactivate support ticket categories.

---

## 🚀 Getting Started

From the project root, the two commands that do all of it: `npm run setup` then
`npm run dev:all` (API and client together, each on its own port).

### 1. Backend Setup (`server/`)
```bash
cd server
npm install
npm run db:push
npm run db:seed
npm run dev
```
Backend runs on `http://localhost:5101`.

### 2. Frontend Setup (`client/`)
```bash
cd client
npm install
npm run dev
```
Frontend runs on `http://localhost:3101`.

---

## 🧪 Verification Commands

### Backend Verification
```bash
cd server
npm run typecheck   # 0 errors
npm run build       # Successful dist compilation
npm test            # 52/52 PASS
```

### Frontend Verification
```bash
cd client
npm run typecheck   # 0 errors
npm run build       # Successful production build
```

---

## 📡 Live ticket conversations

Socket.IO runs on the same HTTP server and authenticates with the same JWT as the
REST API. A socket asks to watch one ticket:

```js
socket.emit('ticket:subscribe', { ticketId });
socket.on('ticket:message', (message) => { /* a new reply */ });
socket.on('ticket:internal-note', (note) => { /* staff only */ });
```

A customer may only join their own ticket. An agent or admin also joins the
staff room for it, which is where internal notes are published: the REST API
already refuses to show a customer an internal note, and the socket is not a way
around that. A reply posted over HTTP is broadcast to the ticket room, so the
other side sees it without refreshing.

`tests/api.test.ts` walks the product, `tests/lifecycle.test.ts` the state a ticket keeps as it moves, `tests/admin-guards.test.ts` the administrator who would otherwise lock the desk out of itself, `tests/hardening.test.ts` the listing and
status-transition edges (including the admin user list and the knowledge list,
which answered 500 with the ORM message for `?page=-1`), and `tests/concurrency.test.ts` the ticket number: six
tickets submitted at the same moment each get their own `TKT-YYYY-NNNNNN`, which
they did not before (one of the simultaneous requests failed on the unique
index). Deleting a category that tickets or articles still point at answers 409
with the counts instead of the foreign-key 500 the database used to produce, and
the category can be deactivated instead. A burst of twelve is there too, because five retries were not enough for
that many contenders: the ones that lost the race kept colliding with each other
and the last ran out of attempts. The insert now retries twelve times with a
short growing pause, and a server that still cannot find a number answers 503
instead of the ORM's 500. The five files share one SQLite file and each rebuilds it, so `npm test`
runs them one at a time (`--test-concurrency=1`).

## 🔐 Security & Safety Review
- **Zero-Trust Customer Isolation:** Internal notes are enforced server-side and excluded from customer endpoints.
- **Server-Side Key Protection:** `AI_API_KEY` and JWT secrets remain strictly server-side.
- **Input Validation:** Zod schema validation enforced on all HTTP request bodies.
