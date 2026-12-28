# Social Media Platform

A small social network with a REST API and a React client: accounts, posts, a
follow graph, likes, comments, notifications and a realtime notification
channel.

| | |
|---|---|
| `server/` | Express 5 + TypeScript + Prisma + SQLite + Socket.IO |
| `client/` | React 19 + Vite + TypeScript + Tailwind CSS 4 + React Router |

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## How the server is organised

Requests go through four layers, so no controller touches Prisma directly:

```
routes/        path, middleware, zod validation
controllers/   HTTP in, JSON out
services/      business rules (permissions, counters, notifications)
repositories/  Prisma queries, including the joins behind the feed
```

Cross-cutting pieces live in `middleware/` (JWT auth, zod validation, central
error handler), `validators/` (request schemas) and `sockets/` (Socket.IO
setup). Prisma models: `User`, `Post`, `Comment`, `Like`, `Follow`,
`Notification`. The schema also declares `Conversation`,
`ConversationMember` and `Message` for direct messages; those tables exist but
no route serves them yet.

## API

All routes are mounted under `/api`.

| Method | Path | Auth | What it does |
| --- | --- | --- | --- |
| GET | `/health` | no | API and database status |
| POST | `/auth/register` | no | Create an account, returns a JWT |
| POST | `/auth/login` | no | Log in, returns a JWT |
| POST | `/auth/logout` | no | Stateless logout acknowledgement |
| GET | `/auth/me` | yes | The signed-in user |
| GET | `/users/search` | yes | Case-insensitive search by username or name |
| PATCH | `/users/me` | yes | Edit display name, bio, avatar URL |
| GET | `/users/:username` | no | Public profile with follower, following and post counts |
| POST | `/users/:userId/follow` | yes | Follow (409 on a duplicate, 400 on yourself) |
| DELETE | `/users/:userId/follow` | yes | Unfollow |
| GET | `/users/:userId/followers` | no | Paginated followers |
| GET | `/users/:userId/following` | no | Paginated following |
| GET | `/posts/feed` | yes | Posts from the people you follow plus your own, newest first |
| POST | `/posts` | yes | Create a post (`content`, optional `imageUrl`) |
| GET | `/posts/:id` | no | One post with its author and counts |
| PATCH | `/posts/:id` | yes | Edit your post |
| DELETE | `/posts/:id` | yes | Delete your post |
| POST | `/posts/:postId/like` | yes | Like, idempotent |
| DELETE | `/posts/:postId/like` | yes | Unlike |
| POST | `/posts/:postId/comments` | yes | Comment on a post |
| GET | `/posts/:postId/comments` | no | Paginated comments |
| PATCH | `/comments/:id` | yes | Edit your comment |
| DELETE | `/comments/:id` | yes | Delete your comment |
| GET | `/notifications` | yes | Paginated notifications |
| PATCH | `/notifications/:id/read` | yes | Mark one as read |
| PATCH | `/notifications/read-all` | yes | Mark all as read |

Pagination is `?page=&limit=`; list responses carry `page`, `limit`, `total` and
`totalPages`. Likes and follows sit behind composite unique keys in the schema,
so a double tap or a duplicate follow cannot create a second row.

## Realtime

Socket.IO is attached to the same HTTP server. The handshake expects a JWT;
on connect the socket joins the room `user:<id>` and the server broadcasts
`userOnline` / `userOffline`. Notifications produced by likes, comments and
follows are pushed to that room as a `notification` event, so the client
updates its bell without polling.

## Running it locally

From the project root, the two commands that do all of it: `npm run setup` then
`npm run dev:all` (API and client together, each on its own port).

### Server

```bash
cd server
npm install
npx prisma db push     # optional: npm run dev does this
npm run dev                   # http://localhost:5113
```

No database server, Docker or hosted service is required: the schema ships with
SQLite. `.env` is optional; copy `.env.example` to set `JWT_SECRET`, the port or
the CORS origin (`CLIENT_URL`).

### Client

```bash
cd client
npm install
npm run dev                   # http://localhost:3113
```

The client talks to `http://localhost:5113` and keeps the JWT in local storage;
protected routes redirect to `/login` when it is missing.

## Tests

```bash
cd server
npm test        # vitest run, 51 tests in 10 files
```

Coverage: auth (8 tests), posts and feed (6), comments (4), follow graph (5),
likes (4), notifications (3), user search (6), pagination (10), realtime
notification delivery (4), health (1).

A follow or a like that arrives twice at once (a double tap) is written once and
notifies the author once: the rows are created, not upserted, so the second
request is answered as already done instead of writing a second notification.

The suite is an integration suite over the real database. It gets its own: a
vitest global setup pushes the schema into `prisma/test.db` and every run starts
from an empty file, configured in `.env.test`. `tests/setup.ts` also refuses to
start unless `DATABASE_URL` points at `test.db`, because it empties every table
before and after the run. Your development database is never opened.

## Switching to PostgreSQL later

Two small pieces carry the provider:

- `src/domain/notification.ts`: the notification type is a plain string column,
  and the allowed values live in that one module (`NOTIFICATION_TYPES`,
  `NOTIFICATION_TYPE`, `notificationTypeSchema`). To go back to the native type,
  replace it with a Prisma enum and set the column back to it.
- `src/utils/search.ts`: SQLite has no `mode: 'insensitive'` filter, so the
  case-insensitive user search is built in that one function. Add
  `mode: 'insensitive'` there for PostgreSQL.

Then change `provider` in `prisma/schema.prisma` to `postgresql` and point
`DATABASE_URL` at your database. Nothing else in the codebase knows how either
is stored.

## What is not built yet

- Direct messages: the schema has the tables, the API does not.
- Image upload: posts store an `imageUrl` string, there is no upload endpoint.
- Refresh tokens: a JWT is issued once and stays valid until it expires.
