# Real-Time Chat Application

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## Description

A modern, production-oriented real-time messaging application built with Node.js, Express, Socket.IO, SQLite, Prisma, and React Native (Expo). Features layered server architecture, JWT socket handshake authentication, multi-device presence tracking, debounced typing indicators, read receipts, and real-time message broadcasting with database persistence.

## Architecture & Realtime Design

### Backend Layered Architecture

```
Express REST API & Socket.IO Engine
            ↓
   JWT Socket Auth Middleware
            ↓
   Conversation Room Auth
            ↓
  Services & Repositories
            ↓
    SQLite (Prisma)
```

- **Shared HTTP Server**: Socket.IO is attached directly to the Express HTTP server instance in `server.ts`. REST API endpoints and Socket.IO events coexist on port `5000`.
- **JWT Socket Authentication**: Connections authenticate during handshake via `handshake.auth.token` or `headers.authorization`. Sockets are attached with typed user data (`AuthenticatedSocket.user`), and sender identity is strictly derived from authenticated socket state.
- **Multi-Device Presence**: `PresenceTracker` tracks active socket IDs per user (`Map<userId, Set<socketId>>`). `userOnline` is broadcast on first socket connection, and `userOffline` is broadcast only after the user's last socket disconnects.
- **Room Authorization**: Conversation rooms use predictable names (`conversation:<conversationId>`). Room joining (`joinConversation`) requires verified membership via `conversationService.verifyMembership()`.
- **Message Delivery & Persistence**: `sendMessage` socket events are validated via Zod, persisted to SQLite via `messageService.createMessage()`, and broadcast instantly to the room as `receiveMessage`.
- **Typing Indicators**: Lightweight, non-persisted `typing` and `stopTyping` events broadcast to room members with client-side debouncing and auto-clear timeouts.
- **Read Receipts**: `messageRead` socket event updates `readAt` timestamp in SQLite and broadcasts read receipts to room members.

---

## Socket.IO Real-Time Event Reference

| Event Name | Direction | Payload Structure | Description & Authorization |
|---|---|---|---|
| `joinConversation` | Client → Server | `{ conversationId: string }` | Joins room `conversation:<id>`. Verified against conversation membership. |
| `leaveConversation` | Client → Server | `{ conversationId: string }` | Leaves room `conversation:<id>`. |
| `sendMessage` | Client → Server | `{ conversationId: string, content: string }` | Sender derived from JWT. Persists message in DB, emits `receiveMessage` to room. |
| `receiveMessage` | Server → Client | `Message` object | Emitted to room members when a message is persisted in database. |
| `typing` | Client → Server | `{ conversationId: string }` | Broadcasts `typing` status to room (excluding sender). |
| `stopTyping` | Client → Server | `{ conversationId: string }` | Broadcasts `stopTyping` status to room. |
| `messageRead` | Client → Server | `{ conversationId: string, messageId: string }` | Updates `readAt` timestamp in DB, emits `messageRead` to room. |
| `userOnline` | Server → Client | `{ userId: string }` | Broadcast when a user connects their first active socket. |
| `userOffline` | Server → Client | `{ userId: string }` | Broadcast when a user disconnects their last active socket. |

---

## Tech Stack

### Backend
- **Runtime**: Node.js & TypeScript
- **Framework**: Express.js & Socket.IO (`v4.8`)
- **Database**: SQLite & Prisma ORM (`v6.4`); PostgreSQL is a two-line switch (below)
- **Authentication**: JWT (`jsonwebtoken`) & `bcrypt`
- **Validation**: Zod
- **Security**: Helmet, CORS

### Mobile
- **Framework**: React Native & Expo (SDK 57)
- **Real-Time Client**: `socket.io-client` (`v4.8`)
- **Language**: TypeScript
- **Navigation**: React Navigation v7 (Native Stack)
- **State & HTTP**: React Context API & Axios
- **Form Management**: React Hook Form & Zod
- **Storage**: `@react-native-async-storage/async-storage`

---

## Directory Structure

