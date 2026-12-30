# Gym Management & AI Coaching Platform

A production-grade full-stack gym management platform with AI-powered coaching, realtime chat, and comprehensive business management.

## Features

- **Multi-role system**: Admin, Receptionist, Coach, Member
- **Membership management**: Plans, subscriptions, freezes, payments
- **Attendance tracking**: Check-in/check-out with duplicate prevention
- **Workout planning**: Exercise library, plan builder, day/exercise/set structure
- **Nutrition planning**: Meal plans with macro tracking
- **Progress tracking**: Body measurements, progress photos, trend visualization
- **AI Coach**: AI-powered workout/nutrition suggestions with coach approval workflow
- **Realtime chat**: Member ↔ Coach communication via Socket.IO
- **Notifications**: In-app + push notification system
- **Analytics**: Attendance trends, revenue reports, member growth
- **Audit logging**: Complete action tracking for compliance

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Recharts |
| Backend | Node.js, TypeScript, Express 5 |
| Database | SQLite through Prisma ORM |
| Cache/Queue | Redis (optional; the app runs without it) |
| Realtime | Socket.IO (planned for the coaching chat) |
| Auth | JWT, Argon2id |
| AI | Local deterministic plan generator (no key, no network) |
| Testing | Vitest, Supertest |
| Infrastructure | A single Node process; nothing else to install |

## Getting Started

### Prerequisites

- Node.js 20+
- npm

No database server, no Docker and no Redis: SQLite is a file next to the app and
Redis is optional.

### Setup

From the project root, two commands:

```bash
npm run setup     # installs the server and the client
npm run dev:all   # API on http://localhost:5109, client on http://localhost:3109
```

The API creates `server/prisma/dev.db` on first start, so there is no migration
step and no database server to install. `npm run seed` inside `server/` adds the
demo data (coaches, members, sessions); it creates the database too if it is
missing.

### Environment Variables

No `.env` is needed in development: a missing `DATABASE_URL` falls back to that
SQLite file and a missing JWT secret to a dev-only value, while
`NODE_ENV=production` refuses to start without real ones. Copy
`server/.env.example` to `server/.env` only to change the port or a secret.

