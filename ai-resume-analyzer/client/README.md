# AI resume analyzer: web client

Upload a CV as a PDF, paste the job description, and read the analysis the API in
[`../server`](../server) returns: a summary, the skills the CV shows and the
evidence for them, what the posting asks for, the areas that match, the skills it
is missing, the sections worth rewriting, and the interview topics to prepare.
The analysis runs through Gemini when a key is configured and through the
offline analysis otherwise, so the page works with no account anywhere.

## Run it

```bash
cd ../server
npm install && npm run dev        # the API, on :5102

cd ../client
npm install
npm run dev                       # the client, on :3102
```

The client calls `VITE_API_URL` when it is set and `http://localhost:5102/api`
otherwise, so a deployment sets one variable and a local run sets none.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3102 |
| `npm run build` | `tsc -b` then a production build into `dist/` |
| `npm run typecheck` | the same type check without a build |
| `npm run lint` | oxlint |
| `npm run preview` | serve the production build |
| `npm test` | the client tests |

## Tests

`tests/form-labels.test.ts` walks the source and fails on any label that neither
points at a field nor wraps its own input, and on any `htmlFor` naming an id that
is not in the same file.

## Layout

Three pages (`AnalyzePage`, `HomePage`, `NotFoundPage`), the upload drop zone and
the result panels under `src/components`, and one `src/services/api.ts` that holds
the base URL and the calls.
