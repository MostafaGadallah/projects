# Gadallah School - API

Backend for the school platform: students, parents, teachers and the admin
office share one system, and every rule about who may see or change what is
enforced here, on the server, not in the app.

Node.js + Express + SQLite, JWT sign-in, permissions stored as data.

```
npm install
cp .env.example .env
npm run migrate     # tables + the baseline roles and permissions
npm run seed        # demo school so you can click around
npm start           # http://localhost:4000
npm run smoke       # 49 end-to-end checks on a throwaway database
```

`npm run reset` wipes the database, migrates and seeds again.

## What it does today

- **Accounts** for students, parents, teachers and admins, with role-specific
  profile records and parent/child links.
- **Academics**: academic years, subjects, classes, which teacher teaches which
  subject in which class, and enrolments with a seat limit.
- **Content library**: videos, documents, links and assignments, filed per class
  and subject. Students and parents see only their own class, published items
  only.
- **Teacher attendance**: the admin opens a session with a place and a radius;
  the teacher can check in and out only inside that place, inside that window.
- **Fees**: invoices per student, part payments, cancellation, and a summary.
  Parents see their own family's invoices only.
- **Audit log**: every create/update/delete records who did it.

## Demo accounts

All seeded accounts use the password in `SEED_DEFAULT_PASSWORD` (`Passw0rd!`).

| Role    | Email                                | Notes                              |
| ------- | ------------------------------------ | ---------------------------------- |
| Admin   | admin@gadallah.school                | Nour Abdelrahman, the office       |
| Teacher | sara.mansour@gadallah.school         | Maths, homeroom of Grade 10 - A    |
| Teacher | hoda.salem@gadallah.school           | Arabic, homeroom of Grade 10 - B   |
| Student | adam.hany@student.gadallah.school    | Grade 10 - A                       |
| Student | ali.nabil@student.gadallah.school    | Grade 11 - A                       |
| Parent  | hany.mostafa@example.com             | Father of Adam                     |

## Roles are data, not code

There are four roles to start with, and adding a fifth does not touch a route
file:

| Role       | Scope      | Can do                                                  |
| ---------- | ---------- | ------------------------------------------------------- |
| `admin`    | `all`      | everything (holds the `*` permission)                   |
| `teacher`  | `classes`  | read their students, their classes, add content, record their own attendance |
| `student`  | `self`     | read their own class, subjects and materials             |
| `parent`   | `children` | read their children, their class and materials, their fees |
| `supervisor` | `all`    | seeded as an example of an extra read-only role          |

Three tables carry this: `roles` (with a `scope`), `permissions` (one row per
action, e.g. `content.manage`), and `role_permissions`. `authenticate` loads the
signed-in person's permission set on every request, and routes are guarded with
`requirePermission('content.manage')`. Change a role's permissions in the
database, or through `PUT /api/roles/:id/permissions`, and the next request
follows the new rules - nobody has to wait for a token to expire.

The `scope` decides *which rows* a permission reaches:

- `all` - the whole school
- `classes` - the classes this person teaches (their teacher record)
- `self` - their own records (their student record)
- `children` - the students linked to their parent record

`src/services/access.js` is the only place that turns a scope into a query, so a
new role picks a scope and inherits every rule correctly.

To add a role: `POST /api/roles` with a key, a name, a scope and the permission
keys. Then create accounts on it with `POST /api/users`. A role whose scope is
`self`, `classes` or `children` needs the matching profile block in the request
(`student`, `teacher` or `parent`), because that is what the scope reads.

## Attendance is tied to a place

The admin creates a session (`POST /api/attendance/sessions`) with a date, an
opening and closing time, a latitude, a longitude and a radius in metres. The
teacher's app sends `{ "latitude": ..., "longitude": ... }` to
`POST /api/attendance/sessions/:id/check-in` and later `.../check-out`.

The server measures the distance itself:

- outside the radius -> `422` with the distance it computed and the allowed radius
- before opening or after closing -> `400` with the window
- a second check-in, or checking out before checking in -> `409` / `400`
- a check-in more than `ATTENDANCE_GRACE_MINUTES` after opening is stored as
  `late`, with the minutes recorded

The app cannot fake this by sending a different id: only the teacher the session
belongs to may record it, and admins cannot record attendance for them.

## Layout

```
src/
  app.js                 express app, middleware, error handling
  server.js              process entry point, graceful shutdown
  config.js              environment, with safe defaults for development
  db/
    schema.sql           tables and indexes
    seed-rbac.sql        baseline permissions and roles (idempotent)
    migrate.js           applies both files
    seed.js              demo school
    connection.js        the single SQLite handle
  middleware/
    authenticate.js      verifies the token, loads role, scope and permissions
    authorize.js         requirePermission(...)
    error-handler.js     JSON errors, database constraint translation
  services/              the rules: access, users, roles, academics, people,
                         attendance, content, finance, audit
  routes/                thin HTTP layer, one router per resource family
  utils/                 validation, passwords, tokens, geo, audit, throttle
scripts/smoke.mjs        end-to-end permission checks
mobile/                  Expo React Native app for phones (see mobile/README.md)
docs/API.md              every endpoint
```

## Configuration

Everything the school has to supply is an environment variable; nothing secret
is in the repository. See `.env.example`:

- `JWT_SECRET` - required in production, the app refuses to start without it
- `DATABASE_FILE` - the SQLite file (becomes a connection string for PostgreSQL)
- `SEED_DEFAULT_PASSWORD`, `ATTENDANCE_GRACE_MINUTES`, `PORT`, `CORS_ORIGIN`
- `MEDIA_STORAGE_BASE_URL`, `PAYMENT_GATEWAY_KEY` - placeholders for later

## Left for you to decide

- **PostgreSQL**: the SQL is plain and lives in one schema file. Moving over means
  swapping `db/connection.js` for `pg` and adjusting the few SQLite-isms
  (`strftime`, `AUTOINCREMENT`). Worth doing once the screens are agreed.
- **Where videos and files live**: the API stores links and metadata only. Pick a
  storage provider (or keep using the school's Drive) and put its base URL in
  `MEDIA_STORAGE_BASE_URL`.
- **Online payments**: fees are recorded by the office today (cash, bank
  transfer, card). A payment gateway can be added behind
  `POST /api/finance/invoices/:id/payments` without changing the model.
- **Notifications**: no push or email yet. The pieces exist (audit log, invoices
  with due dates) but nothing sends.
- **More roles**: `supervisor` is seeded as a read-only example. A schedule
  organiser would be a second row plus `academic.manage`.

## Security notes

- Passwords are bcrypt hashes; tokens are signed JWTs with an issuer and expiry.
- Failed sign-ins are throttled per email and IP (10 in 15 minutes).
- Every query that returns other people's data goes through a scope check; the
  smoke test proves a student, a parent and a teacher each get `403` on the
  things that are not theirs.
- Disabled accounts are refused on the next request, even with a valid token.
- The audit log records who changed what, with the actor's user id.
