# Delivery Tracking Platform (Project 13)

A full-stack, production-grade logistics and delivery tracking platform built with **Node.js, Express, TypeScript, Prisma ORM, PostgreSQL/SQLite, Zod validation, JWT authentication**, and an **Expo React Native** mobile application.

---

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## Architecture Overview

```text
Mobile Client (Expo React Native)
             │
             ▼ REST API (Express + TypeScript)
             │
   ┌─────────┴─────────┐
   │  Services Layer   │ (Auth, Delivery, Driver, Tracking, Admin)
   └─────────┬─────────┘
             │
   ┌─────────┴─────────┐
   │    Prisma ORM     │ (Schema Models & Transactions)
   └─────────┬─────────┘
             │
             ▼ Database (PostgreSQL / SQLite)
```

---

## Core Roles & Domain Capabilities

### 1. Customer
- Account registration & JWT login.
- Delivery request creation with automatic unique tracking code generation (`DEL-2026-XXXXXX`).
- Real-time delivery list filtering (`ALL`, `PENDING`, `IN_TRANSIT`, `DELIVERED`, `CANCELLED`).
- Detailed delivery view with step-by-step visual status timeline.
- Delivery cancellation for eligible initial states (`PENDING`, `CONFIRMED`).
- Public tracking code lookup tool.

### 2. Driver
- Driver portal with real-time Availability Toggle (`AVAILABLE`, `BUSY`, `OFFLINE`).
- Assigned delivery list with inline `Accept` & `Decline` actions.
- Controlled driver workflow state machine (`ASSIGNED` $\rightarrow$ `PICKED_UP` $\rightarrow$ `IN_TRANSIT` $\rightarrow$ `OUT_FOR_DELIVERY` $\rightarrow$ `DELIVERED`).
- Live GPS location checkpoint submission (`POST /api/driver/deliveries/:id/tracking`).

### 3. Admin
- Platform metrics dashboard (total users, active deliveries, completed count, active drivers).
- Driver fleet management with status toggle (`ACTIVE` / `INACTIVE`) and vehicle metadata.
- System-wide delivery overview with interactive driver assignment & reassignment picker modal.

---

## Controlled State Machine

Delivery status transitions strictly follow business rules validated by `DeliveryService`:

$$\text{PENDING} \longrightarrow \text{CONFIRMED} \longrightarrow \text{ASSIGNED} \longrightarrow \text{PICKED\_UP} \longrightarrow \text{IN\_TRANSIT} \longrightarrow \text{OUT\_FOR\_DELIVERY} \longrightarrow \text{DELIVERED}$$

- **Alternative paths**: `CANCELLED` (by Customer/Admin) or `FAILED` (by Driver/Admin).
- Arbitrary jumps (e.g. `PENDING` directly to `DELIVERED`) are rejected with `400 Bad Request`.
- Status changes run inside atomic Prisma `$transaction` blocks updating delivery status, status audit history, active driver counters, and activity logs.

---

## Project Setup & Running Locally

From the project root, the same thing in two commands: `npm run setup` then
`npm run dev:all` (the API and the Expo dev server together).

### 1. Server Setup

```bash
cd server
npm install
cp .env.example .env   # optional: the defaults already run
npx prisma generate
npx prisma db push     # optional: npm run dev does this
npm run dev
```

The REST API will run on `http://localhost:5106`.

Public signup creates customers and drivers only. The first administrator is
created from the command line:

```bash
npm run create-admin -- admin@example.com password123 "Admin Name"
```

After that, an administrator can create further accounts (including other
administrators) with `POST /api/admin/users`.

### 2. Mobile Setup

```bash
cd mobile
npm install
npm run start
```

For Android Emulator or Web execution:
- Android: `npm run android`
- Web: `npm run web`

---

## Live tracking

Socket.IO runs on the same HTTP server. A socket authenticates with the same JWT
as the REST API and then asks to watch one delivery:

```js
socket.emit('tracking:subscribe', { deliveryId });
socket.on('tracking:update', (update) => { /* lat, lng, status, note */ });
```

Only the delivery's customer, its assigned driver and an admin are allowed into
that delivery's room. When the courier submits a checkpoint through
`POST /api/driver/deliveries/:id/tracking`, the server broadcasts
`tracking:update` to the room, so the map moves without polling. If realtime is
not running, the checkpoint is still stored and the REST endpoints still answer.

A checkpoint says where the courier is, not what state the delivery is in: it
carries the delivery's own status, and moving the delivery to another status is
`PATCH /api/driver/deliveries/:id/status`, which checks the transition, stamps
`actualDeliveredTime` and writes the status history. A checkpoint that names a
different status is refused with a `400`.

## Testing & Verification

### Backend Verification

```bash
cd server
npm run typecheck  # TypeScript compile check
npm run build      # Build dist/ outputs
npm test           # 43 jest integration tests (supertest against the Express app)
```

`npm test` runs jest with a `globalSetup` that pushes the Prisma schema into a
throwaway `prisma/test.db` (loaded through `.env.test`), so a run never touches
the development database or its data. The suite covers registration and login
for the three roles, the delivery lifecycle from `PENDING` to `DELIVERED`, the
rejected illegal status jump, driver assignment and acceptance, GPS checkpoints,
the public tracking lookup, cancellation rules, cross-customer access (403), a
delivery fee of zero kept at zero while an absent one defaults to 15, the admin
statistics, a driver who cannot be deactivated while a delivery is still in
progress (and can once it is closed), and the realtime broadcast below.

### Mobile Verification

```bash
cd mobile
npx tsc --noEmit   # TypeScript compile check (0 errors)
npm test           # 31 jest unit tests over the mobile helpers in src/lib
```

The mobile suite covers the API error mapping, the status labels and their
history, role checks, the form validation rules and the date formatting. It is
separate from the backend suite, so run it from `mobile/`.
