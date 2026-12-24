# SmartStocksy

SmartStocksy is a full-stack MERN inventory management and operations command center built for small-to-medium teams. It unifies product catalogs, category organization, atomic stock movements, supplier replenishment, customer sales fulfilment, low-stock alerts, and CSV business reporting inside a dark-first SaaS interface.

## Main Features

- **Command Center Dashboard**: Animated KPI cards, category distribution bars, animated Stock Health donut chart, top products by stock, low-stock previews, and recent ledger activity.
- **Product & Category Management**: Full CRUD, search, category filtering, stock status filtering (`inStock`, `low`, `out`), pagination, and duplicate SKU protection.
- **Atomic Stock Engine**: Stock IN and Stock OUT adjustments with integer validation, negative-stock prevention, and a filterable transaction history ledger.
- **Suppliers & Purchase Orders**: Vendor directory and PO lifecycle (`DRAFT` -> `ORDERED` -> `PARTIALLY_RECEIVED` / `RECEIVED` / `CANCELLED`) with automatic stock-in updates on receipt.
- **Customers & Sales Orders**: Customer directory and sales order lifecycle (`DRAFT` -> `CONFIRMED` -> `PARTIALLY_FULFILLED` / `FULFILLED` / `CANCELLED`) with automatic stock deductions.
- **Low-Stock Alerts & Reports**: Real-time low-stock and out-of-stock monitoring, date-filtered valuation/sales/purchase reports in Indian Rupees (`₹` / `en-IN`), and one-click CSV exports.
- **Authentication, RBAC & Onboarding**: JWT authentication, `user` and `admin` roles, idempotent admin setup, browser password-manager support, and an interactive first-time user onboarding tour.

## Technology Stack

- **Frontend**: React 18, Vite 6, React Router 7, Tailwind CSS 3, Axios, Lucide React
- **Backend**: Node.js 20+, Express 4, Mongoose 8, express-validator, jsonwebtoken, bcryptjs, cors, dotenv
- **Database**: MongoDB / MongoDB Atlas
- **Testing**: Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server`

## Architecture & Folder Structure

```text
smartstocksy/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loading and validation
│   │   ├── controllers/     # Route handlers (auth, admin, inventory, orders, reports)
│   │   ├── middleware/      # JWT auth, requireAdmin, ownership checks, validation, errors
│   │   ├── models/          # Mongoose schemas (User, Product, Category, Orders, etc.)
│   │   ├── routes/          # Express API routers
│   │   ├── scripts/         # CLI utilities (idempotent createAdmin script)
│   │   ├── utils/           # JWT helpers and admin setup logic
│   │   ├── app.js           # Express app & CORS configuration
│   │   └── server.js        # MongoDB connection & HTTP server startup
│   ├── test/                # Automated API & model test suites
│   └── .env.example         # Backend environment template (placeholders only)
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI primitives & OnboardingTour
│   │   ├── api.js           # Axios instance with Bearer token interceptor
│   │   ├── App.jsx          # Router, Shell, Auth forms, and module pages
│   │   ├── Dashboard.jsx    # Analytics command center
│   │   ├── Landing.jsx      # Public product landing page
│   │   ├── Reports.jsx      # Reports & CSV export module
│   │   └── styles.css       # Dark-only design system & <dialog> modal styles
│   ├── vercel.json          # SPA rewrite rules for client-side routing on Vercel
│   └── .env.example         # Frontend environment template
└── README.md
```

## Prerequisites

- Node.js 20+ and npm
- A MongoDB instance (local MongoDB or MongoDB Atlas free cluster)

## Local Installation & Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/Krishgarg11/smartstocksy.git
cd smartstocksy
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Backend Environment

Create `backend/.env` from `backend/.env.example` and replace the placeholders:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

### 3. Configure Frontend Environment

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. MongoDB Atlas Configuration

1. Create a cluster and database user in MongoDB Atlas.
2. Under **Network Access -> IP Access List**, allow your local IP (or `0.0.0.0/0` for cloud hosting).
3. Copy your `mongodb+srv://...` connection string into `backend/.env` as `MONGODB_URI`.
4. Never commit `.env` files or database credentials.

