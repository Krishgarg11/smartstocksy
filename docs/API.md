# SmartStocksy API Reference

Base URL (local): `http://localhost:5000/api`

All protected endpoints require an `Authorization: Bearer <token>` header obtained from `/api/auth/register` or `/api/auth/login`.

## Error & Rate-Limit Responses

- `400 Bad Request`: Validation failure, Mongoose `CastError` (invalid ID), or malformed JSON body (`{ success: false, message, errors? }`).
- `401 Unauthorized`: Missing, invalid, or expired JWT.
- `403 Forbidden`: Authenticated user lacks ownership or `admin` role.
- `404 Not Found`: Resource or route does not exist.
- `409 Conflict`: Duplicate unique value (email, SKU, category name), insufficient stock, or invalid order state transition.
- `429 Too Many Requests`: Auth rate limit exceeded (`Retry-After` header included).

## Health

- `GET /api/health` — Public health check. Returns `{ success: true, message }`.

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a `user` account (`name`, `email`, `password` min 8 chars). Ignores client-supplied `role`. Returns `{ success, token, user }`. |
| `POST` | `/api/auth/login` | Public | Authenticate with `email` and `password`. Updates `lastSeenAt` and returns `{ success, token, user }`. |
| `GET` | `/api/auth/me` | Bearer | Return the authenticated user's safe profile (`id`, `name`, `email`, `role`, `lastSeenAt`, `createdAt`). |
| `POST` | `/api/auth/heartbeat` | Bearer | Update `lastSeenAt` (throttled to at most once every 60 seconds per user). |
| `POST` | `/api/auth/logout` | Bearer | Clear `lastSeenAt` (marks user offline immediately) and return `{ success: true }`. |

## Products (`/api/products`)

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/products` | `q`, `category`, `stockStatus` (`inStock`/`low`/`out`), `page`, `limit`, `sortBy`, `order` | List user-owned products with pagination. |
| `GET` | `/api/products/:id` | — | Get a single product by ID. |
| `POST` | `/api/products` | `name`, `SKU`, `purchasePrice`, `sellingPrice`, `stock`, `minStockLevel`, `category?`, `supplier?`, `description?` | Create a product (SKU normalized to uppercase). |
| `PUT` | `/api/products/:id` | Same as POST | Update a product. |
| `DELETE` | `/api/products/:id` | — | Delete a product. |

## Categories (`/api/categories`)

- `GET /api/categories` — List user categories with `productCount`.
- `POST /api/categories` — Create category (`name`, `description?`).
- `PUT /api/categories/:id` — Update category.
- `DELETE /api/categories/:id` — Delete category (blocked with `409` if products still reference it).

## Stock & Transactions (`/api/stock`)

- `POST /api/stock/in` — Add positive integer `quantity` for `productId` with optional `notes`.
- `POST /api/stock/out` — Deduct positive integer `quantity` for `productId` (rejects with `409` if insufficient stock).
- `GET /api/stock/transactions` — List stock movements (`q`, `type`, `productId`, `from`, `to`, `page`, `limit`, `sortBy`, `order`).

## Dashboard, Alerts & Reports

- `GET /api/dashboard` — Returns `summary`, `analytics` (`categoryDistribution`, `stockStatusDistribution`, `movementSummary`), and `recentActivity`.
- `GET /api/alerts` — Returns `{ lowStock, outOfStock, counts }`.
- `GET /api/reports` — Returns valuation, sales, purchase, category, and movement summaries filtered by `from`, `to`, `type`.

## Suppliers, Purchase Orders, Customers & Sales Orders

- **Suppliers**: `GET/POST /api/suppliers`, `GET/PUT/DELETE /api/suppliers/:id` (`q`, `page`, `limit`).
- **Purchase Orders**: `GET/POST /api/purchase-orders`, `GET/PUT /api/purchase-orders/:id`, `PATCH /api/purchase-orders/:id/status`, `POST /api/purchase-orders/:id/receive`.
- **Customers**: `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/:id` (`q`, `page`, `limit`).
- **Sales Orders**: `GET/POST /api/sales-orders`, `GET/PUT /api/sales-orders/:id`, `PATCH /api/sales-orders/:id/status`, `POST /api/sales-orders/:id/fulfill`.

## Admin (`/api/admin`, requires `role === 'admin'`)

| Method | Endpoint | Query | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/overview` | — | Returns `totalUsers`, `activeUsers` (5-min window), `offlineUsers`, `admins`, `normalUsers`, and catalog counts. |
| `GET` | `/api/admin/users` | `q`, `role` (`admin`/`user`), `status` (`online`/`offline`), `page`, `limit` | Paginated user directory with `isOnline` status (never exposes passwords). |
