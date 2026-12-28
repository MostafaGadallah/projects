# Production-Oriented Full-Stack E-Commerce Platform

A production-grade, full-stack E-Commerce platform built with a modern React + TypeScript frontend, Express REST API, Prisma ORM, and atomic server-side business logic.

---

## 1. Project Description
This project is a full-featured, enterprise-ready E-commerce application featuring two distinct operational portals:
- **Customer Portal**: Product browsing, category filtering, search, pagination, product details, cart management, simulated checkout, order history with itemized receipts, and customer product reviews.
- **Admin Portal**: Advanced real-time analytics dashboard (gross revenue, order status distribution, top selling products, sales trends with interactive charts, average order value, date range filtering), product CRUD with modal forms, category taxonomy management, and order status fulfillment.

---

## Quick start

```bash
npm run setup     # installs both apps, creates the server .env, pushes the schema, seeds 15 products
npm run dev:all   # API on :5107 and storefront on :3107, one terminal
```

Seeded accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ecommerce.com` | `Admin123!` |
| Customer | `customer@ecommerce.com` | `Customer123!` |

The database is SQLite by default (`ecommerce-server/prisma/dev.db`), so no database server is needed. Point `DATABASE_URL` at Postgres in `ecommerce-server/.env` to use Postgres instead.

---

## 2. Architecture & Design Principles

```
React (Vite + TS)
   ↓ Axios Interceptors
Express REST API (TypeScript)
   ↓ RBAC & Zod Validation
Services (Analytics, Storage, Notification, Order)
   ↓ Prisma ORM
PostgreSQL / SQLite Database
```

- **Server-Side Total Calculation**: Order totals are calculated server-side inside atomic transactions to prevent price manipulation.
- **Stock Reservation & Transaction Isolation**: Inventory availability is verified and stock is decremented inside a database transaction (`prisma.$transaction`).
- **Role-Based Access Control (RBAC)**: Enforced via `requireAuth` and `requireRole('ADMIN')` middleware.
- **Abstracted External Services**: Clean OOP abstractions for Image Storage (`StorageService`) and Email Notifications (`NotificationService`), ready for Cloudinary/S3 and SendGrid/SMTP in production.
- **Database Query Indexing**: Database schema includes composite query indexes on high-throughput columns (`categoryId`, `price`, `userId`, `status`, `createdAt`, `productId`).

---

## 3. Core Features

### Customer Experience
- 🔐 **Authentication & Authorization**: Registration, login, JWT session persistence, profile management.
- 🛍️ **Catalog Browsing**: Real-time search, category filtering, price range filter, sorting (price low-high, high-low, newest, name), grid layout, and pagination.
- 📦 **Product Details & Reviews**: Stock status badge, quantity selector, customer rating breakdown, and review submission.
- 🛒 **Cart Management**: Server-synchronized cart, item quantity adjustment, and live subtotal calculations.
- 💳 **Simulated Checkout**: Server-calculated totals, inventory stock verification, atomic order creation, and cart cleanup.
- 📜 **Order Receipts**: Itemized order receipt details and real-time status badges.

### Admin Management & Advanced Analytics
- 📊 **Executive Overview Metrics**: Gross revenue, total order volume, customer count, active catalog count, and Average Order Value (AOV).
- 📈 **Interactive Sales Trend Chart**: SVG area chart displaying date-aggregated revenue and order counts over selectable time ranges (`7D`, `30D`, `90D`, `1Y`).
- 📊 **Order Status Distribution**: Visual progress bar breakdown of orders across lifecycle states (`PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
- 🏆 **Top-Selling Products**: Ranked breakdown of best-selling products by units sold, total revenue generated, and order frequency.
- 🏷️ **Category Taxonomy**: Create, edit, and delete store categories.
- 📦 **Product Management**: Full product CRUD with image validation and inventory tracking.
- 📋 **Order Fulfillment**: Track customer orders and update status.

---

## 4. Technology Stack

### Frontend (`ecommerce-app`)
- **Framework**: React 18 / 19 + Vite + TypeScript
- **Routing**: React Router v6 / v7
- **Forms & Validation**: React Hook Form + Zod (`@hookform/resolvers`)
- **HTTP Client**: Axios with centralized request/response interceptors
- **Icons**: Lucide React
- **Styling**: Custom CSS Token Design System (Vanilla CSS with CSS Variables)

### Backend (`ecommerce-server`)
- **Runtime**: Node.js + Express + TypeScript
- **ORM & Database**: Prisma ORM with SQLite / PostgreSQL
- **Security**: JWT (`jsonwebtoken`), `bcrypt`, `cors`, `helmet`
- **Validation & Error Handling**: Zod schemas, custom `ApiError`, centralized error middleware
- **Logging**: Morgan HTTP logger

---

## 5. Architectural Services & Abstractions