The gym's day is the gym's, not UTC's: `localDayWindow` takes the timezone from
the environment and ends the day at the next local midnight, so a day whose
clock changes length (Egypt's 29 October is 25 hours) still covers all of its
own hours.

## Project Structure

```
gym-management-ai/
├── client/              # React frontend (Vite)
├── scripts/             # setup.mjs and dev.mjs, the two commands at the top
├── server/              # Express backend
│   ├── prisma/          # Database schema
│   ├── scripts/         # prepare-db.ts, the schema push before a dev run
│   ├── src/
│   │   ├── config/      # Environment & configuration
│   │   ├── infrastructure/  # Database, Redis and the logger
│   │   ├── modules/     # Domain modules (auth, members, subscriptions, etc.)
│   │   ├── shared/      # Middleware, errors, types and utils
│   │   └── utils/       # listen.ts, which moves to the next port when one is taken
│   └── tests/           # Integration and unit tests
└── package.json         # setup and dev:all
```

## API so far

Accounts and members are the working modules. Everything below runs against
SQLite, so no database server, Redis or hosted service is needed.

### Accounts

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Creates an account. The first account on an empty install becomes `ADMIN`; every later one is a `RECEPTIONIST`. A caller cannot ask for a role. |
| `POST` | `/api/auth/login` | Returns an access token and the account. A wrong password and an unknown email answer identically. |
| `GET` | `/api/auth/me` | The account behind the token. |
| `GET` | `/api/auth/users` | Lists accounts. `ADMIN` only. |

Passwords are hashed with argon2id and never leave the server. Tokens are
Bearer JWTs signed with `JWT_ACCESS_SECRET`, valid for `JWT_ACCESS_EXPIRY`.

Ten failed sign-ins for the same email from the same address inside fifteen
minutes and the next attempt answers `429 TOO_MANY_ATTEMPTS` with the seconds to
wait; a successful sign-in clears the count. The counters live in the process,
which suits a single-process API and needs nothing installed.

A token is not a free pass: every request re-checks the account it names, so a
deactivated account is refused immediately (`403 ACCOUNT_INACTIVE`), a deleted
one is refused as gone (`401 ACCOUNT_GONE`), and a role change takes effect on
the next request rather than at the next login.

### Members (staff only)

Every member route needs `Authorization: Bearer <token>` with an `ADMIN` or
`RECEPTIONIST` account; without one it answers `401`, and a role that is not
allowed answers `403`.

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/members` | Adds a member. Unknown fields are refused, not dropped. |
| `GET` | `/api/members` | Lists members with `page`, `limit`, `status`, `planId`, `search`. |
| `GET` | `/api/members/:id` | One member, with the plan it is on. |
| `PATCH` | `/api/members/:id` | Changes the fields you send; `planId: null` takes the member off a plan. |
| `DELETE` | `/api/members/:id` | Removes the member. |
| `GET` | `/health` | Health with the database check and the optional Redis check. |

### Subscriptions (staff only)

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/subscriptions` | Puts a member on a plan. The end date comes from the plan's duration, counted from the start date (today by default). |
| `GET` | `/api/subscriptions` | Lists subscriptions with `page`, `limit`, `status`, `memberId`. |
| `GET` | `/api/subscriptions/:id` | One subscription with its member and plan. |
| `POST` | `/api/subscriptions/:id/freeze` | Freezes an active subscription until a given day. |
| `POST` | `/api/subscriptions/:id/unfreeze` | Resumes it and pushes the end date out by the days it was frozen. |
| `POST` | `/api/subscriptions/:id/cancel` | Cancels it once; a second cancel answers `409`. |
| `POST` | `/api/subscriptions/expire` | Marks every subscription whose end date has passed as `EXPIRED` and says how many it changed. Safe to call as often as you like. |

A member's `planId` follows their subscription: buying a plan moves them onto it,
and cancelling or expiring takes them off it, so the two records cannot disagree
about which plan a member is on.

Cancelling a member cancels the subscription they are still on, so nobody keeps a
running membership the gym is not being paid for. A subscription whose end date
has passed reads as `EXPIRED` even before the sweep runs, so a status never says
"active" about a membership that ended.

A member can only hold one open subscription (`PENDING`, `ACTIVE` or `FROZEN`) at
a time, so a double click cannot charge and count a member twice. A freeze only
moves the end date when the member comes back, so freezing never shortens the
membership, and a freeze that would end before the subscription already does is
refused.

### Check-ins (staff only)

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/check-ins` | Records a visit. A member with no running subscription, a frozen one, or one that has already ended is turned away with `409` and the reason in the error code. |
| `GET` | `/api/check-ins` | Lists visits with `page`, `limit`, `memberId` and `date` (`YYYY-MM-DD`). |

A member can check in once a day, where "a day" is the gym's own day, not UTC's:
`GYM_TIMEZONE` (default `Africa/Cairo`) decides when the day rolls over, so a
check-in at 00:30 belongs to the new day and cannot be repeated at 02:30. A
second attempt answers `409` and says what time the first one was. When a visit is refused because the membership has
ended, the subscription is marked `EXPIRED` on the spot, so the record is
correct even if the sweep has not run.

### Payments (staff only)

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/payments` | Records money taken for a subscription: whole cents, a method, and a reference the server issues. |
| `GET` | `/api/payments` | Lists payments with `page`, `limit`, `subscriptionId`, `status`. |
| `GET` | `/api/payments/:id` | One payment. |
| `POST` | `/api/payments/:id/refund` | Reverses a payment and cancels the subscription it paid for. |

A refund also takes the member off the plan it paid for, the same way a
cancellation does, so the member page never shows a plan nobody paid for.

There is no card processor on purpose: the project has to run with one command
and no account, so a payment is a ledger entry the front desk makes and a refund
is that entry being reversed. Amounts are whole cents, so nothing is rounded
away. A subscription can only be paid once; a second payment answers `409` and
points at the existing reference. A `PENDING` subscription becomes `ACTIVE` when
its payment is recorded.

### Coach assignments (staff only)

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/coach-assignments` | Assigns a coach account to a member. |
| `GET` | `/api/coach-assignments` | Lists assignments with `page`, `limit`, `coachId`, `memberId`, `active`. |
| `POST` | `/api/coach-assignments/:id/end` | Ends an assignment. The row stays, so the history is kept. |

The account being assigned must really have the `COACH` role; a receptionist id
answers `400 COACH_ROLE_REQUIRED` instead of quietly becoming a coach. A member
holds one coach at a time, so a second assignment answers `409` until the first
one is ended.

### Workout plans (staff and coaches)

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/workout-plans/generate` | Builds a plan for a member from a goal (`STRENGTH`, `WEIGHT_LOSS`, `ENDURANCE`) and 2-6 days a week. |
| `GET` | `/api/workout-plans` | Lists plans with `page`, `limit`, `memberId`, `status`. |
| `GET` | `/api/workout-plans/:id` | One plan with its exercises, in day and position order. |
| `POST` | `/api/workout-plans/:id/approve` | Approves a draft once. |

The generator is local and deterministic: the same request always produces the
same plan from a fixed exercise catalogue, and the plan records `engine: 'local'`
so nobody has to guess where it came from. No model key, no network, no account.

A plan is only built for a member whose subscription is actually running
(`409 NO_ACTIVE_SUBSCRIPTION` otherwise), and a member holds one open plan at a
time, so a double click cannot leave two plans to choose between.

### Progress (staff and coaches)

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/progress` | Records weight, and optionally body fat and waist, with a date. |
| `GET` | `/api/progress/members/:memberId` | Lists a member's readings, newest first. |
| `GET` | `/api/progress/members/:memberId/trend` | First reading, last reading and the change for each metric. |

A metric that was never recorded comes back as `null` with `readings: 0` rather
than a zero, so a missing measurement cannot be mistaken for a real one.

### Dashboard stats (staff only)

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/stats/overview` | Members by status, active and frozen subscriptions, subscriptions ending within seven days, this month's and last month's revenue, refunds this month, and today's check-ins. |

Every number is counted from the tables at request time; nothing is cached or
stored, so a figure cannot drift away from the rows it came from. A month is
counted in UTC, and a refund lands in the month it was made, not the month of
the payment.

A member's email is unique and a second one answers `409`. A `planId` that does
not exist answers `400 PLAN_NOT_FOUND` instead of saving a dangling reference.
Validation failures answer `422` with a field-by-field list, the same shape the
rest of the server uses.

## Switching to Postgres later

The schema is written for SQLite, but the move to Postgres is meant to be cheap:
the provider lives in one place (`prisma/schema.prisma`), dates and money are
stored in types that map cleanly (`DateTime`, whole cents in an `Int`), and the
only string-typed enums (`status`, `role`, `method`) are validated in
`src/modules/*/*.schema.ts`, so they can become real enums without touching a
service. Steps: change the `datasource` provider, set `DATABASE_URL`, run
`npx prisma migrate dev`, and keep the API responses identical. Nothing in the
controllers or services knows which database is underneath.

## Demo data

```bash
cd server
npm run seed
```

That pushes the schema and fills a fresh database with three accounts
(`owner@gym.local`, `desk@gym.local`, `coach@gym.local`, password
`demo-password-123` unless `SEED_PASSWORD` is set), three plans, five members in
different states, subscriptions, a payment, check-ins, a coach assignment, a
workout plan and a few measurements, so the dashboard has something real to
count. It is a demo seed and it clears the tables it owns first.

## Tests

```bash
cd server
npm test        # vitest + supertest, 116 tests
```

The integration tests push the schema into `prisma/test.db` themselves, so a
fresh clone needs nothing but `npm install`. They never touch `prisma/dev.db`.
They cover the account rules (first account is the admin, no role from the
caller, argon2 hashing, identical answers for a wrong password and an unknown
email, a deactivated account refused), the role guard on the account list, and
the member module end to end including the 401 without a token, and a member
who has paid cannot be deleted (409 `MEMBER_HAS_PAYMENTS`): the delete cascades
into their subscription and its payments, which would change the revenue the gym
already took. Subscriptions
are covered for the plan-length end date, the one-open-subscription rule, freeze
and resume pushing the end date out, a freeze that ends too early refused,
cancel twice, and the expiry sweep being idempotent. Check-ins are covered for
a normal visit, a second visit the same day, no subscription, a frozen
subscription, a membership that has ended (and the subscription being marked
expired as a result), and the listing filters. Payments are covered for a normal
record, a second payment refused, a pending subscription starting when paid, a
cancelled subscription refused, a fractional or zero amount refused, and a
refund cancelling the membership it paid for. Coach assignments are covered for
the role check, one coach per member, ending an assignment twice, and a member
taking a new coach once the old assignment ended. Workout plans are covered for
the generator being deterministic and goal-specific, a plan only for a running
membership, one open plan per member, approval once, and the listing filters. Progress is
covered for a dated reading, implausible values refused, newest first, and a
trend that reports the change and leaves an unrecorded metric empty. The
dashboard is covered for the counts, a last-month payment staying out of this
month, a refund landing in the refund month, an expiring subscription, and an
empty gym answering zeros.

## Architecture

**Modular monolith** with clear domain boundaries. Each module encapsulates its routes, controllers, services, and validation. Shared infrastructure handles cross-cutting concerns.

## License

Private — All rights reserved.
