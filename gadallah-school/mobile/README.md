# Gadallah School mobile app

An Expo React Native app that talks to the API in the folder above. One app, one
sign-in, and the screens each person sees follow the permissions the API gives
them.

## Run it

```bash
cd mobile
npm install
cp .env.example .env          # EXPO_PUBLIC_API_URL=http://192.168.100.24:4000/api
npx expo start                # scan the QR code with Expo Go
```

On a phone, `localhost` means the phone itself, so point `EXPO_PUBLIC_API_URL`
at your computer's LAN address (for example `http://192.168.100.24:4000/api`) and
make sure the API is running with `HOST=0.0.0.0`.

Other scripts:

```bash
npm run typecheck    # TypeScript, no emit
npm run export:web   # static web build in dist/, handy for a quick look
npm run web          # run it in the browser
```

## What each role gets

The API answers `/auth/me` with `access: { role, role_name, scope, permissions }`.
The app picks its tab set from `scope`, so a role you add later lands in a
working set without app changes:

| Scope | Tabs |
| --- | --- |
| `self` (student) | الرئيسية, المواد, فصلي, المزيد |
| `children` (parent) | الرئيسية, المصروفات, المواد, المزيد |
| `classes` (teacher) | النهاردة, الحضور, المواد, المزيد |
| `assigned` (floor supervisor) | الفصول, الطلاب, المواد, المزيد |
| `all` (admin, general supervisor) | نظرة عامة, الجلسات, المصروفات, الحسابات, المزيد |

The `all` set is trimmed by permission: a general supervisor, who may read the
school but not run it, gets the overview and the sessions and nothing that would
answer 403.

The whole app is Arabic and right to left (`I18nManager.forceRTL` in
`index.ts`). Strings are written in the screens; `src/lib/labels.ts` turns the
API's English identifiers (scopes, permission keys, content types, invoice
statuses) into the Arabic a person reads.

Admin can run the school from the phone: set the building once (المزيد ثم مكان
المبنى, it can take the phone's own position), open an attendance session for a
teacher, add accounts, assign classes to a floor supervisor, create invoices and
record payments, add materials, edit role permissions.

Teacher check-in: the app reads the phone's GPS, sends the coordinates to
`/attendance/sessions/:id/check-in`, and the server decides if they are inside
the building's radius. The app never decides that itself, so a fake location can
be rejected by the server and the answer still holds.

## Structure

```
App.tsx                      providers + sign-in gate
src/api/                     fetch wrapper, typed endpoints, types
src/auth/AuthContext.tsx     token in SecureStore, /auth/me, can(permission)
src/components/              shared UI (Screen, Card, Field, Select, Badge...)
src/lib/                     formatting, location, storage, small hooks
src/navigation/              tab set per scope + the shared stack
src/screens/auth             sign in
src/screens/student          student home
src/screens/parent           parent home, child record
src/screens/teacher          today, attendance list, session check-in/out
src/screens/admin            overview, sessions, building, people, accounts, roles
src/screens/shared           content, classes, invoices, more
```

## Verified

- `npm run typecheck` clean.
- `npm run export:web` builds.
- Every screen below was opened against the seeded API in a headless browser at
  phone size and checked by eye: sign in, all four home screens, admin sessions,
  session form, people, account form, invoice form, roles, role permissions,
  teacher attendance and check-in screen, parent home and child record, student
  materials and material detail.
- The API's own suite (`npm run smoke` in the folder above) still passes 62 of
  62 checks.

## Stubbed or left out on purpose

- **Push notifications** - nothing is sent when a session opens or a payment
  lands. The app refreshes when you pull down or come back to a tab.
- **Offline cache** - every screen needs the API. No local database.
- **File upload** - the content library stores links, as the API does. No
  document upload, no camera.
- **Payments** - the admin records a payment by hand (cash, transfer, wallet).
  No card gateway, because that needs the school's own merchant account.
- **Attendance history charts** - the API returns per-teacher totals; the app
  shows the numbers, not charts.
- **Logo** - the sign-in screen still shows the letters "GS"; the school's logo
  drops in once it is sent.

## Assumptions

- The API is the only source of truth for permissions. The app hides what a
  person cannot use, but every request is still refused by the server.
- Phone numbers are optional; email is the sign-in.
- The school's place is one setting (`/settings/building`), read by the app and
  used by the server for every check-in. It is not stored per session.
- Currency is EGP, taken from the invoice records.
