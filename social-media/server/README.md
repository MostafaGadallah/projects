# Production Social Media Backend API

A high-performance, modular, and realistic social media backend built with Node.js, Express.js, TypeScript, SQLite, Prisma ORM, JWT authentication, and Socket.IO real-time capabilities.

---

## 1. Project Description

This project provides a robust, production-grade social media RESTful API & Real-time Server layer. It is built as part of an advanced software engineering portfolio, showcasing clean architectural patterns, robust data integrity, strict input validation, security controls, and comprehensive test coverage.

---

## 2. Problem Statement

Tutorial-level social media CRUD apps often put all logic in giant controllers, lack database indexing, ignore N+1 query overhead, omit security headers, hardcode secrets, and lack proper error handling.

This project solves those issues by enforcing:
- **Layered Architecture**: Controller (HTTP interface) -> Service (Business logic) -> Repository (Data access layer).
- **Relational Integrity**: Foreign keys, composite constraints (preventing duplicate likes/follows), and strategic indexing.
- **Security First**: Helmet protection, CORS policy, bcrypt password hashing, JWT stateless authentication, and Zod schema validation.
- **Optimized Feed**: Clean pagination and efficient relation loading avoiding N+1 database bottlenecks.

---

## 3. Features

- **Authentication & Authorization**: User registration, login with JWT issuance, stateless logout strategy, and authenticated `/me` endpoint.
- **User Profiles & Search**: Public profile endpoints with aggregated counters (`followersCount`, `followingCount`, `postsCount`), profile editing, and case-insensitive user search.
- **Posts & Feed**: Post creation with image support, editing/deleting owned posts, and paginated social feed combining followed users' posts + user's own posts (ordered newest first).
- **Likes System**: Idempotent post liking/unliking with atomic like counts and automated notification creation.
- **Comments System**: Comment creation, paginated post comments listing, and owner-only comment editing/deletion.
- **Follow System**: Following/unfollowing users, duplicate follow prevention, self-follow restriction, and paginated followers/following lists.
- **Notifications System**: Multi-actor event notifications (`FOLLOW`, `LIKE`, `COMMENT`) with read tracking and read-all capabilities.
- **Real-Time Foundation**: Socket.IO server with JWT handshake authentication, room-based message routing (`user:<userId>`), and presence events (`userOnline`, `userOffline`).
- **Health Monitoring**: Dedicated `/api/health` endpoint reporting real-time database connectivity and API status.

---

## 4. Tech Stack

- **Runtime**: Node.js v20+ / v24
- **Framework**: Express.js (v5)
- **Language**: TypeScript (v5)
- **Database**: PostgreSQL
- **ORM**: Prisma ORM (v6)
- **Authentication**: JWT (`jsonwebtoken`) + `bcrypt`
- **Validation**: Zod (v3)
- **Real-Time**: Socket.IO (v4)
- **Security & Utilities**: Helmet, CORS, Morgan, dotenv
- **Testing**: Vitest + Supertest

---

## 5. Architecture

The application adopts a **Modular Layered Architecture**:

```
Client Request
      │
      ▼
┌───────────────────────────────────────┐
│     Express Application / Helmet      │
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│  Validation Middleware (Zod Schemas)  │
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│  Auth Middleware (JWT Token Verification) │
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│              Controllers              │  (HTTP Request/Response translation)
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│               Services                │  (Business Logic & Notifications)
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│             Repositories              │  (Database operations via Prisma)
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│         PostgreSQL Database           │
└───────────────────────────────────────┘
```

---

## 6. Folder Structure

```
server/
├── src/
│   ├── config/              # Environment config, DB connection, logger
│   ├── controllers/         # HTTP controllers
│   ├── middleware/          # Auth, Validation, Error Handling middleware
│   ├── repositories/        # Prisma Database Access Layer
│   ├── routes/              # API Route definitions
│   ├── services/            # Core business logic handlers
│   ├── sockets/             # Socket.IO connection manager & events
│   ├── types/               # TypeScript interfaces & declarations
│   ├── utils/               # Error classes, response formatters, JWT/bcrypt helpers
│   ├── validators/          # Zod validation schemas
│   ├── app.ts               # Express application initialization
│   └── server.ts            # HTTP & Socket.IO server entrypoint
├── prisma/
│   └── schema.prisma        # Database entities and relations
├── tests/                   # Integration test suites
├── .env.example             # Example environment variables
├── package.json             # Dependencies & scripts
├── tsconfig.json            # TypeScript compiler configuration
└── README.md                # Project documentation
```

---

## 7. Database Design

### Entities

1. **User**: `id`, `email` (unique), `username` (unique), `passwordHash`, `displayName`, `avatarUrl`, `bio`, `createdAt`, `updatedAt`
2. **Post**: `id`, `authorId`, `content`, `imageUrl`, `createdAt`, `updatedAt`
3. **Comment**: `id`, `postId`, `authorId`, `content`, `createdAt`, `updatedAt`
4. **Like**: `id`, `postId`, `userId`, `createdAt` (`@@unique([postId, userId])`)
5. **Follow**: `id`, `followerId`, `followingId`, `createdAt` (`@@unique([followerId, followingId])`)
6. **Notification**: `id`, `recipientId`, `actorId`, `type` (`FOLLOW`, `LIKE`, `COMMENT`), `postId`, `commentId`, `readAt`, `createdAt`
7. **Conversation**: `id`, `createdAt`, `updatedAt`
8. **ConversationMember**: `conversationId`, `userId`, `createdAt` (`@@id([conversationId, userId])`)
9. **Message**: `id`, `conversationId`, `senderId`, `content`, `createdAt`, `updatedAt`, `readAt`

