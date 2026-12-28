# URL Shortener API

Turns a long URL into a short code and redirects `/<code>` to the original.
Express 5 + TypeScript + Prisma, SQLite by default.

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## Running it

From the project root, the same thing in two commands: `npm run setup` then
`npm run dev:all` (the server on its own).

```bash
npm install
npm run db:setup     # prisma generate + prisma db push, creates prisma/dev.db
npm run dev          # http://localhost:5114
```

No database server, Docker or hosted service: the schema ships with SQLite and
`DATABASE_URL` defaults to `file:./dev.db`. `.env` is optional; copy
`.env.example` to change the port, the CORS origin, the database, the token
secret or the rate limits. `NODE_ENV=production` refuses to start without a real
`JWT_SECRET`.

```bash
npm test             # vitest + supertest, 49 tests
npm run build        # tsc to dist/
```

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Service and database status |
| POST | `/api/auth/register` | Body `{ "email", "password" }` (8 characters or more), answers 201 with a token |
| POST | `/api/auth/login` | Body `{ "email", "password" }`, answers a token |
| GET | `/api/auth/me` | The signed-in account |
| POST | `/api/links` | Body `{ "targetUrl": "https://..." }`, optionally `expiresAt` and `alias`, answers 201 with the code |
| GET | `/api/links` | The public gallery, newest first, paged |
| GET | `/api/links/mine` | Your own links, paged. Needs a token |
| GET | `/api/links/:code` | One link with its click count and last visit |
| DELETE | `/api/links/:code` | Delete your own link. Needs a token |
| GET | `/:code` | 302 redirect to the target and one more click |
| HEAD | `/:code` | The same redirect (and the same 410 once expired), without counting a click |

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
It is refused with the same `410` once the link has expired, so an expiry cannot
be walked past by a crawler.

Errors share one shape: `{ "success": false, "error": { "code", "message" } }`.

## Accounts and ownership

Making a link does not require an account, and never did. Send a token and the
link belongs to that account instead:

- `GET /api/links/mine` lists your links with their click counts.
- `DELETE /api/links/:code` deletes one of yours, and answers 403 for someone
  else's or for a link made without an account.
- `GET /api/links` is the public gallery and holds the anonymous links only. A
  signed-in link is not shown to strangers.
- A broken or expired token is a 401 on `POST /api/links`, not a quiet anonymous
  link: a typo would otherwise lose the link to nobody.

Passwords are hashed with bcrypt (cost 10). The owner id never appears in a link
response, so two links cannot be tied to the same account from outside.

## Custom aliases

`POST /api/links` takes an optional `alias`, used as the code itself:
`{ "targetUrl": "https://example.com/notes", "alias": "week-3" }` serves
`/week-3`. An alias is 3 to 32 characters of letters, digits, `-` and `_`, it
cannot be a reserved route name (`api`, `auth`, `links`, `health`, and a few
others), and a taken one answers 409 `ALIAS_TAKEN`. A bad one answers 400
`INVALID_ALIAS`.

## Paging

`GET /api/links` and `GET /api/links/mine` take `page` (default 1) and `limit`
(default 20, maximum 100) and answer:

```json
{ "items": [], "total": 0, "page": 1, "limit": 20, "pages": 1, "hasMore": false }
```

A page or limit that is not a positive whole number answers 400.

## Rate limits

Link creation and sign-up/sign-in are limited per caller: a signed-in account by
its id, everyone else by IP address. The defaults are 30 link creations and 10
auth attempts per minute, set with `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX` and
`RATE_LIMIT_WINDOW_MS`. Every answer carries `X-RateLimit-Limit` and
`X-RateLimit-Remaining`; a refused request answers 429 `RATE_LIMITED` with
`Retry-After` in seconds.

The counter lives in memory, so it is per process: several instances would each
keep their own, and a restart clears them. A real deployment with more than one
instance needs a shared store (Redis, or the database).

## Tests

`npm test` runs the suite against `prisma/test.db`, which a vitest global setup
recreates from `.env.test` before every run. The development database is never
opened. 49 tests in six files:

- `links.test.ts` — health, creation and its code shape, the rejection cases,
  unique codes, redirect plus click counting, a HEAD not counting as a click,
  URLs with credentials refused, unknown codes, listing order, the shared 404
  shape, expiry and its 410, and a HEAD on an expired link refused too.
- `accounts.test.ts` — registration, duplicate email, short password, login and
  its single answer for a wrong password or an unknown address, `/auth/me`,
  owning a link, the public gallery excluding owned links, and the delete rules.
- `aliases.test.ts` — a working alias, a taken one, length and character rules,
  reserved names, and the random code when no alias is given.
- `pagination.test.ts` — page size, ordering across pages, the validation cases,
  an empty database.
- `rate-limit.test.ts` — the limiter on its own with a tiny window (allow, then
  429 with `Retry-After`, then a fresh window) and the headers on the real routes.
- `code-collision.test.ts` — code allocation against a fake repository, including
  a lost race and a real error that must not be retried.

## What is not built yet

- No email verification, password reset or account deletion.
- No click history: a link keeps a total and a last visit, not a per-day series,
  so there is no chart and no referrer breakdown.
- Expired rows stay in the database. Nothing sweeps them yet, so the gallery can
  list a link that answers 410.
- No admin view, and no way to page through another account's links.
- The limiter is per process, as above.

## Switching to PostgreSQL later

Change `provider` in `prisma/schema.prisma` to `postgresql` and point
`DATABASE_URL` at your database. Nothing in the code depends on SQLite: the
schema uses no enums and no `Json` columns, and there is no
case-insensitive search.
