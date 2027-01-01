# Social media: web client

The feed the API in [`../server`](../server) serves: posts with images, comments,
likes, a follow graph, notifications, search and a profile you can edit. New
posts, comments, likes and notifications arrive over Socket.IO while the page is
open.

## Run it

```bash
cd ../server
npm install && npm run prisma:migrate && npm run dev    # the API, on :5113

cd ../client
npm install
npm run dev                                             # the client, on :3113
```

The dev server proxies `/api` to `http://localhost:5113`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3113 |
| `npm run build` | `tsc --noEmit` then a production build into `dist/` |
| `npm run preview` | serve the production build |
| `npm test` | the client tests |

## Tests

Vitest with jsdom and React Testing Library. The shared controls have their own
tests (Button's loading lock, Avatar's initials and broken-image fallback, Input's
label, error and ref handling), and `src/__tests__/form-labels.test.ts` walks the
source and fails on any label that neither points at a field nor wraps its own
input.

## Layout

`src/pages` holds the feed, post detail, profile, notifications, search and auth
screens; `src/components` the post card, composer, comments, and the shared
Button, Input, Avatar and Modal; `src/context` the auth and socket state.
