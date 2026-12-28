# Expense Manager — Core Mobile Application

A production-grade, offline-first personal finance and expense manager mobile application built with **React Native**, **Expo SDK 57**, and **TypeScript**.

---

## Overview

Expense Manager enables users to track daily expenses, assign categories, view financial overview statistics, search and filter transactions, and inspect analytics breakdown charts—all with zero external server requirements and complete local offline persistence.

---

## Key Features

- 📱 **Clean Mobile Architecture**: Modular React Native component hierarchy built with strict TypeScript typings.
- 💾 **Offline-First Persistence**: Local storage repository layer backed by `@react-native-async-storage/async-storage` with safe JSON deserialization and corrupted payload recovery.
- 📊 **Statistics & Visual Charts**: Pure React Native primitive bar charts and category spending distribution bars displaying Month-over-Month spending comparisons.
- 🔍 **Search, Filter & Sort**: Case-insensitive search across notes, category names and an exact amount, category pill filtering, and sorting (Newest, Oldest, Highest Amount, Lowest Amount).
- 🎨 **Theme Engine**: System-aware Light and Dark mode with persisted user preference.
- 📝 **Form Validation**: Strict schema validation using **Zod** and **React Hook Form** for positive monetary amounts, category selection, and valid ISO dates.
- 🛡️ **Safety & Confirmation**: Destructive action modals (expense deletion, clearing data) with confirmation dialogs.
- ♿ **Accessibility & Responsive UX**: Safe-area awareness, keyboard avoidance, clear touch targets, and accessibility labels.

---

## Tech Stack

| Technology | Purpose |
| :--- | :--- |
| **React Native** (0.86.3) | Core cross-platform mobile framework |
| **Expo** (SDK 57) | Development toolchain & native module runner |
| **TypeScript** | Static typing & type safety |
| **React Navigation** (v7) | Tab & Stack screen navigation |
| **AsyncStorage** (2.2.0) | Offline local persistence |
| **React Hook Form** | Form state management |
| **Zod** | Schema validation |
| **Expo Vector Icons** | Visual UI category & tab icons |

---

## Architecture

```text
Screens (Dashboard, Transactions, Statistics, Categories, Settings)
  │
  ▼
Contexts / Application State (ExpenseContext, ThemeContext)
  │
  ▼
Storage & Utilities Layer (transactionStorage, calculations, dates, currency)
  │
  ▼
Local Storage Abstraction (storage.ts)
  │
  ▼
AsyncStorage (Native Device Storage)
```

---

## Project Structure

```text
mobile/
├── src/
│   ├── components/
│   │   ├── common/           # Reusable UI (Button, Text, Input, ConfirmDialog, etc.)
│   │   ├── dashboard/        # Dashboard cards & overview components
│   │   ├── transactions/     # Transaction card, filter bar, detail modal
│   │   └── statistics/       # KPI stat cards & pure bar charts
│   ├── constants/            # Default categories, storage keys
│   ├── context/              # ExpenseContext & ThemeContext
│   ├── navigation/           # Tab & App Stack navigators & type definitions
│   ├── schemas/              # Zod validation schemas
│   ├── screens/              # Dashboard, Transactions, Statistics, Add, Edit, Categories, Settings
│   ├── storage/              # AsyncStorage CRUD abstraction
│   ├── types/                # TypeScript interfaces (Transaction, Category, Theme)
│   └── utils/                # Calculation, date and currency utilities
├── App.tsx                   # Main entry point
├── app.json                  # Expo config
├── package.json              # Project dependencies
└── tsconfig.json             # TypeScript configuration
```

---

## Getting Started

### Prerequisites

- Node.js (v20 or newer; `engines` in `package.json` enforces it)
- Expo Go app on mobile OR Android Studio emulator / iOS simulator

### Installation

1. Navigate to the `mobile` directory:
   ```bash
   cd mobile
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the application:
   ```bash
   npm start
   ```

---

## Testing

```bash
npm test
```

Vitest with an in-memory AsyncStorage mock (`tests/mocks/asyncStorage.ts`, wired
through a `vitest.config.ts` alias), so the suite runs in Node with no simulator:

- `tests/transactionSchema.test.ts` — the zod schema behind the add/edit form:
  valid input, decimals, zero and negative amounts, more than two decimals, an
  empty category, an unparseable date and an over-long note.
- `tests/transactionStorage.test.ts` — the repository: newest-first inserts,
  updates that stamp `updatedAt`, an update of an unknown id rejecting, deletes,
  clearing, and recovery from corrupted or non-array payloads.
- `tests/calculations.test.ts` — the figures the screens read from: totals, the
  date-range filter, the month and category breakdown, search (notes, category
  names, an exact amount, and no match on digits inside a larger amount), and
  sorting by date and amount without reordering the caller's array.
- `tests/currency.test.ts` — formatting: a currency code gets a space before the
  number and a symbol does not, a negative keeps its sign in front, and a NaN
  falls back to zero.

## Data Storage & Security

- **Local Storage**: All expense data and theme settings are saved locally on the device using `@react-native-async-storage/async-storage`.
- **Privacy & Security**: Zero external network calls, zero API keys, zero sensitive data transmission.

---

## Future Improvements (Roadmap)

- ☁️ Cloud synchronization & multi-device backup
- 🔒 Passcode / Biometric authentication lock
- 📅 Recurring monthly expenses & subscriptions
- 🎯 Budget goals & category threshold alerts
- 📄 Export transaction history to CSV/PDF
