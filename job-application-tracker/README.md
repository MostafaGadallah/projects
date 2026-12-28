# Job Application Tracker

A production-oriented full-stack application for tracking and managing the complete job-search lifecycle, built with Node.js, Express, TypeScript, Prisma ORM, SQLite, React, and Vite.

---

`.env.test` is committed on purpose. It holds test-only values, a file database and a
placeholder secret, and never a real one. On a host it becomes an ordinary secret.

## Features

- **Auth & Data Ownership**: Private user registration & login via JWT and bcryptjs. All application data, companies, interviews, and contacts are strictly isolated per user on the backend.
- **Kanban Application Pipeline**: Drag-and-drop visual pipeline managing 8 application stages: `SAVED`, `APPLIED`, `SCREENING`, `INTERVIEW`, `TECHNICAL`, `OFFER`, `REJECTED`, `WITHDRAWN`.
- **Company Management**: Company directory linking applications, locations, websites, and recruiter contacts.
- **Interview Scheduling**: Scheduler tracking interview types (`PHONE`, `VIDEO`, `ONSITE`, `TECHNICAL`, `HR`, `OTHER`), dates, durations, and meeting links.
- **Task & Reminder Manager**: Actionable task manager with priority badges (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), due dates, and completion status.
- **Contacts & Notes**: Dedicated recruiter & referral contact directory and note-taking per application.
- **Audit Activity Log**: Automated real-time event stream logging application creations, status changes, interview scheduling, and task completions.
- **Job Search Analytics**: `GET /api/analytics/summary` aggregates the dashboard in the database for the signed-in user: counts per pipeline stage, response and offer conversion rates, and the work still open (upcoming interviews, open and overdue tasks, pending reminders). The web client renders it without downloading the applications.

---

## Technology Stack

### Backend
- **Core**: Node.js & Express with TypeScript
- **Database**: PostgreSQL / SQLite with Prisma ORM
- **Authentication**: JSON Web Tokens (JWT) & `bcryptjs`
- **Validation**: Zod schema validation
- **Security**: Helmet & CORS

### Frontend
- **Framework**: React 19, TypeScript & Vite
- **Routing**: React Router v7
- **HTTP Client**: Axios with Bearer token interceptor
- **Icons & Styling**: Lucide React & Modern Vanilla CSS (Glassmorphism Dark Theme)

---

## Project Architecture

```text
job-application-tracker/
├── server/
│   ├── prisma/
│   │   └── schema.prisma         # Prisma ORM Domain Models
│   ├── src/
│   │   ├── config/               # Prisma singleton & environment config
│   │   ├── controllers/          # Express route controllers
│   │   ├── middlewares/          # Auth, error, and Zod validation middlewares
│   │   ├── routes/               # API route definitions
│   │   ├── services/             # Business logic & data ownership enforcement
│   │   ├── utils/                # JWT, hashing, pagination utilities
│   │   ├── validators/           # Zod schemas
│   │   ├── app.ts                # Express app initialization
│   │   └── server.ts             # Server entry point & graceful shutdown
│   └── package.json
└── client/
    ├── src/
    │   ├── api/                  # Axios API services
    │   ├── components/           # Common UI primitives & AppLayout shell
    │   ├── context/              # AuthContext & token management
    │   ├── pages/                # Dashboard, Kanban, Applications, Companies, etc.
    │   ├── types/                # TypeScript domain interfaces
    │   ├── App.tsx               # App routing setup
    │   └── index.css             # Glassmorphism dark design system
    └── package.json
```

---

## Getting Started

From the project root, the two commands that do all of it: `npm run setup` then
`npm run dev:all` (API and client together, each on its own port).

### Prerequisites
- Node.js (v20+)
- npm

### 1. Backend Setup
```bash
cd server
npm install
npx prisma generate
npm run prisma:push    # optional: npm run dev does this
npm run build
npm start
```
The server will start listening on `http://localhost:5110`.

### 2. Frontend Setup
```bash
cd client
npm install
npm run build
npm run dev
```
The client app will be accessible at `http://localhost:3110`.

---

## Environment Variables

### Backend (`server/.env`)
```env
PORT=5110
NODE_ENV=development
DATABASE_URL="file:./dev.db" # or postgresql://postgres:postgres@localhost:5432/job_tracker?schema=public
JWT_SECRET="dev_super_secret_jwt_key_job_tracker_2026_change_in_prod"
JWT_EXPIRES_IN="7d"
```

### Frontend (`client/.env`)
```env
VITE_API_URL=http://localhost:5110/api
```

---

## API Documentation Summary

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Authenticate user & return JWT
- `GET /api/auth/me` - Get current user profile
- `GET /api/applications` - List applications (supports `search`, `status`, `page`, `limit`, `sortBy`, `sortOrder`)
- `POST /api/applications` - Create job application
- `GET /api/applications/:id` - Application details with sub-records
- `PATCH /api/applications/:id/status` - Transition application hiring stage (the only way to change it)
- `GET /api/companies` - List user companies
- `GET /api/interviews` - List scheduled interviews
- `GET /api/tasks` - List tasks (`PATCH /api/tasks/:id/complete` to complete)
- `GET /api/activity` - Fetch audit log stream
- `GET /api/analytics/summary` - Per-user analytics: totals, applications per stage, response and offer rates, open work

---

## Testing

```bash
cd server
npm test        # vitest + supertest, 38 tests
```

The suite runs against `prisma/test.db`, which a vitest global setup recreates
from `.env.test` before every run, so the development database is never opened.
It covers the health endpoint, registration and login (including the rejected
short password and the wrong password), `/auth/me` with and without a token,
company creation and per-user isolation of the company list, application
creation with its default `SAVED` status, the status transition to `INTERVIEW`,
a rejected status outside the allowed values, another user being unable to read
the application, deletion followed by a 404, and the shared 404 shape. It also
covers `/analytics/summary`: the empty account, the stage counts and the two
rates, per-user isolation, and the open-work counts (a scheduled interview in
the future but not one in the past, open and overdue tasks, pending reminders).
A task due today is not overdue, because `dueDate` is a calendar day and the
count used to compare it with the current instant. The same file checks that a
date the server cannot read (`next tuesday`, `soon`, `tomorrow morning`,
`last week`) is refused with a 400 on a task, a reminder, an interview and an
application instead of becoming an Invalid Date that Prisma answered with a 500.
A third file checks the tenant boundary on every resource: a second account
reading, updating, completing, dismissing or deleting the first account's
interviews, tasks, reminders, notes and contacts gets a 404, list filters by
another account's ids return nothing, and a record cannot be created against
another account's application. A fourth file covers the list query strings: each
list declares the filter values, sort fields and page bounds it understands, so
a misspelled status is a 400 instead of an unfiltered list, an unknown sort
field is a 400 instead of a quiet fallback, and a field the endpoint does not
own is refused.

## Production Deployment Considerations

1. **Environment Variables**: Update `JWT_SECRET` to a strong random key and point `DATABASE_URL` to a production PostgreSQL database instance.
2. **HTTPS & Security**: Enable HTTPS reverse proxy (e.g. Nginx or Cloudflare) with Helmet HSTS enabled.
3. **CORS Configuration**: Restrict allowed CORS origins to the deployed frontend domain.
