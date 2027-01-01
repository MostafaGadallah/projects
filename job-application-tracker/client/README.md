# Job application tracker: web client

The board the API in [`../server`](../server) serves: every application with its
company, the stage it reached, the interviews booked, the follow-up tasks and the
reminders, plus the analytics that say which stage applications stop at.

## Run it

```bash
cd ../server
npm install && npm run db:setup && npm run dev    # the API, on :5110

cd ../client
npm install
npm run dev                                       # the client, on :3110
```

The client calls `VITE_API_URL` when it is set and `http://localhost:5110/api`
otherwise.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3110 |
| `npm run build` | `tsc -b` then a production build into `dist/` |
| `npm run lint` | oxlint |
| `npm run preview` | serve the production build |
| `npm test` | the client tests |

## Tests

`tests/form-labels.test.ts` walks the source and fails on any label that neither
points at a field nor wraps its own input, and on any `htmlFor` naming an id that
is not in the same file.

## Layout

`src/pages` holds the dashboard, the applications list and detail, the kanban
board, interviews, tasks, reminders, contacts, activity and analytics, with the
shared table, form and chart pieces under `src/components`.
