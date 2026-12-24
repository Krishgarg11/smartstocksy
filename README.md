# SmartStocksy

**Smarter Inventory. Better Decisions.**

[![Live Demo](https://img.shields.io/badge/Live%20Website-Vercel-black?logo=vercel)](https://smartstocksy.vercel.app/)
[![Backend API](https://img.shields.io/badge/Backend%20API-Render-46E3B7?logo=render)](https://smartstocksy-backend.onrender.com/api/health)
[![GitHub](https://img.shields.io/badge/Repository-GitHub-181717?logo=github)](https://github.com/Krishgarg11/smartstocksy)

SmartStocksy is a full-stack MERN inventory management and operations command center built for small and medium businesses. It brings products, categories, atomic stock movements, suppliers, purchase orders, customer sales orders, low-stock alerts, role-based administration, and INR (`₹`) business reporting together in a dark-mode SaaS workspace.

---

## Live Deployment & Repository

- **Live Website (Frontend)**: [https://smartstocksy.vercel.app/](https://smartstocksy.vercel.app/)
- **Backend API**: [https://smartstocksy-backend.onrender.com](https://smartstocksy-backend.onrender.com) (`GET /api/health`)
- **GitHub Repository**: [https://github.com/Krishgarg11/smartstocksy](https://github.com/Krishgarg11/smartstocksy)
- **College Submission Document**: [docs/COLLEGE_SUBMISSION.md](docs/COLLEGE_SUBMISSION.md)
- **REST API Reference**: [docs/API.md](docs/API.md)

---

## Problem Statement

Growing retail, warehouse, and distribution teams often rely on fragmented spreadsheets to manage stock levels, supplier deliveries, and customer orders. This leads to inaccurate inventory counts, accidental overselling, missed reorder thresholds, and zero audit visibility into stock changes.

## Project Objectives

- Provide a centralized, authenticated inventory workspace with strict per-user data isolation.
- Enforce atomic Stock IN and Stock OUT operations that prevent negative stock and record every movement.
- Connect supplier Purchase Orders and customer Sales Orders directly to live inventory quantities.
- Deliver real-time analytics, Stock Health monitoring, low-stock alerts, and CSV exports in Indian Rupees (`₹` / `en-IN`).
- Support role-based access control (`user` and `admin`) with an Admin Dashboard, User Management directory, and active-user tracking.

---

## Complete Feature List

- **Command Center Dashboard**: Time-aware personalized greeting (`Good morning/afternoon/evening, [First Name]!`), animated count-up KPI cards, category distribution bars, animated Stock Health SVG donut chart, top products by stock, low-stock preview, and recent ledger activity.
- **Interactive 10-Step Onboarding Walkthrough**: Spotlight-guided product tour covering Dashboard, Products, Categories, Stock Management, Transactions, Suppliers, Purchase Orders, Customers, Sales Orders, and Reports, with Skip/Back/Next/Finish, keyboard navigation, per-user persistence, and **Help / Restart Tour**.
- **Products & Categories**: Full CRUD, search, category and stock-status filtering (`inStock`, `low`, `out`), pagination, duplicate SKU protection, and non-empty category deletion guards.
- **Stock Management & Transaction History**: Atomic Stock IN / Stock OUT adjustments with integer validation, negative-stock prevention, and a filterable/sortable audit ledger.
- **Suppliers & Purchase Orders**: Vendor directory and PO lifecycle (`DRAFT` → `ORDERED` → `PARTIALLY_RECEIVED` / `RECEIVED` / `CANCELLED`) with automatic stock-in updates on receipt.
- **Customers & Sales Orders**: Customer directory and sales order lifecycle (`DRAFT` → `CONFIRMED` → `PARTIALLY_FULFILLED` / `FULFILLED` / `CANCELLED`) with stock availability checks.
- **Low-Stock Alerts & Reports**: Proactive low-stock and out-of-stock alerts, date-filtered valuation/sales/purchase reports formatted in INR (`₹` / `en-IN`), and one-click CSV exports.
- **Admin Dashboard & User Management**: Admin-only KPIs (total, active, offline, admin, and normal users), searchable/filterable user directory, and 5-minute `lastSeenAt` heartbeat tracking.
- **Authentication & Password UX**: Show/hide password toggle, Remember email option, browser password-manager `autoComplete` attributes, and automatic `401` session-expiry cleanup.

---

## Technology Stack

- **Frontend**: React 18, Vite 6, React Router 7, Tailwind CSS 3, Axios, Lucide React
- **Backend**: Node.js 20+, Express 4, Mongoose 8, express-validator, jsonwebtoken, bcryptjs, cors, dotenv
- **Database**: MongoDB Atlas
- **Testing**: Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server`
- **Hosting**: Vercel (Frontend), Render (Backend), MongoDB Atlas (Database)

---

## System Architecture

```text
smartstocksy/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment validation & IPv4-first MongoDB connection (db.js, env.js)
│   │   ├── controllers/     # Route handlers (auth, admin, inventory, orders, reports)
│   │   ├── middleware/      # JWT auth, requireAdmin, ownership checks, security headers, rate limiter, errors
│   │   ├── models/          # Mongoose schemas (User, Product, Category, StockTransaction, Orders, etc.)
│   │   ├── routes/          # Express API routers
│   │   ├── scripts/         # CLI utilities (idempotent createAdmin.js)
│   │   ├── utils/           # JWT helpers & admin setup logic
│   │   ├── app.js           # Express app, CORS, security middleware & routes
│   │   └── server.js        # MongoDB connection & HTTP server startup
│   ├── test/                # Automated backend test suite (58 tests)
│   └── .env.example         # Backend environment template (placeholders only)
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI primitives, ErrorBoundary & 10-step OnboardingTour
│   │   ├── utils/           # INR currency formatter, greeting helpers & tour step definitions
│   │   ├── AdminPanel.jsx   # Admin Dashboard & User Management views
│   │   ├── api.js           # Axios client with Bearer token & 401 session-expiry interceptors
│   │   ├── App.jsx          # Router, Shell, Auth forms, and inventory/order modules
│   │   ├── Dashboard.jsx    # Analytics command center
│   │   ├── Landing.jsx      # Public product landing page
│   │   ├── Reports.jsx      # Reports & CSV export module
│   │   └── styles.css       # Dark-only design system & <dialog> modal styles
│   ├── test/                # Frontend unit tests (6 tests)
│   ├── vercel.json          # SPA rewrite rules for client-side routing on Vercel
│   └── .env.example         # Frontend environment template
├── docs/
│   ├── API.md               # Complete REST API reference
│   └── COLLEGE_SUBMISSION.md # BTech CSE project submission summary
└── README.md
```

---

## Local Installation & Setup

### Prerequisites
- Node.js 20+ and npm
- MongoDB (local instance or MongoDB Atlas cluster)

### 1. Clone and install dependencies

```bash
git clone https://github.com/Krishgarg11/smartstocksy.git
cd smartstocksy
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. MongoDB Atlas Setup
1. Create a MongoDB Atlas cluster and database user.
2. Under **Network Access → IP Access List**, allow your local IP (and `0.0.0.0/0` for Render deployment).
3. Set `MONGODB_URI` in `backend/.env` to your `mongodb+srv://...` URI. Never commit `.env` files or credentials.

### 4. Run locally

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend && npm start

# Terminal 2 — Frontend Dev Server (http://localhost:5173)
cd frontend && npm run dev
```

---

## Admin Account Creation

Public registration (`/api/auth/register`) always assigns `role: 'user'` and ignores any client-supplied role. To create or promote an admin account idempotently:

```bash
# Interactive CLI prompt
cd backend && npm run seed:admin

# Or via environment variables (PowerShell)
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="your_strong_password"
$env:ADMIN_NAME="Workspace Admin"
cd backend && npm run seed:admin
```

---

## Security Features

- **Password Hashing**: `bcryptjs` (12 salt rounds) with `select: false` on password fields.
- **Authorization & Isolation**: JWT Bearer authentication (`requireAuth`), per-user resource ownership (`assertOwnership`), and strict admin route protection (`requireAdmin`).
- **HTTP & Auth Hardening**: `x-powered-by` disabled, baseline security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-DNS-Prefetch-Control`, `Permissions-Policy`), JSON payload limit (`10kb`), and sliding-window rate limiting (`429`) on `/api/auth`.
- **Safe Client Auth**: Browser password-manager `autoComplete` support without storing plaintext passwords in `localStorage` or `sessionStorage`.

---

## Testing

```bash
# Backend test suite (58 tests using mongodb-memory-server & supertest)
cd backend && npm test

# Frontend unit tests (6 tests) and production build
cd frontend && npm test && npm run build
```

---

## Deployment Details

- **Frontend (Vercel)**: [https://smartstocksy.vercel.app/](https://smartstocksy.vercel.app/) — Root Directory `frontend`, Build Command `npm run build`, Output Directory `dist`, `VITE_API_URL=https://smartstocksy-backend.onrender.com/api`, SPA routing via `frontend/vercel.json`.
- **Backend (Render)**: [https://smartstocksy-backend.onrender.com](https://smartstocksy-backend.onrender.com) — Root Directory `backend`, Build Command `npm install`, Start Command `npm start`, Health Check `/api/health`, `FRONTEND_URL=https://smartstocksy.vercel.app`.
- **Database (MongoDB Atlas)**: Managed cluster connected over TLS (`mongodb+srv://`).

---

## Screenshots

Automated browser screenshot capture could not connect to Chrome DevTools (`DevToolsActivePort` unavailable), so no unverified screenshots were generated. You can capture live screenshots from [https://smartstocksy.vercel.app/](https://smartstocksy.vercel.app/) into `docs/screenshots/` organized by section:

- **Landing Page**: `docs/screenshots/landing-page.png`
- **Dashboard**: `docs/screenshots/dashboard.png`
- **Inventory Management**: `docs/screenshots/products.png`, `docs/screenshots/stock-management.png`
- **Orders Management**: `docs/screenshots/purchase-orders.png`, `docs/screenshots/sales-orders.png`
- **Reports & Analytics**: `docs/screenshots/reports.png`
- **Administration**: `docs/screenshots/admin-dashboard.png`, `docs/screenshots/user-management.png`

---

## Future Scope

- Barcode / QR code scanning for rapid Stock IN and Stock OUT updates.
- Multi-warehouse and bin-location inventory tracking.
- Automated email or webhook alerts for critical low-stock thresholds.
- End-to-end Playwright test suite integrated into CI/CD.

---

## Credits & Acknowledgements

- Built with the MERN stack (MongoDB Atlas, Express.js, React, Node.js), Tailwind CSS, Vite, and Lucide React.
- Deployed using Vercel, Render, and MongoDB Atlas.
