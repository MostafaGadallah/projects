# Project 12 — Event Management Platform

A realistic, production-oriented Event Management Platform built with **Node.js, Express, TypeScript, Prisma ORM, PostgreSQL/SQLite**, and **React (Vite)**.

The platform provides role-based access control (`ATTENDEE`, `ORGANIZER`, `ADMIN`), event lifecycle management, concurrency-safe capacity enforcement, cryptographically secure QR ticket generation, ticket validation, and check-in workflows with double check-in prevention.

---

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## Key Features

### 1. Authentication & Security (RBAC)
- User registration and login with `bcryptjs` password hashing and JWT authentication.
- Three core roles:
  - **`ATTENDEE`**: Browse events, register, view digital tickets, present QR code passes.
  - **`ORGANIZER`**: Create events (Drafts), edit, publish, cancel, manage attendee rosters, scan/validate tickets, view live attendance metrics.
  - **`ADMIN`**: Category taxonomy governance, event monitoring, platform oversight.
- Server-side organizer ownership verification ensuring organizers can only manage events they own.

### 2. Event Lifecycle & Discovery
- Event states: `DRAFT` → `PUBLISHED` → `CANCELLED` / `COMPLETED`.
- Public event discovery API and UI supporting full-text search, category taxonomy filtering, date filtering, and pagination.

### 3. Concurrency-Safe Registration & Capacity Enforcement
- Atomic transaction-level capacity checking preventing overbooking.
- Duplicate registration prevention (`409 ALREADY_REGISTERED`).
- Draft event registration blocking (`400 EVENT_NOT_PUBLISHED`).

### 4. Cryptographically Secure QR Ticketing
- Ticket issuance with cryptographically strong 128-bit hex tokens (`TKT-...`). Zero sensitive PII exposed in QR codes.
- High-res PNG Data URL QR code generation rendered on digital event passes.

### 5. Check-In Portal & Double Check-In Protection
- Live ticket scanner and validation portal (`POST /api/events/:id/check-in`).
- **Atomic Double Check-In Protection**: Rejects repeat check-in attempts with `409 TICKET_ALREADY_USED`.
- Check-in aggregate metrics (`totalRegistrations`, `checkedIn`, `notCheckedIn`, `occupancyRate`).

---

## Tech Stack

### Backend
- **Node.js** & **Express**
- **TypeScript**
- **Prisma ORM**
- **PostgreSQL / SQLite** (`dev.db` configured for dev testing)
- **JWT** & **Bcryptjs**
- **Zod** (Input validation)
- **QRCode** (QR image generation)

### Frontend
- **React 19**
- **TypeScript**
- **Vite**
- **React Router Dom v7**
- **Axios** (API client with JWT interceptors)
- **React Hook Form** + **Zod**
- **Lucide React** (Icons)

---

## Folder Structure

```text
event-management-platform/
├── server/
│   ├── prisma/
│   │   └── schema.prisma         # Prisma data models (User, Event, Category, Registration, Ticket, CheckIn, EventStaff, ActivityLog)
│   ├── src/
│   │   ├── config/               # Environment & Prisma singletons
│   │   ├── middlewares/          # Auth, RBAC, 404, & Error handling
│   │   ├── modules/
│   │   │   ├── auth/             # Register, Login, Me endpoints
│   │   │   ├── categories/       # Category taxonomy CRUD
│   │   │   ├── events/           # Event CRUD, Publish, Cancel, Discovery
│   │   │   ├── registrations/    # Capacity-checked registration & cancellation
│   │   │   ├── tickets/          # Ticket retrieval & QR token validation
│   │   │   └── checkin/          # Check-in processing & summary metrics
│   │   ├── utils/                # QR generator, Errors, Response helpers
│   │   ├── tests/
│   │   │   └── api.test.ts       # End-to-end API & business logic test suite
│   │   ├── app.ts                # Express app assembly
│   │   └── server.ts             # Server entry point
│   ├── package.json
│   └── tsconfig.json
│
└── client/
    ├── src/
    │   ├── api/                  # Axios API modules (auth, events, categories, registrations, tickets, checkin)
    │   ├── components/           # UI design system (Badge, Button, Input, Select, Modal, Spinner, Navbar, Footer, Layout, ProtectedRoute)
    │   ├── context/              # AuthContext provider
    │   ├── pages/
    │   │   ├── auth/             # LoginPage, RegisterPage
    │   │   ├── events/           # EventsPage (Discovery), EventDetailPage
    │   │   ├── attendee/         # MyRegistrationsPage, MyTicketsPage, TicketDetailPage (Digital QR Pass)
    │   │   ├── organizer/        # OrganizerDashboard, MyEventsPage, CreateEventPage, EditEventPage, AttendeeManagementPage, CheckInScannerPage, CheckInSummaryPage
    │   │   └── admin/            # AdminDashboard (Categories Taxonomy Management)
    │   ├── types/                # TypeScript interface contracts
    │   ├── App.tsx               # App routing configuration
    │   └── main.tsx
    ├── package.json
    └── vite.config.ts            # Proxy setup for http://localhost:5108
```

