# Deploying these projects

Each of the sixteen projects runs locally with two commands from its own folder
(`npm run setup`, then `npm run dev:all`), and fifteen of them also carry a
`docker-compose.yml` for
`docker compose up`; `expense-manager` is an Expo app with no server, so it has
no container. `gadallah-school` is not on this pattern at all and has its own
section at the end. This page is what a hosted deployment needs, project by
project.

Two rules cover all sixteen:

- **Servers go to Railway.** They are long-running Express processes with a
  WebSocket connection in five of them, and they need a filesystem for their
  SQLite file. Vercel does not run a long-running server: it builds a page or a
  function and stops, so an Express app there would answer nothing.
- **Web front-ends go to Vercel.** They are static Vite builds. They need one
  environment variable pointing at the deployed API.

## Servers on Railway

Same shape for all fourteen:

| Setting | Value |
| --- | --- |
| Root directory | the server folder named below |
| Build | `npm ci && npx prisma generate && npm run build` |
| Release | `npx prisma db push` |
| Start | `npm start` |
| Volume | mount at `/data`, with `DATABASE_URL=file:/data/dev.db` |
| Env | `NODE_ENV=production`, `JWT_SECRET` (or the project's equivalent), plus the variables in its `.env.example` |

Railway injects `PORT`; every server reads it, so no port needs setting. Without
a volume the SQLite file is lost on every deploy, which is why the volume and the
`DATABASE_URL` line are both in the table.

| Project | Server folder | Port locally |
| --- | --- | --- |
| ai-customer-support | `server` | 5101 |
| ai-resume-analyzer | `server` | 5102 |
| api-gateway-platform | `server` | 5103 |
| api-monitoring | `server` | 5104 |
| campus-companion | `server` | 5105 |
| delivery-tracking-app | `server` | 5106 |
| ecommerce | `ecommerce-server` | 5107 |
| event-management-platform | `server` | 5108 |
| gym-management-ai | `server` | 5109 |
| job-application-tracker | `server` | 5110 |
| learning-management-system | `server` | 5111 |
| realtime-chat | `server` | 5112 |
| social-media | `server` | 5113 |
| url-shortener-api | repository root of that folder | 5114 |

## Front-ends on Vercel

| Project | Client folder | Framework preset | Env |
| --- | --- | --- | --- |
| ai-customer-support | `client` | Vite | `VITE_API_URL=https://<api-host>/api` |
| ai-resume-analyzer | `client` | Vite | `VITE_API_URL=https://<api-host>/api` |
| api-gateway-platform | `client` | Vite | `VITE_API_URL=https://<api-host>/api`; leave it unset when the gateway serves the portal itself (same origin) |
| api-monitoring | `dashboard` | Vite | `VITE_API_BASE_URL=https://<api-host>/api` |
| ecommerce | `ecommerce-app` | Vite | `VITE_API_URL=https://<api-host>/api` |
| event-management-platform | `client` | Vite | `VITE_API_URL=https://<api-host>/api` |
| gym-management-ai | `client` | Vite | `VITE_API_URL=https://<api-host>/api` |
| job-application-tracker | `client` | Vite | `VITE_API_URL=https://<api-host>/api` |
| learning-management-system | `client` | Vite | `VITE_API_URL=https://<api-host>/api` |
| project-management-app | repository root of that folder | Vite | none, it has no API |
| social-media | `client` | Vite | `VITE_API_URL=https://<api-host>/api`, `VITE_SOCKET_URL=https://<api-host>` |

Build command `npm run build`, output directory `dist`.

`expense-manager` and the `mobile` apps in `campus-companion`,
`delivery-tracking-app` and `realtime-chat` are Expo apps: they ship through Expo
Application Services or the app stores, not Vercel, and they take the API base
URL from `EXPO_PUBLIC_API_URL`.

## gadallah-school

It is not on the sixteen-project pattern: plain SQLite through `better-sqlite3`,
no Prisma, no build step, port 4000 by default. On Railway the same rules apply
with different commands:

| Setting | Value |
| --- | --- |
| Root directory | `gadallah-school` |
| Build | `npm ci` |
| Release | `npm run migrate` (then `npm run seed` once, for a demo school) |
| Start | `npm start` |
| Volume | mount at `/data`, with `DATABASE_FILE=/data/school.db` |
| Env | `NODE_ENV=production`, `JWT_SECRET`, `SEED_DEFAULT_PASSWORD` if you seed |

It has no `Dockerfile`: the process is a single Node entry point and the only
state is the SQLite file. The Expo app in `mobile/` is built with EAS or run
through Expo Go, and needs `EXPO_PUBLIC_API_URL` pointing at the deployed API
(see `mobile/README.md`).

## What each project needs before it is public

1. A real `JWT_SECRET` (or the project's own secret variable). Development falls
   back to a dev-only value; production refuses to start without a real one.
2. `NODE_ENV=production`.
3. A volume, for the SQLite projects, mounted where `DATABASE_URL` points.
4. The client's API base URL variable, set to the deployed server.
5. CORS: the servers read `CORS_ORIGIN` from the environment. Set it to the
   deployed front-end origin rather than `*`.

## Containers

Fourteen servers and the web clients have a `Dockerfile` and a
`docker-compose.yml`: `docker compose up` builds the image and runs it on the
project's own port. The compose file uses development settings on purpose, so it
starts with nothing else provided; a hosted deployment sets production values as
above. `expense-manager` has no image because it is an Expo app with no web
build.
