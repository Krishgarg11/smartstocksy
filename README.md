# SmartStocksy

SmartStocksy is a MERN inventory management application with authentication, products, categories, stock movements, suppliers, purchase orders, customers, sales orders, alerts, dashboards, and reports.

## Local setup

Prerequisites: Node.js 20+, MongoDB (local or Atlas), and npm.

1. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. Create `backend/.env` from `backend/.env.example`. Set `MONGODB_URI` and a long random `JWT_SECRET`; use `FRONTEND_URL=http://localhost:5173` locally.
3. Create `frontend/.env` from `frontend/.env.example` and set `VITE_API_URL=http://localhost:5000/api`.
4. Start the API and frontend in separate terminals:
   ```bash
   cd backend && npm start
   cd frontend && npm run dev
   ```
5. Open `http://localhost:5173`.

Run verification commands with `cd backend && npm test` and `cd frontend && npm run build`.

## Deployment

### MongoDB Atlas

Create a cluster and database user, allow the deployment service's network access, and use the generated `mongodb+srv://...` connection string as `MONGODB_URI`. Never commit credentials.

### Render (backend)

Create a Web Service from this repository with root directory `backend`, build command `npm install`, and start command `npm start`. Configure `PORT` (Render may provide it), `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `FRONTEND_URL` using the deployed frontend URL placeholder: `<VERCEL_FRONTEND_URL>`.

### Vercel (frontend)

Import the repository, set root directory to `frontend`, framework to Vite, and build command `npm run build`. Set `VITE_API_URL` to the deployed Render API URL plus `/api`: `<RENDER_API_URL>/api`.

Replace all placeholders with the real deployment URLs after both services are created. Keep `.env` files and secrets out of Git.
