# Social Media Platform

A small social network with a REST API and a React client: accounts, posts, a
follow graph, likes, comments, notifications and a realtime notification
channel.

| | |
|---|---|
| `server/` | Express 5 + TypeScript + Prisma + PostgreSQL + Socket.IO |
| `client/` | React 19 + Vite + TypeScript + Tailwind CSS 4 + React Router |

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

### Server

```bash
cd server
npm install
cp .env.example .env          # point DATABASE_URL at a PostgreSQL database
npx prisma generate
npx prisma db push            # or: npx prisma migrate dev
npm run dev                   # http://localhost:5000
```

`.env` needs `DATABASE_URL`, `JWT_SECRET` (at least 32 characters), `PORT` and
`CLIENT_URL` for the CORS origin in production.

### Client

```bash
cd client
npm install
npm run dev                   # http://localhost:5173
```

The client talks to `http://localhost:5000` and keeps the JWT in local storage;
protected routes redirect to `/login` when it is missing.

## Tests

```bash
cd server
npm test        # vitest run, 29 tests in 7 files
```

Coverage: auth (8 tests), posts and feed (6), comments (4), follow graph (4),
likes (3), notifications (3), health (1).

Two things to know before running them:

- The suite needs a live PostgreSQL database; it is an integration suite, not a
  unit suite with mocks.
- `tests/setup.ts` calls `deleteMany()` on every table before and after the run,
  so point `DATABASE_URL` at a dedicated test database. Running it against your
  development database empties it.

The server has not been converted to a test database of its own yet; that is
the next piece of work here.

## What is not built yet

- Direct messages: the schema has the tables, the API does not.
- Image upload: posts store an `imageUrl` string, there is no upload endpoint.
- Refresh tokens: a JWT is issued once and stays valid until it expires.