```
realtime-chat/
│
├── server/
│   ├── prisma/
│   │   └── schema.prisma         # Prisma schema with User, Conversation, Member, Message (readAt)
│   ├── src/
│   │   ├── config/               # Env & Prisma client configuration
│   │   ├── controllers/          # Express route controllers
│   │   ├── middleware/           # Auth, Validation & Error handlers
│   │   ├── realtime/             # Dedicated Socket.IO Realtime Layer
│   │   │   ├── presence.ts       # Multi-socket presence tracking
│   │   │   ├── socket.ts         # Socket.IO initialization & connection lifecycle
│   │   │   ├── socketAuth.ts     # JWT socket authentication middleware
│   │   │   ├── socketEvents.ts   # Real-time event handlers & Zod validation
│   │   │   ├── socketRooms.ts    # Room joining & membership authorization
│   │   │   └── types.ts          # Socket TypeScript interfaces & event types
│   │   ├── repositories/         # Prisma database access layer
│   │   ├── routes/               # API route definitions
│   │   ├── services/             # Business logic layer
│   │   ├── types/                # Express & API TypeScript interfaces
│   │   ├── utils/                # Custom AppErrors & response helpers
│   │   ├── validators/           # Zod validation schemas
│   │   ├── app.ts                # Express application setup
│   │   ├── server.ts             # Server entry point with Socket.IO attachment
│   │   ├── verify-backend.ts     # Phase 1 REST verification suite
│   │   └── verify-socket.ts      # Phase 2 Realtime verification suite
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── mobile/
│   ├── src/
│   │   ├── components/ui/        # Reusable UI component library
│   │   ├── constants/            # API base URL & platform settings
│   │   ├── context/              # AuthContext session & socket lifecycle provider
│   │   ├── navigation/           # Root, Auth, and App stack navigators
│   │   ├── screens/              # Auth, Conversations, Chat & Profile screens
│   │   ├── services/             # Axios API client, REST & Socket.IO service wrappers
│   │   ├── storage/              # AsyncStorage token storage abstraction
│   │   └── types/                # Client TypeScript interfaces
│   ├── App.tsx                   # Main entry point
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

---

## Environment Variables (`server/.env`)

```env
PORT=5112
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET="super-secret-jwt-key-change-this-in-production-12345"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="*"
```

The database is a local SQLite file (`server/prisma/dev.db`), created by
`npm run prisma:push`, so no database server is needed. To move to PostgreSQL,
set `provider = "postgresql"` in `server/prisma/schema.prisma` and point
`DATABASE_URL` at your database: the schema uses no enum, JSON column or
`mode: 'insensitive'` search, so nothing else changes.

---

## Installation & Running Guide

From the project root, the same thing in two commands: `npm run setup` then
`npm run dev:all` (the API and the Expo dev server together).

### 1. Backend Setup

```bash
cd server
npm install
npm run prisma:generate
npm run prisma:push
npm run dev
```

Server and Socket.IO will listen on `http://localhost:5112`.

### 2. Mobile Client Setup

```bash
cd mobile
npm install
npm run start
```

When testing on a physical mobile device, update `mobile/src/constants/api.ts` with your computer's local LAN IP (e.g. `http://192.168.1.50:5112/api`).

---

## Testing

```bash
cd server
npm test        # vitest + supertest + socket.io-client, 37 tests
```

The suite runs against `prisma/test.db`, recreated by a vitest global setup from
`.env.test`, so the development database is never opened. Coverage: the health
route, registration and login including the duplicate email and the wrong
password, `/auth/me` with and without a token, creating a conversation with
another user, a second request reusing it instead of duplicating it, the
conversation appearing in both members' lists, sending and listing messages, an
empty message rejected with 400, a third user kept out of the conversation on
both read and write, and the shared 404 shape. `tests/conversation-race.test.ts`
opens the same chat five times at once, from both sides: one thread is created,
not five, because a pair runs its open-one-at-a-time queue instead of
check-then-create.

Two files drive the realtime side with connected clients rather than mocks: a
message posted over HTTP still reaches the room, `tests/api.test.ts` pages through
messages that share one timestamp and gets each of them exactly once, and
`tests/socket-access.test.ts`
proves the handshake refuses a socket with no token or a forged one, that a user
outside the conversation can neither join its room, post into it nor read its
history, that a message one member sends arrives at the other and is stored with
the sender taken from the token, and that an empty message never reaches the
database. A client that emits the instant it connects is answered too: the
socket handlers are registered before the connection handler awaits anything.

`npm run build` compiles cleanly and `npx tsc --noEmit` in `mobile/` checks the
client. `npx tsx server/src/verify-socket.ts` still exists as a manual check of
the presence tracker, room naming and handshake auth; it prints results rather
than asserting, so it is not part of `npm test`.
