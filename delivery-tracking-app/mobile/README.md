# Delivery Tracking: mobile client

The Expo (React Native) app for the delivery tracking platform. It talks to the
API in `../server`, which runs on port 5106.

Screens are file-based routes under `src/app`, grouped by role:

```
src/app/
├── (auth)/        sign in, register
├── customer/      create a delivery, delivery list and detail, public tracking
├── driver/        assignments, accept/decline, status updates, GPS checkpoints
└── admin/         drivers, deliveries, assignment, profile
```

The REST client, socket client and the shared helpers (status machine, formatting,
validation, roles, API error messages) live in `src/api` and `src/lib`.

## Run it

From the project root, `npm run setup` then `npm run dev:all` starts this dev
server together with the API.

On its own:

```bash
npm install
npm start
```

Press `a` for an Android emulator, `i` for an iOS simulator, `w` for the browser,
or scan the QR code with Expo Go. No emulator is needed for the tests or the
type check below.

## API address

The app reads `EXPO_PUBLIC_API_URL` and falls back to `http://localhost:5106/api`
(`src/api/client.ts`). To point it at another host, for example a phone on the
same network or a deployed API:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:5106/api npm start
```

## Verify it

```bash
npm test             # jest: 31 tests in 6 files under src/lib
npm run typecheck    # tsc --noEmit
npx expo export --platform web --output-dir /tmp/delivery-web   # bundles the whole app
```

The tests cover the status machine and its history, API error mapping, formatting,
role checks and form validation. They run in plain Node, with no device, emulator
or API process.
