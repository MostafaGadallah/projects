# AI customer support: web client

The desk the API in [`../server`](../server) serves: a customer opens a ticket and
replies to it, an agent works the queue and can leave internal notes the customer
never sees, an admin manages categories, knowledge articles, users and the AI
usage figures. Messages arrive over Socket.IO, so a reply appears without a
refresh.

## Run it

```bash
cd ../server
npm install && npm run db:push && npm run dev    # the API, on :5101

cd ../client
npm install
npm run dev                                      # the client, on :3101
```

The dev server proxies `/api` to `http://localhost:5101`, so no environment
variable is needed for the documented flow.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3101 |
| `npm run build` | `tsc -b` then a production build into `dist/` |
| `npm run typecheck` | the same type check without a build |
| `npm run lint` | oxlint |
| `npm run preview` | serve the production build |
| `npm test` | the client tests |

## Tests

`src/__tests__/form-labels.test.ts` walks the source and fails on any label that
neither points at a field nor wraps its own input, and on any `htmlFor` naming an
id that is not in the same file.

## Layout

`src/pages` holds one folder per role (`customer`, `agent`, `admin`, `knowledge`),
`src/components` the shared pieces, `src/api` the calls to the server and
`src/context` the auth and socket state.
