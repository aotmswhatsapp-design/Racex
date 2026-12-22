# Royal Car Accessories (RACEX) — Three.js Showroom & Full-Stack Storefront

Full-stack automotive accessories storefront and interactive 3D vehicle showroom built with **Vite**, **Three.js**, **Express 5**, **Prisma**, and **Supabase PostgreSQL**.

> **Brand Palette:** All UI colours are centralized in [`src/styles/racex-brand.css`](src/styles/racex-brand.css) and sampled directly from the official RaceX logo (`public/assets/logo/racex-logo.png` & `racex-logo-og.jpg`).

---

## Main Features

- **Three.js Hero Shader:** Scroll-scrubbed WebGL `ShaderMaterial` sequence (`src/three/HeroGoldShaderScene.js`) over `f2`–`f5` frames with metallic gold flames, embers, and render-time badge suppression.
- **Interactive 3D Exterior & Cabin Showroom (`#section-dismantle`):**
  - Exterior Draco-compressed vehicle (`public/assets/models/hunterz-car.opt.glb`) with hinged doors, headlight beam previews, window tint previews, wheel spin, and responsive camera framing.
  - 3D cabin interior (`public/assets/models/racex-cabin-3d.glb`) with **7 interior camera views** (`Cockpit`, `Driver Seat`, `Passenger`, `Rear Seats`, `Dashboard`, `Console`, `Door Panel`).
  - **12 interactive hotspots** (exterior + interior) connected directly to live backend product catalogue, pricing, cart, and enquiry forms.
  - Local offline-safe Draco decoder served from `public/draco/gltf/` (zero CDN dependency).
- **Storefront & Category Video Showcase:** Searchable shop catalogue, product detail pages, category background videos (`public/assets/videos/`), seat cover finder by make/model, cart drawer, checkout flow, customer auth, and admin console.
- **REST API Backend (`backend/`):** Express 5 + TypeScript + Prisma ORM + Supabase PostgreSQL with JWT cookie sessions, Zod validation, Helmet, CORS origin guard, and rate limiting.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Vite `^8.4.3`, Vanilla ES Modules, Three.js `^0.188.0`, CSS Custom Properties |
| **Backend** | Node.js `>=20`, Express `^5.0.1`, TypeScript `^5.7.3`, Zod `^3.24.1` |
| **Database / ORM** | Supabase PostgreSQL, Prisma `^6.2.1` |
| **Auth / Media** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `multer`, `sharp`, `@supabase/supabase-js` |

---

## Project Structure

```text
royal-car-man-threejs/
├── index.html                  # Main SPA entry
├── preview-panels.html         # Secondary Vite entry
├── vite.config.js              # Multi-page build + /api proxy to backend
├── package.json                # Frontend dependencies (three, vite)
├── .env.example                # Safe frontend environment template
├── MODEL_ATTRIBUTIONS.md       # Embedded 3D model licences & attribution notices
├── public/
│   ├── app/                    # Storefront runtime (config.js, api.js, products.js, store.js, main.js)
│   ├── assets/
│   │   ├── logo/               # Official RaceX logo assets
│   │   ├── models/             # hunterz-car.opt.glb, racex-cabin-3d.glb, hunterz-car.glb
│   │   ├── images/             # Product, make, vehicle & seat-cover imagery
│   │   └── videos/             # Category background videos
│   ├── draco/gltf/             # Local Draco decoder JS/WASM files
│   └── f2/ .. f5/              # Hero scroll-scrub frame sequences
├── src/
│   ├── main.js                 # Vite entry (loads brand tokens, CSS, Three.js modules & app scripts)
│   ├── components/             # JS-generated HTML shell (indexHtml.js)
│   ├── styles/                 # racex-brand.css, styles.css, showroom3d.css
│   ├── three/                  # HeroGoldShaderScene.js, showroom3d.js, carModelLoader.js
│   └── preview/                # Preview panels entry & styles
├── server/
│   └── server.js               # Lightweight Node static server with /api proxy & MIME types
└── backend/
    ├── package.json
    ├── tsconfig.json
    ├── .env.example            # Safe backend environment template
    ├── prisma/                 # Prisma schema & seed scripts
    └── src/
        ├── app.ts              # Express middleware & /api/v1 mount
        ├── routes.ts           # Route registrations
        ├── server.ts           # Server bootstrap
        └── modules/            # admin, auth, categories, coupons, customers, enquiries, orders, products, settings, uploads
```

---

## Prerequisites

- **Node.js** `>= 20` and **npm**
- A **Supabase PostgreSQL** project (for the backend database)
- **Git LFS** (recommended if tracking `hunterz-car.glb` > 50 MB or large videos/models in GitHub)

---

## Setup

### 1. Frontend Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` if your backend runs on a different host/port (safe frontend-only variables — **never** place database credentials or secret keys here):

