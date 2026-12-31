# Project 10 — Learning Management System (LMS)

A full-stack, production-oriented **Learning Management System (LMS)** built with Node.js, Express, TypeScript, SQLite, Prisma ORM, React, and Vite. The system supports multi-role authorization (`STUDENT`, `INSTRUCTOR`, `ADMIN`) and complete educational workflows including course management, lesson progression, assignment submissions, instructor grading, and server-side evaluated quizzes.

---

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## Architecture Overview

The system follows a clean, modular architecture separating concerns across client and server:

```text
learning-management-system/
├── client/                     # Frontend Application (React + Vite + TS)
│   ├── src/
│   │   ├── api/                # Modular Axios API service callers
│   │   ├── components/         # Reusable UI primitives (Navbar, Sidebar, Modals, Badges)
│   │   ├── context/            # AuthContext & JWT session persistence
│   │   ├── layouts/            # AppLayout shell
│   │   ├── pages/              # Role-scoped view pages (Student, Instructor, Admin)
│   │   ├── routes/             # ProtectedRoute & RoleRoute guards
│   │   ├── types/              # TypeScript DTO definitions
│   │   └── index.css           # Glassmorphism design system & CSS variables
└── server/                     # Backend API Server (Express + TypeScript)
    ├── prisma/                 # Prisma schema (SQLite) & seed script
    └── src/
        ├── config/             # Environment & Prisma client singletons
        ├── controllers/        # Request extraction & response dispatch
        ├── middlewares/        # JWT Auth, RBAC Role guards, Zod validation, Centralized Error Handling
        ├── repositories/       # Prisma data access layer
        ├── routes/             # RESTful API endpoints
        ├── services/           # Core domain & business rules
        ├── utils/              # AppError hierarchy, Bcrypt hashing, JWT helpers
        └── validators/         # Zod request validation schemas
```

---

## Role-Based Capabilities

### 🎓 Student Experience
- **Catalog & Discovery**: Search courses, filter by category, view course curriculum previews.
- **Enrollment**: One-click enrollment with duplicate prevention.
- **Interactive Course Player**: Ordered lesson navigation, rich text content reader, and instant progress calculation.
- **Assignments**: View instructions, submit text/code solutions, and view instructor grades and feedback.
- **Interactive Quizzes**: Multiple-choice quiz player with server-side answer evaluation and score breakdown.

### 👩‍🏫 Instructor Console
- **Course Authoring**: Create, edit, and publish/unpublish courses with category tags.
- **Lesson Management**: Add, edit, delete, and reorder course lessons.
- **Assignment & Submission Management**: Create assignments with max points and due dates, view student submissions, enter scores and feedback.
- **Quiz Authoring**: Create quizzes, add multiple-choice questions, set point values, and configure secret correct answer keys.
- **Ownership Enforcement**: Instructors can manage only courses they own.

### 🛡️ Admin Dashboard
- **Platform Analytics**: Real-time counters for total users, students, instructors, courses, published courses, categories, and enrollments.
- **User Management**: Inspect user accounts, search/filter by role, and update role permissions (`STUDENT`, `INSTRUCTOR`, `ADMIN`).
- **Category Management**: Full CRUD operations for course categories with automatic slug generation.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, React Router DOM, Axios, React Hook Form, Zod, Lucide React.
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, SQLite, bcryptjs, jsonwebtoken, Zod, Helmet, CORS.

---

## Quick Start & Local Setup

From the project root, the two commands that do all of it: `npm run setup` then
`npm run dev:all` (API and client together, each on its own port).

### 1. Backend Setup

```bash
cd server
npm install
```

No database server and no Docker: the schema ships with SQLite, and `.env` is
optional (`DATABASE_URL` defaults to `file:./dev.db`). Copy `.env.example` to
`.env` only if you want a different port or JWT secret.

Create the database and seed it:

```bash
npm run db:setup     # prisma generate + prisma db push, creates prisma/dev.db
npm run db:seed      # demo accounts, courses, lessons, a quiz and an assignment
```

Start Development Server:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd client
npm install
npm run dev
```

The frontend application runs on `http://localhost:3111` and proxies API requests to `http://localhost:5111`.

---

## Demo Accounts (Populated via `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@lms.com` | `password123` |
| **Instructor** | `instructor@lms.com` | `password123` |
| **Student** | `student@lms.com` | `password123` |
| **Student 2** | `student2@lms.com` | `password123` |

---

## Tests

```bash
cd server
npm test        # vitest + supertest, 53 tests
```

The suite runs against `prisma/test.db`, recreated by a vitest global setup from
`.env.test`, so the development database is never opened. It walks the product:
health, registration for the three roles, login with the wrong password,
`/auth/me`, a student refused at category creation, an instructor creating a
category and a course, publishing it (and a publish request without the flag
refused with 422), the case-insensitive course search, a rejected malformed
category id, enrollment plus `/enrollments/me`, a quiz created with two
questions whose options come back as arrays (they are a JSON document in a text
column), a graded attempt with the answers stored as an object and the passing
rule applied, the student blocked from creating quizzes, and the admin routes
refused to a student. `tests/hardening.test.ts` covers the edges: a non-numeric
or negative page on the public course listing answers 422 instead of reaching
the database as a NaN offset, an unknown role filter on the admin user listing
answers 422 instead of an empty list, and a real page still comes back with its
pagination metadata. Two enrollments that arrive together answer `201` and the
same `409 ALREADY_ENROLLED` a second sequential click gets, with one row in the
table, instead of the loser falling through to a generic constraint error. The
only admin account cannot be demoted (`409 LAST_ADMIN`): with nobody left in the
role, no admin route is reachable and there is no way back in through the API. A
course with students enrolled cannot be deleted (`409 COURSE_HAS_ENROLLMENTS`),
an assignment with submissions or a quiz with attempts cannot either
(`ASSIGNMENT_HAS_SUBMISSIONS`, `QUIZ_HAS_ATTEMPTS`): each delete cascades into
the students' work and their grades. `tests/workflows.test.ts` walks the student's path and the
rules behind it: a second enrollment refused with 409, enrollment in an
unpublished course refused with 403, lessons numbered in the order they were
added, progress at 0, 50, 100 and back down after a lesson is unmarked, a
progress request without the boolean refused with 422 instead of quietly
completing the lesson, the answer key absent from a student's quiz view and
present for the instructor, an attempt scored right, wrong and unanswered, a
submission graded above its maximum refused with 422 (`INVALID_SCORE`) and by a
stranger with 403, and the score and feedback readable by the student who
submitted.

## Verification & Build Commands

- **Backend Typecheck**: `npm run typecheck` inside `server/`
- **Backend Build**: `npm run build` inside `server/`
- **Frontend Typecheck**: `npm run typecheck` inside `client/`
- **Frontend Production Build**: `npm run build` inside `client/`

## Switching to PostgreSQL later

Three places carry the difference, and each is the only place that knows it:

1. `server/prisma/schema.prisma`: change `provider = "sqlite"` to `"postgresql"`.
2. `server/src/domain/enums.ts`: `Role` and `SubmissionStatus` are plain string
   columns here (PostgreSQL enums there), validated in that one module.
3. `server/src/domain/json.ts`: `Question.options` and
   `QuizAttempt.submittedAnswers` are JSON documents in text columns, encoded
   and decoded only by `toJsonColumn` / `fromJsonColumn`.

`server/src/utils/search.ts` holds the case-insensitive course and user search
(SQLite has no `mode: 'insensitive'`); add it back there for PostgreSQL. Then
point `DATABASE_URL` at your database and run `npm run db:setup`.
