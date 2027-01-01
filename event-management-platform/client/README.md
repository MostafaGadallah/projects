# Event management platform: web client

Three faces of one API (in [`../server`](../server)): an organizer creates an
event, publishes it and watches registrations come in; an attendee browses what is
on and registers; an admin sees every event and every account.

## Run it

```bash
cd ../server
npm install && npm run db:push && npm run dev    # the API, on :5108

cd ../client
npm install
npm run dev                                      # the client, on :3108
```

The dev server proxies `/api` to `http://localhost:5108`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3108 |
| `npm run build` | `tsc -b` then a production build into `dist/` |
| `npm run lint` | eslint |
| `npm run preview` | serve the production build |
| `npm test` | the client tests |

## Tests

`tests/form-labels.test.ts` walks the source and fails on any label that neither
points at a field nor wraps its own input, and on any `htmlFor` naming an id that
is not in the same file.

## Layout

`src/pages` is split by role (`organizer`, `attendee`, `admin`, `auth`), with the
event card, form and table pieces under `src/components`.