### Image Storage Architecture (`StorageService`)
- Implemented via an abstract `StorageService` interface with a `DevelopmentStorageService` default implementation for local image URL validation, format checks (`.png`, `.jpeg`, `.jpg`, `.webp`, `.svg`), and size bounds (max 5MB).
- **Production Storage Adapters**:
  - **Cloudinary**: Integrates via `cloudinary.v2.uploader.upload_stream` for automatic image transformation and CDN delivery.
  - **AWS S3**: Integrates via `@aws-sdk/client-s3` (`PutObjectCommand`) for secure bucket uploads.

### Notification Architecture (`NotificationService`)
- Implemented via an abstract `NotificationService` interface with a `DevelopmentNotificationService` default adapter that logs formatted order confirmation emails to stdout upon checkout completion.
- **Production Email Adapters**:
  - **SendGrid**: Integrates via `@sendgrid/mail` using transactional email templates.
  - **Nodemailer (SMTP / AWS SES)**: Integrates via standard SMTP transport.

---

## 6. Folder Structure

```
ecommerce/
├── ecommerce-app/                # React + Vite Frontend
│   ├── src/
│   │   ├── components/           # Reusable UI components
│   │   │   ├── admin/            # RevenueChart, OrderStatusChart, TopProductsTable
│   │   │   ├── common/           # LoadingSpinner, ErrorMessage, EmptyState, Badge, Modal
│   │   │   ├── layout/           # Navbar, Footer
│   │   │   └── products/         # ProductCard
│   │   ├── context/              # AuthContext, CartContext
│   │   ├── layouts/              # MainLayout, AdminLayout
│   │   ├── pages/                # Pages by domain
│   │   │   ├── admin/            # AdminDashboardPage, AdminProducts, AdminCategories, AdminOrders
│   │   │   ├── auth/             # LoginPage, RegisterPage
│   │   │   ├── cart/             # CartPage
│   │   │   ├── checkout/         # CheckoutPage
│   │   │   ├── home/             # HomePage
│   │   │   ├── orders/           # OrdersPage, OrderDetailPage
│   │   │   ├── products/         # ProductsPage, ProductDetailPage
│   │   │   └── profile/          # ProfilePage
│   │   ├── routes/               # ProtectedRoute, AdminRoute
│   │   ├── services/             # Axios API client services (auth, product, category, cart, order, review, analytics)
│   │   ├── types/                # TypeScript interface definitions
│   │   ├── utils/                # Currency & date formatters
│   │   ├── App.tsx               # App routing configuration
│   │   └── index.css             # Global CSS design tokens
│   ├── package.json
│   └── vite.config.ts
│
├── ecommerce-server/             # Express Node.js Backend
│   ├── prisma/
│   │   ├── schema.prisma         # Prisma data models, relations & index annotations
│   │   └── seed.ts               # Database seeder
│   ├── src/
│   │   ├── config/               # Zod env validator & Prisma client
│   │   ├── controllers/          # Express route handlers
│   │   ├── middleware/           # auth, error, and validation middleware
│   │   ├── routes/               # API route definitions
│   │   ├── services/             # AnalyticsService, StorageService, NotificationService, OrderService, etc.
│   │   ├── types/                # Backend TypeScript types
│   │   ├── utils/                # ApiError & asyncHandler helpers
│   │   ├── validators/           # Zod payload validation schemas
│   │   ├── app.ts                # Express app setup
│   │   └── server.ts             # Server entry point
│   ├── .env                      # Environment variables
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

---

## 7. Installation & Setup

### Prerequisites
- **Node.js**: 20 or newer (`engines` in every `package.json` enforces it)
- **npm**: v9+ or v10+

### Step 1: Install Server Dependencies & Seed Database
```bash
cd ecommerce-server
npm install
npm run prisma:push    # optional: npm run dev does this
npm run seed
```

### Step 2: Install Frontend Dependencies
```bash
cd ../ecommerce-app
npm install
```

---

## 8. Environment Variables

### Backend Configuration (`ecommerce-server/.env`)
```env
PORT=5107
DATABASE_URL="file:./dev.db"
JWT_SECRET="production-super-secret-jwt-key-2026-ecommerce"
CLIENT_URL="http://localhost:3107"
NODE_ENV="development"
```

---

## 9. Development Commands

### Start Backend Server
```bash
cd ecommerce-server
npm run dev
```
*Backend API runs at: `http://localhost:5107`*  
*Health Check: `http://localhost:5107/api/health`*

### Run the tests
```bash
cd ecommerce-server
npm test
```
75 tests in 5 files, on a separate `prisma/test.db`, no server or `.env` needed.
`tests/checkout-stock.test.ts` covers the last unit of a product: checkout takes
the stock inside the transaction with a conditional update, so a cart that was
filled before the unit sold is refused instead of creating a second order and
pushing the stock below zero.

`tests/order-cancellation.test.ts` covers the cancellation rule: stock comes back
when an order that has not shipped is cancelled, a shipped order cannot be
cancelled at all and its stock is left alone, and a second cancellation is
refused.