```env
VITE_API_BASE_URL=/api/v1
VITE_API_FALLBACK_URL=http://localhost:4000/api/v1
VITE_API_PROXY_TARGET=http://127.0.0.1:4000
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Fill in the required values in `backend/.env` (never commit `.env`):

- `NODE_ENV` — `development` locally, `production` when deployed
- `PORT` — default `4000`
- `CORS_ORIGINS` — comma-separated storefront origin(s), e.g. `http://localhost:5173,http://127.0.0.1:5173`
- `FRONTEND_URL` — primary storefront origin URL
- `DATABASE_URL` — Supabase Postgres runtime connection string (use session mode port `5432` for a long-lived server, or `6543` for serverless)
- `DIRECT_URL` — direct Postgres connection string (used by Prisma migrations)
- `JWT_SECRET` — generate with: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
- `JWT_EXPIRES_IN` — e.g. `8h`

Generate the Prisma client if needed:

```bash
npm run prisma:generate
```

*(Note: `npm install` runs `prisma generate` automatically via `postinstall`.)*

---

## Local Development Commands

Run backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (http://127.0.0.1:4000)
cd backend
npm run dev

# Terminal 2 — Frontend Vite dev server (http://localhost:5173)
npm run dev
```

Vite proxies `/api/*` requests to `VITE_API_PROXY_TARGET` (default `http://127.0.0.1:4000`).

---

## Production Build & Start Commands

```bash
# Build frontend -> dist/
npm run build

# Preview built frontend locally (http://localhost:4173)
npm run preview

# Build backend -> backend/dist/
cd backend
npm run build

# Start compiled backend
npm start
```

You can also serve a static build via `server/server.js` (includes `.glb`, `.gltf`, and `.wasm` MIME types plus `/api` proxying via `API_ORIGIN`).

---

## API Overview (`/api/v1`)

| Group | Base Path | Notes |
|---|---|---|
| **Health** | `GET /api/v1/health` | Liveness + live Postgres check (`SELECT 1`) |
| **Auth** | `/api/v1/auth` | Email/password auth & session cookies |
| **Products** | `/api/v1/products` | Public catalogue & availability (server-side pricing) |
| **Categories** | `/api/v1/categories` | Public category listing |
| **Orders** | `/api/v1/orders` | Customer orders & checkout |
| **Coupons** | `/api/v1/coupons` | Coupon validation |
| **Enquiries** | `/api/v1/enquiries` | Landing page & 3D showroom build enquiries |
| **Settings** | `/api/v1/settings` | Public storefront settings |
| **Admin** | `/api/v1/admin/*` | Summary, enquiries, orders, products, categories, coupons, customers, settings, uploads |

---

## Supabase Configuration & Optional Unconfigured Integrations

- **Core Database (Required):** Supabase PostgreSQL connected via `DATABASE_URL` and `DIRECT_URL`. Percent-encode special characters in passwords (`@` → `%40`, `:` → `%3A`, `/` → `%2F`, `#` → `%23`).
- **Supabase Storage Uploads (Optional — currently unconfigured):** Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (**server-only**), and `SUPABASE_STORAGE_BUCKET` in `backend/.env`. When unset, the API still runs normally and upload routes return `503 STORAGE_NOT_CONFIGURED`.
- **Google OAuth (Optional — currently unconfigured):** Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`. When blank, Google sign-in stays disabled while email/password auth continues working.
- **Razorpay Payments (Optional — Phase 4 placeholder):** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are reserved in `backend/.env.example`. Webhook handler (`/payments/webhook`) is not yet implemented.

---

## Three.js & 3D Asset Information

- **Active exterior model:** `public/assets/models/hunterz-car.opt.glb` (`14.14 MB`, Draco-compressed)
- **Active cabin interior model:** `public/assets/models/racex-cabin-3d.glb` (`9.70 MB`, Draco-compressed)
- **Original unoptimised exterior model:** `public/assets/models/hunterz-car.glb` (`64.26 MB`, kept on disk for reference; not loaded at runtime)
- **Local Draco decoder:** `public/draco/gltf/` (`draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js`)
- **Attribution & Licences:** See [`MODEL_ATTRIBUTIONS.md`](MODEL_ATTRIBUTIONS.md) for embedded authorship, source URLs, and licence metadata (`CC-BY-NC-SA-4.0` for `racex-cabin-3d.glb`, `CC-BY-NC-ND-4.0` for `hunterz-car.glb`). Confirm commercial/modification obligations before public commercial deployment.

---

## Deployment Preparation Notes

1. Set production environment variables on your hosting platform (`NODE_ENV=production`, live `CORS_ORIGINS`, `FRONTEND_URL`, strong `JWT_SECRET`, Supabase Postgres strings).
2. Point frontend `VITE_API_BASE_URL` to your deployed backend URL (or deploy behind a single-domain reverse proxy routing `/api` → backend).
3. Verify `GET /api/v1/health` returns `200` with `"database": "up"`.
4. Ensure static hosting serves `.glb` as `model/gltf-binary`, `.gltf` as `model/gltf+json`, and `.wasm` as `application/wasm`.
5. Consider hosting large `.glb` and `.mp4` assets on CDN/object storage for faster initial page loads.
6. Confirm all 3D model licensing and attribution terms in [`MODEL_ATTRIBUTIONS.md`](MODEL_ATTRIBUTIONS.md) are satisfied.
