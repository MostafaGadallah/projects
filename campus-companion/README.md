# Campus Companion

A university companion: courses, assignments, exams, lecture notes, a weekly
schedule, notifications and a small AI study helper. Two parts:

- [`server/`](server) — Express + TypeScript REST API on Prisma, JWT auth.
- [`mobile/`](mobile) — Expo / React Native client that talks to it.

## Server

```bash
cd server
npm install
cp .env.example .env      # then fill in DATABASE_URL and JWT_SECRET
npx prisma db init --db "$DATABASE_URL"   # first time: build the schema in that database
npx prisma db sign                        # mark it as matching the contract
npm run dev                               # tsx watch, http://localhost:5105
```

Health check: `http://localhost:5105/api/health`. After editing the contract,
`npx prisma migration plan` writes the migration and `npx prisma db migrate
--db "$DATABASE_URL"` applies it; `npm run contract:emit` regenerates the
client types. These are the Prisma ORM 8 commands (`prisma-8.md` has the
upstream notes), not the Prisma 6 `db push` / `migrate dev` pair.

> **This is the one project in the repo that is not self-contained.** The server
> targets PostgreSQL 15 or newer (it is on the Prisma ORM 8 early-access
> packages, `@prisma/cli-engine` and `@prisma/orm-postgres`, with the data
> contract in `server/prisma`). Point `DATABASE_URL` at a Postgres instance you
> have; there is no SQLite path in this setup.

### Test the server

```bash
cd server
npm test
```

Vitest, 16 tests in one file, no database and no network: it exercises every
request schema in `src/validation` — registration and login, courses, exams,
assignments, notes, profile updates and schedule events — against the required
fields, the length limits, the allowed priorities, the credit and duration
ranges, the date parsing, the avatar URL check and the `HH:mm` time format.

The service and route layers are not covered yet; they need a live database.

## Mobile

```bash
cd mobile
npm install
npm start
```

`npm start` opens the Expo dev server (`a` Android, `i` iOS, `w` browser). Point
the API base URL at the server from the app's config before running against a
local backend.

```bash
npm run typecheck
```

The app typechecks on a fresh clone. One web-only component imports a CSS module
(`src/components/animated-icon.web.tsx`), and the declaration for that import is
checked in at `src/types/css-modules.d.ts`; without it `tsc` failed with TS2307
until Expo generated its own types on first start.

## API surface

Everything is mounted under `/api`: `/auth` (register, login, me), `/profile`, `/courses`, `/assignments`, `/exams`,
`/notes`, `/schedule`, `/notifications`, `/ai`, `/chat`, `/health`. Everything
except `/auth/register`, `/auth/login` and `/health` expects
`Authorization: Bearer <token>`.

## Layout

```
campus-companion/
├── server/
│   ├── prisma/            data contract, migrations, Prisma 8 notes
│   └── src/
│       ├── controllers/   one per resource
│       ├── services/      business logic and Prisma queries
│       ├── validation/    zod schemas per resource
│       ├── middleware/    auth, error handler, 404
│       └── routes/        wiring
└── mobile/
    └── src/               screens, navigation, api client, theme
```

## Known limitations

This is the one project here that needs a database server, and the only one whose
data does not survive a restart on a clean machine.

- **Nothing persists today.** The server runs on the Prisma ORM 8 early-access
  packages (`@prisma/orm-postgres`) against PostgreSQL. Each of its eight services
  wraps its queries in a try/catch and falls back to an in-memory `Map`, so the API
  answers with no database at all and every write is lost when the process stops.
- **It needs PostgreSQL 15+.** `DATABASE_URL` defaults to a localhost Postgres. The
  `docker-compose.yml` here starts one alongside the API.
- **What moving it to SQLite would take.** It is not a schema port. It means
  replacing the data layer: swap `@prisma/orm-postgres` for the standard Prisma
  client, turn the eight models (User, Course, Enrollment, Assignment, Exam,
  ScheduleEvent, Note, Notification) into a SQLite schema, rewrite
  `src/prisma/db.ts` (one file), keep the query shapes the services already use,
  and drop the in-memory fallbacks once the database works. The Postgres-specific
  parts are small: the contract's `TimestamptzString` and
  `temporal.updatedAtString()` annotations and the autoincrement ids. The real work
  is a route-level test suite, because the 16 tests here cover the request schemas
  only. Estimate: one to two days, on the largest surface in the repository.