`tests/analytics-timezone.test.ts` covers the revenue chart's days: the shop
keeps its own calendar (Africa/Cairo unless `SHOP_TIMEZONE` says otherwise), so an
order placed at 22:30 UTC, which is already tomorrow in Cairo, lands on tomorrow's
column instead of yesterday's, and a 7-day range returns exactly seven days ending
today.

`tests/api.test.ts` covers auth, the public listing, product creation and the
checkout path including stock rejection. `tests/coverage.test.ts` covers the
rest: the cart lifecycle (add, update quantity, zero rejected, remove, clear),
product sorting and price/category filters, admin-only product edits, category
creation and slug validation, reviews (create, rating range, someone else's
review refused, author edit and delete), the admin order status transition with
an invalid status rejected, order access control, all four analytics endpoints
for an admin and a 403 for a customer, and the 404 shape. It also pins the stock edges: adding more than the stock on
hand and adding an out-of-stock product are both refused, the listing reports
pagination metadata, search matches part of a name, a weak password is rejected
at registration, and a deleted product disappears from the listing. It closes
with cart isolation between two customers, an admin reading a customer order
and an unknown order answering 404, and an update of an unknown product
answering 404. The last group reads a product by slug and checks the average
rating it reports, and 404s an unknown slug. It also pins two deletion
rules: a category that still holds products is refused with 409 instead of
silently taking its products with it, and a product that appears in a past
order is refused with 409 instead of failing at the database. Query filters are
checked too: a non-numeric or negative price answers 400 instead of reaching
Prisma as NaN, and an out-of-range page returns an empty list. Order status rules are pinned too:
cancelling returns the reserved stock, and a cancelled or delivered order cannot
change status again. Email handling is pinned too: the same address in a
different case is one account, so a duplicate registration is refused and the
login still works.

### Start Frontend Application
```bash
cd ecommerce-app
npm run dev
```
*Frontend runs at: `http://localhost:3107`*

---

## 10. Seed Credentials

| Role | Email | Password | Access Level |
|---|---|---|---|
| **Admin** | `admin@ecommerce.com` | `Admin123!` | Full Admin Console & Store |
| **Customer** | `customer@ecommerce.com` | `Customer123!` | Customer Browsing & Orders |

---

## Deletion rules

Deleting a category that still has products answers `409` with the product count;
move or delete the products first. Deleting a product that appears in a past
order answers `409` as well, because the order history has to survive; set its
stock to `0` to stop selling it. Both used to fail differently (a silent cascade
and a 500), which the test suite now guards.

## 11. API Overview

### Auth Endpoints
- `POST /api/auth/register` — Register customer account
- `POST /api/auth/login` — Login & receive JWT bearer token
- `GET /api/auth/me` — Get current user profile (Auth required)

### Analytics Endpoints (Admin Only)
- `GET /api/admin/analytics/overview` — Executive KPIs (Revenue, Orders, Customers, Products, AOV)
- `GET /api/admin/analytics/revenue?range=7d|30d|90d|1y` — Sales trend aggregation
- `GET /api/admin/analytics/top-products?limit=5` — Best-selling products
- `GET /api/admin/analytics/order-status` — Order status distribution

### Category Endpoints
- `GET /api/categories` — List all categories
- `GET /api/categories/:id` — Get single category
- `POST /api/categories` — Create category (Admin required)
- `PATCH /api/categories/:id` — Update category (Admin required)
- `DELETE /api/categories/:id` — Delete category (Admin required)

### Product Endpoints
- `GET /api/products` — Catalog list (supports `page`, `limit`, `search`, `category`, `sortBy`)
- `GET /api/products/:id` — Get product details & ratings
- `POST /api/products` — Create product (Admin required)
- `PATCH /api/products/:id` — Update product (Admin required)
- `DELETE /api/products/:id` — Delete product (Admin required)

### Cart Endpoints
- `GET /api/cart` — Fetch active cart & computed subtotal
- `POST /api/cart/items` — Add item to cart
- `PATCH /api/cart/items/:id` — Update item quantity
- `DELETE /api/cart/items/:id` — Remove item from cart
- `DELETE /api/cart` — Clear entire cart

### Order Endpoints
- `POST /api/orders` — Complete atomic checkout transaction
- `GET /api/orders` — Customer order history
- `GET /api/orders/:id` — Itemized order receipt
- `GET /api/orders/admin/all` — Admin view all orders
- `PATCH /api/orders/admin/:id/status` — Admin update order status

### Review Endpoints
- `GET /api/products/:productId/reviews` — Get product reviews
- `POST /api/products/:productId/reviews` — Post review (Auth required)
- `PATCH /api/reviews/:id` — Edit review (Owner only)
- `DELETE /api/reviews/:id` — Delete review (Owner or Admin)

---

## 12. Verification & Testing

To verify the project build and end-to-end integration:
```bash
# Verify backend TypeScript compilation
cd ecommerce-server
npx tsc --noEmit

# Run the backend test suite (5 files, 75 tests)
npm test

# Verify frontend production bundle build
cd ../ecommerce-app
npm run build
```
