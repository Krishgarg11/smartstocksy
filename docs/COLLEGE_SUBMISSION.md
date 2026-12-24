# SmartStocksy — Project Submission Document

**Tagline:** Smarter Inventory. Better Decisions.  
**Live Website:** [https://smartstocksy.vercel.app/](https://smartstocksy.vercel.app/)  
**Backend API:** [https://smartstocksy-backend.onrender.com](https://smartstocksy-backend.onrender.com)  
**GitHub Repository:** [https://github.com/Krishgarg11/smartstocksy](https://github.com/Krishgarg11/smartstocksy)

---

## 1. Project Description

SmartStocksy is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) inventory management and operations platform designed for small and medium businesses. It consolidates product catalog management, category organization, atomic stock movement tracking, supplier purchase orders, customer sales orders, low-stock alerts, role-based administration, and CSV business reporting into a unified dark-mode web application.

## 2. Problem Statement

Many growing retail and distribution teams rely on disconnected spreadsheets or manual logs to track inventory, supplier deliveries, and customer orders. This fragmentation leads to:
- Inaccurate stock counts and accidental overselling.
- Delayed visibility into low-stock or out-of-stock SKUs.
- Lack of an audit trail showing who adjusted inventory and why.
- Time-consuming manual compilation of valuation, sales, and purchase reports.

## 3. Objectives

1. Provide a centralized, authenticated inventory workspace with strict per-user data isolation.
2. Enforce atomic, validated Stock IN and Stock OUT operations that prevent negative stock balances and record an immutable transaction ledger.
3. Connect procurement (Suppliers & Purchase Orders) and fulfilment (Customers & Sales Orders) directly to live product stock levels.
4. Surface real-time operational analytics, stock health ratios, and proactive low-stock/out-of-stock alerts.
5. Support role-based access control (`user` and `admin`) with an Admin Dashboard, User Management directory, and lightweight active-user tracking.
6. Deliver a responsive, accessible user interface with an interactive 10-step onboarding walkthrough and Indian Rupee (`₹` / `en-IN`) formatting.

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 7, Tailwind CSS 3, Axios, Lucide React |
| **Backend** | Node.js 20+, Express 4, Mongoose 8, express-validator, jsonwebtoken, bcryptjs, cors, dotenv |
| **Database** | MongoDB Atlas |
| **Testing** | Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server` |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

## 5. Major Modules

1. **Authentication & Security**: User registration, login, JWT Bearer authentication, `bcryptjs` password hashing, baseline security headers, and rate limiting.
2. **Dashboard Command Center**: Time-aware personalized greeting, animated KPI cards, category distribution bars, Stock Health SVG donut chart, top products by stock, low-stock preview, and recent transactions.
3. **Products & Categories**: Full CRUD, search, category/stock-status filtering, pagination, duplicate SKU protection, and category deletion guards.
4. **Stock Management & Transaction History**: Stock IN/OUT adjustments with integer validation and a filterable, sortable audit ledger.
5. **Suppliers & Purchase Orders**: Vendor directory and PO workflow (`DRAFT` → `ORDERED` → `PARTIALLY_RECEIVED` / `RECEIVED` / `CANCELLED`) with automatic stock-in updates.
6. **Customers & Sales Orders**: Customer directory and sales order workflow (`DRAFT` → `CONFIRMED` → `PARTIALLY_FULFILLED` / `FULFILLED` / `CANCELLED`) with stock availability checks.
7. **Low-Stock Alerts & Reports**: Automated low-stock/out-of-stock detection, date-filtered valuation/sales/purchase reports in INR (`₹`), and CSV exports.
8. **Admin Dashboard & User Management**: Admin-only KPIs (total, active, offline, admin, and normal users), searchable/filterable user directory, and 5-minute `lastSeenAt` heartbeat tracking.
9. **Interactive Onboarding Walkthrough**: 10-step spotlight product tour guiding new users across all major modules.

## 6. System Architecture

```text
[ React SPA (Vercel) ]
         │  HTTPS + Bearer JWT (VITE_API_URL)
         ▼
[ Express REST API (Render) ]
   ├── Security Headers, CORS, JSON Limit (10kb), Auth Rate Limiter
   ├── Route Validation (express-validator) & Error Handler
   ├── Auth & RBAC Middleware (requireAuth, requireAdmin, assertOwnership)
   └── Mongoose ODM (IPv4-first connection)
         │  TLS (mongodb+srv)
         ▼
[ MongoDB Atlas Cluster ]
```

## 7. Database Overview

The MongoDB database models 8 core collections via Mongoose schemas:
- `User`: Name, unique lowercase email, `bcryptjs`-hashed password (`select: false`), `role` (`user` | `admin`), `lastSeenAt`.
- `Category`: User-scoped category name and description.
- `Product`: User-scoped SKU (unique per user), name, category reference, purchase/selling prices, `stock`, `minStockLevel`, and supplier name.
- `StockTransaction`: Audit record linking user, product, `type` (`IN` | `OUT`), `quantity`, `previousStock`, `updatedStock`, and `notes`.
- `Supplier` & `Customer`: User-scoped vendor and buyer contact records.
- `PurchaseOrder` & `SalesOrder`: User-scoped multi-line order documents with status state machines and received/fulfilled quantity tracking.

## 8. Security Implementation

- **Password Security**: Passwords are hashed with `bcryptjs` (12 salt rounds) and excluded from default queries (`select: false`).
- **Role-Based Access Control**: Public registration always assigns `role: 'user'` and ignores any client-supplied role. Admin accounts are provisioned idempotently via `npm run seed:admin` using environment variables or interactive CLI input.
- **Authorization & Isolation**: Every inventory/order query and mutation enforces `user: req.userId` ownership isolation; `/api/admin/*` routes enforce `requireAdmin` (`403` for non-admin users).
- **HTTP Hardening**: `x-powered-by` is disabled; `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `X-DNS-Prefetch-Control`, and `Permissions-Policy` headers are applied; `/api/auth` is protected by a sliding-window rate limiter (`429`).
- **Client Session Hygiene**: Browser password-manager `autoComplete` attributes are configured without storing plaintext passwords; expired `401` sessions clear local storage and redirect to `/login`.

## 9. Deployment Architecture

- **Frontend (Vercel)**: Deployed from `frontend/` with Vite (`npm run build` → `dist/`), `frontend/vercel.json` SPA rewrites, and `VITE_API_URL` pointing to the Render API.
- **Backend (Render)**: Deployed from `backend/` (`npm install`, `npm start`), listening on `process.env.PORT`, health-checked at `/api/health`, with `CORS` restricted to `FRONTEND_URL`.
- **Database (MongoDB Atlas)**: Cloud-hosted MongoDB cluster connected over `mongodb+srv://` TLS with IP Access List rules.

## 10. Testing Summary

- **Backend Automated Suite (`cd backend && npm test`)**: 58 tests covering authentication, RBAC & admin setup, heartbeat tracking, products, categories, stock IN/OUT concurrency & rollback, transaction history, dashboard analytics, alerts, suppliers, purchase orders, customers, sales orders, reports, security headers/rate limiting, and error handling.
- **Frontend Unit Tests (`cd frontend && npm test`)**: 6 tests covering INR (`en-IN`) currency formatting, personalized greeting helpers, and onboarding tour step integrity.
- **Frontend Production Build (`cd frontend && npm run build`)**: Verified clean Vite production bundle generation.

## 11. Future Scope

- Barcode / QR code scanning for rapid Stock IN and Stock OUT workflows.
- Multi-warehouse / bin-location inventory tracking.
- Automated email or webhook notifications when products fall below `minStockLevel`.
- End-to-end browser test suite (Playwright) in CI/CD.
