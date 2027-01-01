# E-commerce storefront

The shop the API in [`../ecommerce-server`](../ecommerce-server) serves: a product
catalogue with categories and search, a cart, checkout, order history, reviews,
and an admin side for products, categories, orders and the revenue dashboard.

## Run it

```bash
cd ../ecommerce-server
npm install && npm run prisma:push && npm run seed && npm run dev   # the API, on :5107

cd ../ecommerce-app
npm install
npm run dev                                                         # the client, on :3107
```

The client calls `VITE_API_URL` when it is set (a deployment sets it, see
[`../docs/deploy.md`](../../docs/deploy.md)) and `http://localhost:5107/api`
otherwise.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3107 |
| `npm run build` | `tsc --noEmit` then a production build into `dist/` |
| `npm run typecheck` | the same type check without a build |
| `npm run lint` | oxlint |
| `npm run preview` | serve the production build |
| `npm test` | the client tests |

## Tests

Vitest with jsdom and React Testing Library. Covered: the currency, order-number
and date formatters; the shared Badge, EmptyState, ErrorMessage, LoadingSpinner
and Modal (Escape, backdrop click, the scroll lock); and
`src/__tests__/form-labels.test.ts`, which walks the source and fails on any label
that neither points at a field nor wraps its own input.

## Layout

`src/pages` holds the storefront (home, products, product detail, cart, checkout,
orders, profile) and the admin screens; `src/components` the product card, charts,
tables and the shared pieces; `src/context` the auth and cart state.
