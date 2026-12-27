# Expense Manager

An offline-first expense tracker for iOS and Android, built with React Native and
Expo. Everything lives on the device: no account, no server, no API key.

The app itself is in [`mobile/`](mobile), which has its own README covering the
architecture, the screen-by-screen features and the roadmap.

## Run it

From the project root, the same thing in two commands: `npm run setup` then
`npm run dev:all` (the Expo dev server).

```bash
cd mobile
npm install
npm start
```

`npm start` opens the Expo dev server. Press `a` for an Android emulator, `i` for
an iOS simulator, `w` for the browser, or scan the QR code with Expo Go on a
phone. Nothing else needs to be installed or configured.

## Test it

```bash
cd mobile
npm test
```

Vitest, 50 tests in 5 files, no device or emulator needed. The suite covers the
zod schema behind the add/edit form (positive amounts, at most two decimals,
required category, parseable date, 200-character note limit) and the storage
layer (`add` prepends newest first, `update` stamps `updatedAt` and refuses
unknown ids, `delete` removes one row, `clear` empties the list, and a corrupted
or non-array payload resets to an empty list instead of throwing). AsyncStorage
is replaced with an in-memory mock through a vitest alias
(`tests/mocks/asyncStorage.ts`), so the tests run in plain Node. A third file
covers the calculations the screens read from: totals, the date-range filter,
the month and category breakdown, sorting and extremes, month over month, the
search (notes, category names, an exact amount), the currency formatting and
amount parsing, and the date helpers (today is the device's own date, not the
UTC one, so an expense added at 00:30 does not land on yesterday).

## Layout

```
expense-manager/
└── mobile/
    ├── src/
    │   ├── components/   reusable UI (buttons, inputs, charts, states)
    │   ├── screens/      Dashboard, Transactions, Add/Edit, Categories, Statistics, Settings
    │   ├── context/      ExpenseContext (state + persistence), ThemeContext
    │   ├── storage/      AsyncStorage wrapper and transaction repository
    │   ├── schemas/      zod validation for the transaction form
    │   └── constants/    default categories, storage keys
    └── tests/            vitest suites and the AsyncStorage mock
```
