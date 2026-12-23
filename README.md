# Car Accessories — Three.js Showroom & Full-Stack Storefront

Full-stack automotive accessories storefront and interactive 3D vehicle showroom split cleanly into **`frontend/`** (Vite + Three.js) and **`backend/`** (Express 5 + Prisma + MongoDB Atlas).

> **Brand Palette:** All UI colours are centralized in [`frontend/src/styles/racex-brand.css`](frontend/src/styles/racex-brand.css).

---

## Project Structure

```text
CarsPartsProject/
├── .gitattributes              # LFS rule for the unused 67 MB reference model only
├── .gitignore
├── README.md
├── frontend/                   # Vite + Three.js storefront & 3D showroom
│   ├── index.html
│   ├── preview-panels.html
│   ├── vite.config.js          # Multi-page build + /api proxy to backend
│   ├── package.json
│   ├── .env.example            # Frontend-only environment template
│   ├── MODEL_ATTRIBUTIONS.md   # Embedded 3D model licences & attributions
│   ├── public/
│   │   ├── app/                # Storefront runtime (config.js, api.js, products.js, store.js, main.js)
│   │   ├── assets/             # Logo, Draco GLB models, images, category videos
│   │   ├── draco/gltf/         # Local Draco decoder JS/WASM files
│   │   └── f2/ .. f5/          # Hero scroll-scrub frame sequences
│   └── src/
│       ├── main.js
│       ├── components/
│       ├── styles/
│       ├── three/              # HeroGoldShaderScene.js, showroom3d.js, carModelLoader.js
│       └── preview/
└── backend/                    # Express 5 + TypeScript + Prisma + MongoDB Atlas API
    ├── package.json
    ├── tsconfig.json
    ├── .env.example            # Backend environment template
    ├── prisma/
    │   ├── schema.prisma       # MongoDB Prisma schema
    │   └── seed.ts             # Idempotent admin, settings, products & categories seed
    └── src/
        ├── app.ts
        ├── routes.ts
        ├── server.ts
        ├── config/
        ├── lib/
        ├── middleware/
        └── modules/
```

---

## Prerequisites

- **Node.js** `>= 20` and **npm**
- A **MongoDB Atlas** cluster (or replica-set MongoDB instance)

---

## Setup

### 1. Frontend (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env
```

```env
VITE_API_BASE_URL=/api/v1
VITE_API_FALLBACK_URL=http://localhost:4000/api/v1
VITE_API_PROXY_TARGET=http://127.0.0.1:4000
```

### 2. Backend (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env` (never commit `.env`):
- `DATABASE_URL` — MongoDB Atlas connection string (must include the database name, e.g. `/hunterz`)
- `JWT_SECRET` — at least 32 random characters
- `CORS_ORIGINS` — e.g. `http://localhost:5173,http://127.0.0.1:5173`
- `FRONTEND_URL` — e.g. `http://localhost:5173`
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` — initial admin account for `db:seed`

Push schema indexes and seed starter data:

```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

---

## Local Development

Run backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:4000)
cd backend
npm run dev

# Terminal 2 — Frontend Vite dev server (http://localhost:5173)
cd frontend
npm run dev
```

Vite proxies `/api/*` requests to `VITE_API_PROXY_TARGET` (default `http://127.0.0.1:4000`).

---

## Production Build & Deployment

```bash
# Frontend -> frontend/dist/
cd frontend
npm run build

# Backend -> backend/dist/
cd backend
npm run build
npm start
```

- **Vercel (Frontend):** Set **Root Directory** to `frontend`. Runtime `.glb` and `.mp4` files are stored as normal Git blobs (≤ 21 MB each), so **Git LFS** can remain **OFF** in Vercel.
- **Backend API:** Deploy `backend/` separately (Render, Railway, Fly.io, etc.) and set `VITE_API_BASE_URL` in Vercel to `https://<your-backend-domain>/api/v1`.
- **Health Check:** Verify `GET /api/v1/health` returns `200` with `"database": "up"`.
- **3D Model Licences:** See [`frontend/MODEL_ATTRIBUTIONS.md`](frontend/MODEL_ATTRIBUTIONS.md).