### Database Indexes

- `User`: `username`, `email`
- `Post`: `authorId`, `createdAt`
- `Comment`: `postId`, `authorId`
- `Like`: `postId`, `userId`
- `Follow`: `followerId`, `followingId`
- `Notification`: `recipientId`, `createdAt`
- `Message`: `conversationId`, `createdAt`

---

## 8. Authentication Strategy

- **Registration**: Passwords hashed with `bcrypt` (salt rounds = 10). `passwordHash` is stripped from all API outputs.
- **Login**: Issues a signed JWT token containing `{ id, email, username }` valid for 7 days.
- **Stateless Authorization**: Protected endpoints require an `Authorization: Bearer <token>` header verified by `auth.middleware.ts`.
- **Client-Side Logout**: Token destruction is executed client-side. The `/api/auth/logout` endpoint returns a standard 200 OK confirmation.

---

## 9. API Endpoints

### Health Check
- `GET /api/health`: Health status & PostgreSQL database connection state.

### Auth API
- `POST /api/auth/register`: Register new account.
- `POST /api/auth/login`: Authenticate and receive JWT.
- `POST /api/auth/logout`: Logout acknowledgment.
- `GET /api/auth/me`: Get current authenticated user profile.

### User & Search API
- `GET /api/users/:username`: Fetch public profile and counters.
- `PATCH /api/users/me`: Update profile details (`displayName`, `bio`, `avatarUrl`).
- `GET /api/users/search?q=query&page=1&limit=10`: Search users.

### Posts & Feed API
- `POST /api/posts`: Create a post.
- `GET /api/posts/:id`: Get post details with counts and liked status.
- `PATCH /api/posts/:id`: Update owned post.
- `DELETE /api/posts/:id`: Delete owned post.
- `GET /api/posts/feed?page=1&limit=10`: Retrieve main social feed.

### Likes API
- `POST /api/posts/:postId/like`: Like a post.
- `DELETE /api/posts/:postId/like`: Unlike a post.

### Comments API
- `POST /api/posts/:postId/comments`: Add a comment to a post.
- `GET /api/posts/:postId/comments?page=1&limit=10`: Fetch paginated comments.
- `PATCH /api/comments/:id`: Edit owned comment.
- `DELETE /api/comments/:id`: Delete owned comment.

### Follow System API
- `POST /api/users/:userId/follow`: Follow a user.
- `DELETE /api/users/:userId/follow`: Unfollow a user.
- `GET /api/users/:userId/followers?page=1&limit=10`: Get followers list.
- `GET /api/users/:userId/following?page=1&limit=10`: Get following list.

### Notifications API
- `GET /api/notifications?page=1&limit=10`: List notifications.
- `PATCH /api/notifications/:id/read`: Mark single notification read.
- `PATCH /api/notifications/read-all`: Mark all notifications read.

---

## 10. Environment Variables

Define the following in your `.env` file:

```env
PORT=5113
NODE_ENV=development
DATABASE_URL="file:./dev.db" # SQLite by default; a postgresql:// URL works after the provider switch in the root README
JWT_SECRET="super-secret-jwt-key-change-this-in-production-min-32-chars"
CLIENT_URL="http://localhost:3113"
```

---

## 11. Local Setup Instructions

1. Clone repository and navigate to server directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   ```bash
   cp .env.example .env   # optional: the defaults already run
   ```

---

## 12. Database Setup

1. Start PostgreSQL on `localhost:5432`.
2. Generate Prisma Client:
   ```bash
   npm run prisma:generate
   ```
3. Run Database Migrations:
   ```bash
   npm run prisma:migrate
   ```

---

## 13. Running Development Server

To start the dev server with hot reloading (`tsx watch`):

```bash
npm run dev
```

The API will be available at `http://localhost:5113/api`.

---

## 14. Running Tests

To run the automated integration test suite:

```bash
npm run test
```

---

## 15. Production Build

To compile TypeScript code to output JavaScript in `dist/`:

```bash
npm run build
npm start
```

---

## 16. Security Considerations

- **No Hardcoded Credentials**: Environment variables managed via Zod validation.
- **HTTP Headers**: Enforced via Helmet.
- **CORS Protection**: Restricted to `CLIENT_URL` in production mode.
- **SQL Injection Safeguards**: Handled by Prisma ORM parameterized queries.
- **XSS & Input Sanitization**: Handled by Zod input schemas.

---

## 17. Future Improvements

- Direct Messaging & Group Chat endpoints (schema already prepared).
- Media file upload integration (Amazon S3 or Cloudinary).
- Redis caching layer for post feeds and user session handling.
- Rate limiting middleware per IP on sensitive auth endpoints.
