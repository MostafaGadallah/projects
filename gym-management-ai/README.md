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
| Database | PostgreSQL 17, Prisma ORM |
| Cache/Queue | Redis 7 (optional), BullMQ |
| Realtime | Socket.IO |
| Auth | JWT, Argon2 |
| AI | OpenAI / Anthropic (provider-abstracted) |
| Testing | Vitest, Supertest, React Testing Library |
| Infrastructure | Docker, Docker Compose |

## Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- npm

### Setup

```bash
# 1. Create the SQLite database (no server, no Docker)
cd server && npm run prisma:generate && npx prisma db push

# 2. Install backend dependencies
cd server
npm install

# 3. Run database migrations
npx prisma migrate dev

# 4. Seed initial data
npx prisma db seed

# 5. Start backend dev server
npm run dev

# 6. Install frontend dependencies (in another terminal)
cd client
npm install

# 7. Start frontend dev server
npm run dev
```

### Environment Variables

Copy `.env.example` to `.env` in the `server/` directory and update values as needed.

## Project Structure

```
gym-management-ai/
├── client/              # React frontend (Vite)
├── server/              # Express backend
│   ├── prisma/          # Database schema & migrations
│   ├── src/
│   │   ├── config/      # Environment & configuration
│   │   ├── infrastructure/  # Database, Redis, Logger, Storage, AI, Queue
│   │   ├── shared/      # Middleware, errors, types, utils
│   │   ├── modules/     # Domain modules (auth, members, subscriptions, etc.)
│   │   └── jobs/        # Background job processors
│   └── tests/           # Integration tests
└── docs/                # Documentation
```

## Architecture

**Modular monolith** with clear domain boundaries. Each module encapsulates its routes, controllers, services, and validation. Shared infrastructure handles cross-cutting concerns.

## License

Private — All rights reserved.
