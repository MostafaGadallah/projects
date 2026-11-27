# AI Customer Support Platform - Backend & AI Foundation (Project 14)

A production-grade, enterprise-ready AI Customer Support Platform backend built with Node.js, Express, TypeScript, Prisma ORM, and JWT authentication. It seamlessly combines traditional support ticketing workflows with an intelligent RAG (Retrieval-Augmented Generation) AI assistant foundation and role-based access control.

---

## 🌟 Key Features

- **Role-Based Access Control (RBAC):**
  - **CUSTOMER:** Create/view own tickets, communicate with AI, search public knowledge base.
  - **AGENT:** View assigned/unassigned tickets, reply to tickets, post internal notes (hidden from customers), escalate, manage knowledge base.
  - **ADMIN:** Manage users, assign agents, create categories, manage knowledge base, inspect system telemetry & AI usage analytics.

- **Strict Ticket Lifecycle Workflow:**
  - Sequential unique ticket numbering (`TKT-2026-000001`).
  - Status transitions (`OPEN` -> `IN_PROGRESS` -> `WAITING_FOR_CUSTOMER` -> `RESOLVED` -> `CLOSED` & `ESCALATED`).
  - Full audit trail tracking status changes (`TicketStatusHistory`) and assignment history (`TicketAssignment`).

- **Internal Notes & Customer Privacy:**
  - Support agents can write internal notes on tickets.
  - **Zero-Trust Customer Isolation:** Internal notes are strictly excluded from customer-facing API responses.

- **Intelligent RAG AI Support Assistant:**
  - Automated retrieval of published Knowledge Base articles.
  - Contextual response generation with confidence scoring and fallback handling.
  - Automatic escalation triggers when customers request human assistance or ask about sensitive account/billing actions.
  - Flexible provider abstraction (`MockAIProvider` for offline zero-key dev/test environments and `LLMProvider` for real OpenAI REST integration).
  - Telemetry logging (`AIInteraction`) tracking tokens, latency, success rates, and escalations.

---

## 🏗 System Architecture

```text
HTTP Request
  ↓
Express Router (`/api/...`)
  ↓
RBAC Middleware (`requireAuth`, `requireRole`)
  ↓
Controller Layer (`zod` input validation)
  ↓
Service Layer (Business logic & workflow constraints)
  ↓
AI Layer (Provider abstraction, RAG KB Retriever, Prompt Sanitizer)
  ↓
Repository Layer (Prisma ORM & SQLite/PostgreSQL Database)
```

---

## ⚙ Environment Variables Configuration

Copy `.env.example` to `.env`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET="super-secret-jwt-key-change-in-production-2026"
JWT_EXPIRES_IN="7d"

# AI Provider Configuration
# Supported providers: "mock" | "openai"
AI_PROVIDER="mock"
AI_API_KEY=""
AI_MODEL="gpt-4o-mini"
AI_MAX_TOKENS=500
AI_TEMPERATURE=0.7

CLIENT_URL="http://localhost:5173"
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Database Setup & Seeding
```bash
npm run db:push
npm run db:seed
```

### 3. Start Development Server
```bash
npm run dev
```

Server runs on: `http://localhost:5000`

---

## 🧪 Testing & Verification

Run the automated integration test suite:

```bash
# Typecheck
npm run typecheck

# Production Build
npm run build

# Run Integration Tests
npm test
```

---

## 📡 API Endpoint Overview

### 🔐 Auth (`/api/auth`)
- `POST /api/auth/register` - Register new user (Customer, Agent, Admin)
- `POST /api/auth/login` - User login & JWT issuance
- `GET /api/auth/me` - Get current authenticated user profile

### 🎫 Tickets (`/api/tickets`)
- `POST /api/tickets` - Create a new support ticket
- `GET /api/tickets` - List tickets (filtered by customer, status, priority, category)
- `GET /api/tickets/:id` - Get ticket details
- `PATCH /api/tickets/:id/status` - Update ticket status
- `POST /api/tickets/:id/assign` - Assign agent to ticket (Agent/Admin)
- `POST /api/tickets/:id/escalate` - Escalate ticket
- `GET /api/tickets/:id/messages` - Get conversation messages
- `POST /api/tickets/:id/messages` - Add message to ticket
- `POST /api/tickets/:id/internal-notes` - Add internal note (Agent/Admin only)

### 📚 Knowledge Base (`/api/knowledge`)
- `GET /api/knowledge` - Public search for published articles
- `GET /api/knowledge/:slug` - View article details by slug
- `GET /api/knowledge/admin/all` - List all articles including drafts (Agent/Admin)
- `POST /api/knowledge` - Create article (Agent/Admin)
- `POST /api/knowledge/:id/publish` - Publish article (Agent/Admin)

### 🤖 AI Assistant (`/api/ai`)
- `POST /api/ai/chat` - Chat with AI customer support assistant using RAG context

### 🛡 Admin (`/api/admin`)
- `GET /api/admin/users` - List system users
- `PATCH /api/admin/users/:id/status` - Suspend or activate user accounts
- `PATCH /api/admin/users/:id/role` - Update user permissions
- `GET /api/admin/ai/usage` - AI usage telemetry & token analytics
- `GET /api/admin/analytics` - System-wide support metrics