---

## Quick Start & Local Running

From the project root, the two commands that do all of it: `npm run setup` then
`npm run dev:all` (API and client together, each on its own port).

### Prerequisites
- Node.js (v20 or newer; `engines` in `package.json` enforces it)
- npm

### 1. Backend Setup & Server Start

```bash
cd server
npm install
npx prisma generate
npx prisma db push     # optional: npm run dev does this
npm run dev
```

The Express API server starts at `http://localhost:5108`. Health check: `http://localhost:5108/api/health`.

### 2. Frontend Setup & Client Start

In a separate terminal:

```bash
cd client
npm install
npm run dev
```

The Vite dev server starts at `http://localhost:3108`.

---

## Verification & Testing Commands

To run full TypeScript typechecking, builds, and automated E2E test suites:

### Backend Verification
```bash
cd server
npm run typecheck    # Verifies zero TypeScript errors
npm run build        # Builds production distribution (dist/)
npm test             # 62 API tests in 6 files, on a separate prisma/test.db
```

`tests/cancellation.test.ts` covers what cancelling an event does to the people
signed up for it: the active registrations end with it, the attendee list stops
showing them as registered, and both a fresh registration and a check-in are
refused afterwards. `tests/checkin-race.test.ts` scans one ticket from four
places at once, the way a door does: exactly one scan succeeds, the other three
answer 409 `TICKET_ALREADY_USED`, and one check-in row exists afterwards.

The suite needs no `.env` and no server: `tests/api.test.ts` walks the event
lifecycle from draft to check-in, and `tests/coverage.test.ts` covers the rest of
the surface: category rename with the admin-only delete, an attendee refused on
category and event creation, an end date before the start date, a draft kept out
of the public listing until it is published, my-events scoped per organizer,
another organizer refused on an edit, registration and the ticket and
registration lists, a stranger refused on someone else's ticket, an unknown
ticket code refused, cancellation blocking late registrations, the attendee list
restricted to organizers, and the profile endpoint with and without a token.
A third group pins capacity and tickets: a one-seat event taking exactly one
attendee and refusing the next, another organizer refused on publish, a real
ticket code validating with the attendee name, an organizer of another event
refused on that ticket, the check-in summary before check-in, and search over
the public listing. The last two cover registration cancellation: the seat is
freed, the ticket stops validating and someone else can take the seat, and a
cancellation with no active registration answers 404. A registration whose ticket
has already been scanned at the door cannot be cancelled (409 `ALREADY_CHECKED_IN`):
doing so left the check-in row in place and dropped the person out of the
attendance count. Two more pin visibility:
a draft is refused to an attendee and served to its organizer, and the public
listing reports pagination metadata, and assigned check-in staff can validate a
ticket only after they are assigned to that event. Query strings are checked as well: a
non-numeric limit or an unparseable date answers 422 instead of 500, a negative
page is clamped to 1 and an oversized limit is capped at 100. The publish state
machine is pinned as well: a published event cannot be re-published and a
cancelled one cannot go back on sale.

### Frontend Verification
```bash
cd client
npm run build        # Executes Vite production bundle compilation
```

---

## Production Deployment Considerations
1. Replace SQLite (`file:./dev.db`) with production PostgreSQL (`DATABASE_URL`).
2. Supply a strong 64+ character `JWT_SECRET` in production `.env`.
3. Configure CORS `CORS_ORIGIN` to match production frontend URL.
