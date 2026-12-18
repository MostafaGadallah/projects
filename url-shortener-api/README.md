# URL Shortener API

Turns a long URL into a short code and redirects `/<code>` to the original.
Express 5 + TypeScript + Prisma, SQLite by default.

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## Running it

```bash
npm install
npm run db:setup     # prisma generate + prisma db push, creates prisma/dev.db
npm run dev          # http://localhost:5114
```

No database server, Docker or hosted service: the schema ships with SQLite and
`DATABASE_URL` defaults to `file:./dev.db`. `.env` is optional; copy
`.env.example` to change the port, the CORS origin or the database.

```bash
npm test             # vitest + supertest, 22 tests
npm run build        # tsc to dist/
```

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Service and database status |
| POST | `/api/links` | Body `{ "targetUrl": "https://..." }`, optionally with `expiresAt`, answers 201 with the code |
| GET | `/api/links` | The 20 newest links plus the total |
| GET | `/api/links/:code` | One link with its click count and last visit |
| GET | `/:code` | 302 redirect to the target and one more click |
| HEAD | `/:code` | The same redirect, without counting a click |

Codes are seven characters from an alphabet without `0/O/1/l/I`, so they can be
read aloud. A collision is retried before the request fails. Only absolute
`http` and `https` URLs are accepted; anything else, including
`javascript:` and relative paths, answers 400 with `INVALID_URL`. A URL that
carries a username or password is refused too: the short link is public, so those
would be handed to anyone who followed it.

A link can carry an `expiresAt`: after that moment the redirect answers `410
LINK_EXPIRED` and no click is counted, because nobody reached the target. An
expiry in the past is refused when the link is created.

Only a real visit counts as a click. A `HEAD` request answers the same redirect
but is not counted, because link previews, uptime checks and crawlers send it.

## Tests

`npm test` runs the suite against `prisma/test.db`, which a vitest global setup
recreates from `.env.test` before every run. The development database is never
opened. Coverage: health, link creation and its code shape, the three rejection
cases, unique codes, redirect plus click counting, a HEAD not counting as a
click, URLs with credentials refused, unknown codes on both the redirect and the
API, listing order and the shared 404 shape.

## What is not built yet

- No accounts: the `User` model is in the schema but nothing serves it. Links
  are anonymous and there is no way to list only your own.
- No custom aliases or rate limiting on creation.
- No pagination on `GET /api/links`; it returns the newest 20.

## Switching to PostgreSQL later

Change `provider` in `prisma/schema.prisma` to `postgresql` and point
`DATABASE_URL` at your database. Nothing in the code depends on SQLite: the
schema uses no enums and no `Json` columns, and there is no
case-insensitive search.
