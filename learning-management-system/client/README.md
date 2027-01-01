# Learning management system: web client

Courses, lessons, assignments and quizzes for the API in [`../server`](../server),
seen from three sides: a student enrols, reads the lessons and takes the quizzes;
an instructor writes the course, sets the work and grades what comes back; an
admin manages categories and accounts.

## Run it

```bash
cd ../server
npm install && npm run db:setup && npm run dev    # the API, on :5111

cd ../client
npm install
npm run dev                                       # the client, on :3111
```

The dev server proxies `/api` to `http://localhost:5111`. The login screen has
demo quick-login buttons for a student, an instructor and an admin once the
server's seed has run (`npm run db:seed`).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3111 |
| `npm run build` | `tsc` then a production build into `dist/` |
| `npm run typecheck` | the same type check without a build |
| `npm run lint` | oxlint |
| `npm run preview` | serve the production build |
| `npm test` | the client tests |

## Tests

`src/__tests__/form-labels.test.ts` walks the source and fails on any label that
neither points at a field nor wraps its own input, and on any `htmlFor` naming an
id that is not in the same file.

## Layout

`src/pages` is split by role (`student`, `instructor`, `admin`, `auth`) with the
shared cards, tables and modals under `src/components`.
