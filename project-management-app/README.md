# PlanPulse — Enterprise Project Management & Kanban Application

PlanPulse is a production-oriented, modern web application designed for engineering and product teams to manage projects, track tasks, and collaborate seamlessly across interactive Kanban boards. Inspired by Linear and Trello UX standards.

---

## 📌 Current Status

**Active Milestones:** Milestones 1 through 5 Complete & Verified ✅  
**Current Phase:** Frontend Architecture & Interactive Kanban Matrix Ready

- [x] **Milestone 1:** Architecture setup, Vite + React + TypeScript, Tailwind CSS v4, Theme engine, Responsive Shell, Router foundation, Axios API abstraction.
- [x] **Milestone 2:** Authentication State Architecture (`AuthContext`, `useAuth`, `storageService`, `ProtectedRoute`, `PublicRoute`).
- [x] **Milestone 3:** Project Management (`projectMockService`, `ProjectsPage`, `ProjectModal`, Zod `projectSchema`, Edit/Delete confirmations).
- [x] **Milestone 4:** Board Foundation (`boardMockService`, `BoardHeader`, `ColumnHeader`, `ColumnModal`, dynamic column creation & renaming).
- [x] **Milestone 5:** Task Management (`taskMockService`, `TaskCard`, `TaskModal`, `TaskDetailsModal`, stage column assignments, priority tags, due date tracking).
- [x] **Milestone 6:** Drag and drop with `@dnd-kit` — columns reorder horizontally, tasks move between columns and reorder inside one, with a keyboard sensor and a drag overlay.
- [x] **Milestone 7:** Task details, comments and the activity stream (`TaskDetailsModal`, `TaskComments`, `TaskActivity`, `commentMockService`, `activityMockService`).
- [ ] **Milestone 8:** Multi-field filter matrix — done on the board (search over title and description, plus priority, column and label filters); the global search across projects is not built yet.

---

## 🛠 Tech Stack

- **Frontend Core:** React 19, TypeScript, Vite
- **Routing:** React Router v7 (with `ProtectedRoute` & `PublicRoute` guards)
- **State & Storage:** React Context (`AuthContext`, `ThemeContext`), `storageService` abstraction
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, clsx, tailwind-merge
- **Forms & Validation:** React Hook Form, Zod (`loginSchema`, `registerSchema`, `projectSchema`, `columnSchema`, `taskSchema`)
- **Drag & Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- **HTTP Client:** Axios API abstraction (`src/services/api.ts`)
- **Code Quality:** TypeScript (Strict), ESLint / Oxlint

---

## 📂 Project Structure

```text
src/
├── assets/         # Static assets and media
├── components/     # Reusable UI elements
│   ├── board/      # BoardHeader, ColumnHeader, Column, TaskCard, ColumnModal, TaskModal, TaskDetailsModal
│   ├── common/     # LoadingState, EmptyState, ErrorState
│   ├── layout/     # Header, Sidebar, AppLayout
│   ├── projects/   # ProjectModal
│   └── ui/         # Button, Input, Card, Avatar, Badge, Modal, ConfirmDialog, ThemeToggle, PageContainer
├── constants/      # App constants & typed mock data
├── context/        # AuthContext, ThemeContext
├── hooks/          # useAuth, useTheme, useSidebar
├── lib/            # Zod validation schemas
├── pages/          # Application views
│   ├── auth/       # LoginPage, RegisterPage
│   ├── dashboard/  # DashboardPage
│   ├── errors/     # NotFoundPage
│   └── projects/   # ProjectsPage, ProjectDetailPage
├── routes/         # AppRoutes, ProtectedRoute, PublicRoute
├── services/       # Axios API client & mock services
│   ├── mock/       # authMockService, projectMockService, boardMockService, taskMockService
│   ├── api.ts      # Production Axios API client with token interceptor
│   └── storageService.ts # Browser storage abstraction
├── types/          # Centralized TypeScript domain interfaces
├── utils/          # cn utility & formatting helpers
├── App.tsx         # Root component with providers
├── main.tsx        # React DOM entrypoint
└── index.css       # Tailwind directives & CSS variable tokens
```

---

## ⚙️ Getting Started

### Prerequisites

- Node.js (v20 or newer; `engines` in `package.json` enforces it)
- npm or yarn

### Installation

1. Navigate to project directory:
   ```bash
   cd project-management-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   cp .env.example .env   # optional: the defaults already run
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Build for production:
   ```bash
   npm run build
   ```

---

## 🔑 Environment Variables

| Variable | Description | Default Value |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base URL the prepared Axios client in `src/services/api.ts` would call. Nothing imports that client yet: the app runs on the mock services listed above, so it needs no backend and no `.env`. | `http://localhost:5000/api` |

---

## 🧪 Verification & Development Commands

- `npm run dev`: Launch the Vite HMR development server on `http://localhost:5115`
- `npm run setup` then `npm run dev:all` (from the project root): install and run the same dev server in one command
- `npm run build`: Type-check (`tsc -b`) and build production bundle
- `npm run lint`: Run code linter (`oxlint`)
- `npm run preview`: Preview production build locally
- `npm test`: Run the vitest suite (40 tests in 5 files)

The suite needs nothing but `npm install`: it covers the zod schemas
(`src/lib/__tests__/schemas.test.ts`), the formatters
(`src/utils/__tests__/formatters.test.ts`), the board's filter rules
(`src/lib/__tests__/taskFilters.test.ts`: search over title and description,
case and surrounding spaces, each filter alone, all of them together) and the
mock services behind the service abstraction
(`src/services/__tests__/mockServices.test.ts`), and the id the mock services mint
(`src/lib/__tests__/ids.test.ts`: two records created in the same millisecond get
different ids, which a bare `Date.now()` did not give them). There is no server
to start and no database.

Deleting a column deletes the tasks inside it, which is what the confirmation
dialog says it does; `taskMockService.deleteTasksByColumn` is where that lives,
and the suite checks it leaves every other column and every other project
alone.

The board drags the cards it is showing, which with a filter on is only some of
the project's tasks. `taskMockService.reorderTasks` keeps the cards it was sent
in their new order and leaves the rest alone, so reordering while a filter hides
half the board cannot delete the hidden half.

---

## ⚠️ Current Backend Limitations

> [!NOTE]
> The application uses a decoupled service abstraction layer (`authMockService`, `projectMockService`, `boardMockService`, `taskMockService`) with local browser storage persistence. Backend REST/GraphQL API integration will occur in **Milestone 10**.