### 5. Run the Application Locally

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 (Backend API on http://localhost:5000)
cd backend && npm start

# Terminal 2 (Frontend Vite dev server on http://localhost:5173)
cd frontend && npm run dev
```

Open `http://localhost:5173` in your browser.

## Admin Account Setup

SmartStocksy supports `user` and `admin` roles. Public registration (`/api/auth/register`) always assigns the `user` role and ignores any client-supplied role.

To create or promote an admin account idempotently (without hardcoding credentials):

```bash
# Option A: Interactive CLI prompt
cd backend && npm run seed:admin

# Option B: Environment variables (PowerShell)
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="your_strong_password"
$env:ADMIN_NAME="Workspace Admin"
cd backend && npm run seed:admin
```

Re-running the command with the same email will not create duplicate accounts.

## API Overview

See [docs/API.md](docs/API.md) for the complete request/response and status-code reference.

| Prefix | Purpose | Auth |
| --- | --- | --- |
| `GET /api/health` | Service health check | Public |
| `/api/auth` | Register, login, profile (`/me`), logout | Public / Bearer JWT |
| `/api/products` | Product CRUD, search, filter, pagination | Bearer JWT |
| `/api/categories` | Category CRUD and product counts | Bearer JWT |
| `/api/stock` | Stock IN/OUT adjustments & transaction history | Bearer JWT |
| `/api/dashboard` | Summary KPIs, category/status/movement analytics | Bearer JWT |
| `/api/alerts` | Low-stock and out-of-stock product lists | Bearer JWT |
| `/api/suppliers` | Supplier directory CRUD | Bearer JWT |
| `/api/purchase-orders` | PO creation, status transitions, stock receiving | Bearer JWT |
| `/api/customers` | Customer directory CRUD | Bearer JWT |
| `/api/sales-orders` | Sales order creation, confirmation, fulfilment | Bearer JWT |
| `/api/reports` | Date-filtered business & valuation reports | Bearer JWT |
| `/api/admin` | Workspace overview & user list (`/overview`, `/users`) | Bearer JWT + `admin` role |

## Authentication & Security

- **Password Hashing**: Passwords are hashed with `bcryptjs` (salt rounds: `12`) via Mongoose pre-save hooks and excluded from queries by default (`select: false`).
- **JWT & Authorization**: Protected routes require `Authorization: Bearer <token>`. Resource queries and mutations enforce per-user ownership isolation (`req.userId`), and `/api/admin/*` routes enforce `requireAdmin` (`403` for non-admin users).
- **Browser Password Manager Support**: Login uses `autoComplete="username"` and `autoComplete="current-password"`; registration uses `autoComplete="name"`, `autoComplete="email"`, and `autoComplete="new-password"`. Plaintext passwords are never stored in `localStorage` or `sessionStorage`.

## Testing & Build Verification

```bash
# Run full backend test suite (uses mongodb-memory-server)
cd backend && npm test

# Build frontend for production
cd frontend && npm run build
```

## Screenshots

> Add verified screenshots of the deployed or local UI (Landing page, Dashboard, Products, Reports) to `docs/screenshots/` and link them here once captured.

## Deployment

- **MongoDB Atlas**: Allow `0.0.0.0/0` (or Render's outbound IPs) in **Network Access**.
- **Render (Backend Web Service)**:
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Health Check Path: `/api/health`
  - Environment Variables: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL=<VERCEL_FRONTEND_URL>`
- **Vercel (Frontend)**:
  - Root Directory: `frontend`
  - Framework Preset: `Vite`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - SPA Routing: Configured via `frontend/vercel.json`
  - Environment Variable: `VITE_API_URL=<RENDER_API_URL>/api`

**Live Deployment URLs**:
- Frontend: `<VERCEL_FRONTEND_URL>`
- Backend API: `<RENDER_API_URL>`

## GitHub Repository

- Repository: [https://github.com/Krishgarg11/smartstocksy](https://github.com/Krishgarg11/smartstocksy)

## Future Improvements

- Admin management UI for inspecting workspace-wide metrics and user roles.
- Barcode / QR scanning support for rapid Stock IN and Stock OUT operations.
- Automated email or webhook notifications for critical low-stock thresholds.
- Multi-warehouse stock location tracking.
