# Projects

Sixteen self-contained projects I built while studying and practising backend and full-stack development. Most of them are Node.js/TypeScript APIs on Express + Prisma, with a React (Vite) web client or a React Native (Expo) mobile app in front of them.

There is a seventeenth folder, [`gadallah-school`](gadallah-school): a school platform built for one real school rather than as a portfolio piece. Express + SQLite with an Expo app in front of it, Arabic-first, roles and permissions stored as data. It follows its own shape (no Prisma, its own port, a smoke suite for the flows plus a small unit suite for the pure helpers), so read its README before the one below.

Each folder has its own `package.json` and its own README with the specifics. This page is the map.

## What is here

| Project | What it is | Stack | README | Test files |
| --- | --- | --- | --- | --- |
| [`api-gateway-platform`](api-gateway-platform) | Developer API gateway: multi-tenant projects, one-time-reveal API keys, sliding-window rate limiting, request logs, usage analytics, admin portal | Express, Prisma, SQLite, React | yes | 10 (105 tests) |
| [`ecommerce`](ecommerce) | E-commerce backend with cart, orders and stock handling, plus a React storefront | Express, Prisma, SQLite, React | yes | 9 (99 tests) |
| [`event-management-platform`](event-management-platform) | Event lifecycle: creation, registration, tickets, check-in, role-based access | Express, Prisma, SQLite, React | yes | 9 (78 tests) |
| [`social-media`](social-media) | Social API: users, posts, comments, likes, follow graph, realtime feed | Express, Prisma, SQLite, Socket.IO, React | yes | 14 (72 tests) |
| [`ai-customer-support`](ai-customer-support) | Support platform backend with realtime conversations and AI-assisted replies | Express, Prisma, SQLite, Socket.IO, React | yes | 7 (56 tests) |
| [`ai-resume-analyzer`](ai-resume-analyzer) | Resume upload and analysis service with a React client | Express, React | yes | 6 (33 tests) |
| [`api-monitoring`](api-monitoring) | Uptime and request monitoring for APIs, with a dashboard | Express, Prisma, SQLite, React, Docker | yes | 1 (36 tests) |
| [`delivery-tracking-app`](delivery-tracking-app) | Delivery orders with live courier location over sockets, mobile client | Express, Prisma, SQLite, Socket.IO, Expo | yes | 4 (44 tests) |
| [`gym-management-ai`](gym-management-ai) | Gym management: memberships, sessions, AI coaching plans | Express, Prisma, SQLite, Socket.IO, React | yes | 11 (116 tests) |
| [`learning-management-system`](learning-management-system) | Courses, lessons, enrolment and progress tracking | Express, Prisma, SQLite, React | yes | 7 (70 tests) |
| [`job-application-tracker`](job-application-tracker) | Job applications, stages and reminders | Express, Prisma, SQLite, React | yes | 8 (64 tests) |
| [`realtime-chat`](realtime-chat) | Chat with rooms, presence and message history over sockets, mobile client | Express, Prisma, SQLite, Socket.IO, Expo | yes | 5 (38 tests) |
| [`campus-companion`](campus-companion) | Campus services API with an Expo mobile client | Express, Prisma, SQLite, Expo | yes | 2 (62 tests) |
| [`url-shortener-api`](url-shortener-api) | URL shortener API: slug generation, custom aliases, accounts, redirects, click counts | Express, Prisma, SQLite | yes | 6 (49 tests) |
| [`project-management-app`](project-management-app) | Kanban-style project board (frontend only) | React, Vite, Tailwind | yes | 5 (40 tests) |
| [`expense-manager`](expense-manager) | Expense tracking mobile app (frontend only) | React Native, Expo | yes | 5 (44 tests) |
| [`gadallah-school`](gadallah-school) | School platform: students, parents, teachers and the office, attendance, fees, bus | Express, SQLite, Expo | yes | 3 (17 tests) + 103 smoke checks |

The test column counts the files the project's own `npm test` runs. That command
runs the server suite; a web client or mobile app that has tests of its own runs
them from its own folder (`npm test` inside `client/` or `mobile/`).

## Running a project

Node 20 or newer. Every `package.json` in the repository declares it.

There is no CI workflow in this repository: the suites run when you run them, and
every number in the table above was produced by running `npm test` in that folder
on Node 20. To run them all at once (after `npm install` in each project),
`scripts/test-all.sh` walks the seventeen folders and prints the count for each
one, plus the nine clients that keep tests of their own (the delivery mobile
app, the gym client, the ecommerce storefront, the social client, the gateway
portal, the LMS client, the job tracker, the resume analyzer and the event
platform); pass folder names to run only those.

Every backend follows the same shape, and the folder is `server` inside the
project except in two: `ecommerce` keeps it in `ecommerce-server`, and
`url-shortener-api` has it at the project root.

Two commands from the project folder start everything - the API, its database and
the web client or mobile app - with each log line labelled by its source:

```bash
cd <project>
npm run setup      # installs both sides, writes .env from the example, prepares the database, seeds it
npm run dev:all    # the API and the client together
```

One side on its own is the same thing in two steps:

```bash
cd <project>/server
npm install
npm run dev
```

That is the whole setup: no `.env`, no database to install, no schema step. On
first run `npm run dev` creates `prisma/dev.db` from the schema and starts the
API on its own port (5101-5114; `/api/health` answers). `.env.example` lists the variables you
can override in an optional `.env`; in development a missing `DATABASE_URL`
falls back to that SQLite file and a missing JWT secret to a dev-only value,
while `NODE_ENV=production` refuses to start without real ones. Where a project
ships a seed script, run it once with `npx prisma db seed`.

Web clients run separately:

```bash
cd <project>/client
npm install
npm run dev
```

Every project now wraps all of those steps in two root scripts: `npm run setup` then
`npm run dev:all`. Each web client gets its own dev port, so two projects can run
at the same time.

Each server answers a health route on its own port, which is what a deploy or a
reviewer should probe: `/api/health` for ecommerce, event-management-platform,
api-monitoring, learning-management-system, job-application-tracker,
campus-companion, url-shortener-api, social-media, ai-resume-analyzer,
realtime-chat and gadallah-school; `/health` for api-gateway-platform,
ai-customer-support, delivery-tracking-app and gym-management-ai.

gadallah-school is the exception to the steps above: it runs from its own folder
with `npm install`, `npm run migrate`, `npm run seed` and `npm start` (port 4000),
and `npm run smoke` runs its 100 checks against a throwaway database.

In a container it is one command: `docker compose up` inside the project's server
folder (or the project root for the client-only one). [docs/deploy.md](docs/deploy.md)
says what a hosted deployment needs for each project: Railway for the fourteen
servers, with a volume for the SQLite file, and Vercel for the static front-ends.

The seed scripts print the demo accounts they create. No real credentials or `.env` files are committed anywhere in this repository; only `.env.example` templates are.


## Repository layout

```
<project>/
├── server/ or <name>-server/   Express + Prisma API
├── client/ or <name>-client/   React web client (where present)
├── mobile/                     Expo app (where present)
└── README.md                   Project-specific setup and API docs
```

## Branch

`main` holds the reviewed state of the repository. Active work lands on `dev`.
