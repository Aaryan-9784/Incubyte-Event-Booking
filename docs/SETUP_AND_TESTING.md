# Environment, Development & Testing Setup

## 1. Prerequisites

- **Node.js**: v24.x (verified on v24.19.0)
- **npm**: v11.x (verified on 11.17.0)
- **Git**: v2.x
- **PostgreSQL Database**: Managed Supabase PostgreSQL project (with an isolated database or dedicated schema for automated integration tests)

---

## 2. Environment Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` (never commit `.env` files to Git):

```bash
cp backend/.env.example backend/.env
```

Required variables:
- `DATABASE_URL`: Supabase Transaction Pooler URL (port `6543`, include `?pgbouncer=true&sslmode=require`).
- `DIRECT_URL`: Supabase Direct connection URL (port `5432`, `?sslmode=require`) for Prisma migrations.
- `JWT_SECRET`: Strong random secret (minimum 32 characters).
- `JWT_EXPIRES_IN`: Access token lifetime (e.g. `1d`).
- `PORT`: Backend HTTP port (default `5000`).
- `NODE_ENV`: `development` | `test` | `production`.
- `FRONTEND_URL`: Allowed CORS origin (e.g. `http://localhost:5173`).

### Backend Test Environment (`backend/.env.test`)
Copy `backend/.env.test.example` to `backend/.env.test`:

```bash
cp backend/.env.test.example backend/.env.test
```

Set `TEST_DATABASE_URL`, `DATABASE_URL`, and `DIRECT_URL` inside `backend/.env.test` to an **isolated test database or dedicated test schema** (for example, `?schema=event_booking_test`) so automated test cleanup never affects development or production data.

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

```bash
cp frontend/.env.example frontend/.env
```

- `VITE_API_BASE_URL`: Express API base URL (e.g. `http://localhost:5000/api`).

---

## 3. Installation & Database Migration

### Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma validate
```

Once `backend/.env` has valid Supabase credentials:
```bash
npx prisma migrate dev --name init_core_schema
```

### Frontend
```bash
cd frontend
npm install
```

---

## 4. Running Locally

Start the backend API in development mode:
```bash
cd backend
npm run dev
```

Start the frontend Vite development server:
```bash
cd frontend
npm run dev
```

---

## 5. Automated Testing & Quality Checks

### Backend
```bash
cd backend
npm run test:unit           # Unit + Supertest HTTP tests (no live DB required)
npm run test:integration    # PostgreSQL integration tests (requires TEST_DATABASE_URL)
npm run typecheck           # Strict TypeScript check
npm run lint                # ESLint strict type-checked rules
npm run format:check        # Prettier verification
npm run build               # Production TypeScript compilation
```

### Frontend
```bash
cd frontend
npm test                    # Vitest + React Testing Library smoke tests
npm run typecheck           # Strict TypeScript check
npm run lint                # ESLint verification
npm run format:check        # Prettier verification
npm run build               # Production Vite bundle
```

---

## 6. Production Deployment (Render & Vercel)

### Backend — Render Web Service
Manifest reference: [render.yaml](../render.yaml)
- **Root Directory**: `backend`
- **Build Command**: `npm ci --include=dev && npm run build` (ensures TypeScript and Prisma CLI devDependencies compile `dist/server.js`)
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Node Version**: `>= 20.0.0` (`engines.node` in `backend/package.json`)
- **Required Environment Variables** (configure in Render Dashboard; never commit values):
  - `NODE_ENV=production`
  - `PORT=10000` (Render default)
  - `DATABASE_URL`: Supabase Transaction Pooler URL (`port 6543`, `?pgbouncer=true&sslmode=require`)
  - `DIRECT_URL`: Supabase IPv4 Session Pooler URL (`port 5432`, `?sslmode=require`)
  - `JWT_SECRET`: Strong random secret (>= 32 characters)
  - `JWT_EXPIRES_IN`: e.g. `1d`
  - `FRONTEND_URL`: Exact Vercel deployment URL (e.g. `https://your-app.vercel.app`, comma-separated if supporting a preview origin)

### Frontend — Vercel Static / Vite SPA
Configuration file: [frontend/vercel.json](../frontend/vercel.json) (includes catch-all SPA rewrite to `/index.html`)
- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Required Environment Variables**:
  - `VITE_API_BASE_URL`: Deployed Render backend API URL ending in `/api` (for example `https://your-api.onrender.com/api`)
