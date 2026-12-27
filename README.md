# Paint & Power — Full-Stack E-Commerce Platform

> **"Color Your World. Power Your Life."**

A production-ready full-stack B2C e-commerce web application for paints, painting tools, electrical wires, switches, BLDC fans, LED lighting, power tools, hardware accessories, and jobsite safety equipment in India (currency: **INR `₹`**, integer paise in database & API calculations).

## Features Implemented
- **Customer Storefront**: Animated industrial hero, 9 interactive categories, featured/best-seller/new-arrival/offer carousels, paint & electrical promo banners, brand grid, newsletter subscription, and responsive mobile bottom navigation.
- **Dynamic Product Catalog**: Backend-powered search (name, SKU, brand, category), URL-synced multi-filtering (category, brand, price range, rating, stock), sorting, grid/list toggle, debounced search, pagination, skeletons, and quick view modal.
- **Product Details Page**: Image gallery with zoom, paint color swatches & electrical variants (per-variant SKU/price/stock), paint & electrical technical specifications, verified-purchase reviews with rating distribution, related products, and JSON-LD structured data.
- **Auth & Security**: Registration, login, logout, rotating HttpOnly JWT refresh tokens with reuse detection, double-submit CSRF protection, forgot/reset password, email verification token flow, change password, rate limiting, Helmet, CORS allowlist, recursive NoSQL key sanitizer, and strict RBAC (`customer` vs `admin`).
- **Cart & Wishlist**: Guest persistence (`localStorage`) + authenticated MongoDB persistence, automatic merge on login, sliding cart drawer, full cart page, server-side stock checks, and coupon engine (`WELCOME10`, `POWER500`, `PAINT15`).
- **Checkout & Orders**: 6-step checkout flow with Indian mobile & PIN validation, idempotency keys preventing duplicate orders, Cash on Delivery (works out of the box), optional Razorpay test-mode integration (env-gated, HMAC signature & idempotent webhook verification), transactional stock deduction & idempotent cancellation stock restoration, order status timeline, and downloadable PDF invoices.
- **Admin Dashboard**: Protected sidebar dashboard with Recharts analytics (revenue trend, status distribution, category performance), date-range selector, CRUD for products (with image upload & magic-byte MIME validation), categories, brands, inventory movements, order status & tracking management, customers, coupons, review moderation, contact inbox, reports, and store settings.

## Tech Stack
- **Frontend**: React 18, Vite 6, Tailwind CSS v3, Framer Motion, React Router v6, Redux Toolkit, Axios, Lucide React, React Hook Form, Zod, Recharts, React Hot Toast.
- **Backend**: Node.js, Express 4, MongoDB, Mongoose 8, JWT, bcrypt, Cookie Parser, Helmet, CORS, Express Rate Limit, Multer, Zod, PDFKit, Nodemailer (optional), Razorpay (optional), Cloudinary (optional).
- **Testing & Tooling**: Vitest, React Testing Library, Supertest, Playwright, ESLint, Prettier, MongoDB Memory Replica Set (dev/test fallback).

## Quick Start

```bash
# 1. Install dependencies (Windows PowerShell: use npm.cmd if scripts disabled)
npm install

# 2. Configure environment files
cp server/.env.example server/.env
cp client/.env.example client/.env
# Generate strong random JWT_ACCESS_SECRET and JWT_REFRESH_SECRET in server/.env.
# If local MongoDB is not installed, set USE_MEMORY_DB=true in server/.env for dev only.

# 3. Start MongoDB replica set via Docker (recommended when Docker is available)
docker compose up -d mongo

# 4. Seed demo catalog (45 demo products, 9 categories, 10 brands, 3 coupons)
npm run seed

# 5. Create an administrator account (no hardcoded passwords!)
# PowerShell example:
# $env:ADMIN_EMAIL="admin@yourdomain.com"; $env:ADMIN_PASSWORD="StrongPassword123!"; npm run admin:create
npm run admin:create

# 6. Run frontend + backend concurrently
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api/v1
- **Health Check**: http://localhost:5000/api/v1/health

## Root Commands
- `npm run dev` — Start Express API and Vite dev server concurrently
- `npm run build` — Production build of React frontend (`client/dist`)
- `npm run start` — Start Express API in production mode
- `npm run lint` — Run ESLint on `client/src` and `server/src`
- `npm run test` — Run backend (Supertest) and frontend (Vitest/RTL) test suites
- `npm run test:e2e` — Run Playwright end-to-end tests
- `npm run seed` — Idempotently seed demo catalog (blocked in production)
- `npm run admin:create` — Create/promote admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`

## Documentation Index
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
- [TASKS.md](./TASKS.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [TEST_REPORT.md](./TEST_REPORT.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)

## Asset Licensing
All 12 hero, promotional banner, and category images stored in `client/public/images/` were generated locally for this project with no watermarks, trademarks, or third-party copyrighted stock dependencies.
