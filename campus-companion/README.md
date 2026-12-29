# Campus Companion

A university companion: courses, assignments, exams, lecture notes, a weekly
schedule, notifications and a small AI study helper. Two parts:

- [`server/`](server) — Express + TypeScript REST API on Prisma, JWT auth.
- [`mobile/`](mobile) — Expo / React Native client that talks to it.

## Server

From the project root, the same thing in two commands: `npm run setup` then
`npm run dev:all` (the API and the Expo dev server together).

```bash
cd server
npm install
npm run dev          # http://localhost:5105
```

That is the whole setup. There is no `.env` to fill in and no database server to
install: `npm run dev` creates `prisma/dev.db` (SQLite) from the schema on first
run and starts the API on port 5105, where `/api/health` answers. `.env.example`
lists the variables you can override in an optional `.env`; `NODE_ENV=production`
refuses to start without a real `DATABASE_URL` and `JWT_SECRET`.

```bash
npm run db:setup     # prisma generate + prisma db push, by hand
npm run build        # tsc to dist/
npm start            # run the built server
```

### Test the server

```bash
cd server
npm test
```

59 tests in two files, no external services:

- `tests/validation.test.ts` (17) — every request schema in `src/validation`.
- `tests/api.test.ts` (42) — the routes themselves through `supertest` against a
  throwaway `prisma/test.db`: registration and login, the course and enrolment
  rules, assignments, exams, notes, the schedule, notifications, the profile, the
  AI endpoint, and the 404 handler. It also covers who is refused: a student
  cannot edit a course, read another user's note or change a class, and a
  non-member sees a 404 rather than the record, and a student's own assignment
  stays theirs: the instructor cannot read it, edit it or delete it by id. A timetable entry is checked
  against the clock: an event that ends before it starts, ends the moment it
  starts, or is moved so that it would, is refused with a 400. The day filter on
  the schedule is a whole number from 0 to 6 or a 400 as well: a word or an empty
  value used to reach the database as NaN and answer 500.

The database is rebuilt for every run, so the tests never touch `prisma/dev.db`.

## Who can do what

Registering creates a normal account. Creating a course makes you its
**instructor**; anyone else joins with `POST /api/courses/:id/enroll` as a
**student**.

| | Instructor | Student |
| --- | --- | --- |
| Read the course, its timetable, assignments and exams | yes | yes, once enrolled |
| Edit or delete the course | yes | no (403) |
| Set course assignments, exams and classes | yes | no (403) |
| Personal assignments and personal schedule events | yes | yes, private to them |
| Notes | own notes only | own notes only |

A record you cannot see answers 404, so a course or note you are not part of does
not confirm that it exists.

## Mobile

```bash
cd mobile
npm install
npm start
```

`npm start` opens the Expo dev server (`a` Android, `i` iOS, `w` browser). Point
the API base URL in `src/constants/config.ts` at the server before running
against a local backend.

```bash
npm run typecheck
```

The app typechecks on a fresh clone. One web-only component imports a CSS module
(`src/components/animated-icon.web.tsx`), and the declaration for that import is
checked in at `src/types/css-modules.d.ts`.

## API surface

Everything is mounted under `/api`: `/auth` (register, login, me), `/profile`,
`/courses`, `/assignments`, `/exams`, `/notes`, `/schedule`, `/notifications`,
`/ai`, `/health`. Everything except `/auth/register`, `/auth/login` and
`/health` expects `Authorization: Bearer <token>`.

Responses are `{ success, data }` on the way out and
`{ success: false, message, errors? }` on the way in, with `errors` keyed by
field for a validation failure.

## Layout

```
campus-companion/
├── server/
│   ├── prisma/            schema.prisma (SQLite)
│   ├── scripts/           prepare-db: creates the database before `dev`
│   ├── src/
│   │   ├── controllers/   one per resource
│   │   ├── services/      business logic and Prisma queries
│   │   ├── validation/    zod schemas per resource
│   │   ├── middleware/    auth, error handler, 404
│   │   └── routes/        wiring
│   └── tests/             validation and route tests
└── mobile/
    └── src/               screens, navigation, api client, theme
```

## Known limitations

- **The AI helper does not call a model.** `src/services/ai.service.ts` builds
  its answer from the caller's courses, assignments and exams with a few canned
  templates; `AI_API_KEY` is read but no provider is wired in. Swapping in a real
  call is a single function.
- **Nothing generates notifications yet.** The API can list, mark and delete them,
  and `createNotification` is there for a future job, but no code calls it.
- **No file uploads.** `avatarUrl` is a URL the client supplies, not an upload.
- **The mobile client is a client, not a store build.** It runs through Expo and
  needs `EXPO_PUBLIC_API_URL` (or the config file) pointed at the server.
