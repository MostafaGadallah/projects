# Project 10 — Learning Management System (LMS)

A full-stack, production-oriented **Learning Management System (LMS)** built with Node.js, Express, TypeScript, PostgreSQL, Prisma ORM, React, and Vite. The system supports multi-role authorization (`STUDENT`, `INSTRUCTOR`, `ADMIN`) and complete educational workflows including course management, lesson progression, assignment submissions, instructor grading, and server-side evaluated quizzes.

---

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
    ├── prisma/                 # PostgreSQL Prisma Schema & Seed script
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
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, bcryptjs, jsonwebtoken, Zod, Helmet, CORS.

---

## Quick Start & Local Setup

### 1. Backend Setup

```bash
cd server
npm install
```

Configure environment variables by creating `.env`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lms_db?schema=public"
JWT_SECRET="super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="7d"
```

Generate Prisma Client & Seed Database:

```bash
# Generate Prisma Client
npm run prisma:generate

# Populate local PostgreSQL database with demo accounts & courses
npm run db:seed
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

The frontend application runs on `http://localhost:5173` and proxies API requests to `http://localhost:5000`.

---

## Demo Accounts (Populated via `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@lms.com` | `password123` |
| **Instructor** | `instructor@lms.com` | `password123` |
| **Student** | `student@lms.com` | `password123` |
| **Student 2** | `student2@lms.com` | `password123` |

---

## Verification & Build Commands

- **Backend Typecheck**: `npm run typecheck` inside `server/`
- **Backend Build**: `npm run build` inside `server/`
- **Frontend Typecheck**: `npm run typecheck` inside `client/`
- **Frontend Production Build**: `npm run build` inside `client/`
