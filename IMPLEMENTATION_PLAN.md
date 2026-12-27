# Paint & Power — Implementation Plan

> Tagline: **"Color Your World. Power Your Life."**
> Market: India (INR `₹`, integer paise in database & API calculations)

## Objectives
Deliver a complete, secure, responsive, production-ready B2C e-commerce platform for paint, hardware, electrical equipment, and home improvement built on the MERN stack (React + Vite + Tailwind CSS + Framer Motion + Redux Toolkit / Node.js + Express + MongoDB + Mongoose).

## Environment Findings (Verified)
- OS: Windows (PowerShell 5.1)
- Workspace: `d:\logesh` (existing unrelated files preserved; project created in `d:\logesh\paint-and-power`)
- Node.js: `v24.23.0`
- npm: `11.21.3` (invoked via `npm.cmd` because PowerShell script execution policy blocks `npm.ps1`)
- Git: `2.56.1.windows.2`
- Local MongoDB (`mongod` / `mongosh`): Not installed locally
- Docker: Not installed locally
- Strategy for local MongoDB: Provide `docker-compose.yml` with a MongoDB 7 replica set (`rs0`) for standard local/container development AND support `USE_MEMORY_DB=true` (`mongodb-memory-server` `MongoMemoryReplSet`) strictly in `development`/`test` environments so transactions, seeding, API verification, and E2E tests execute against a real MongoDB engine with replica-set transactions.

## Key Architectural Decisions
1. **Integer Paise for Money**: All prices, discounts, taxes, shipping charges, and totals are stored as integer paise (`100` paise = `₹1`) in MongoDB and computed strictly on the server to prevent floating-point rounding errors and client-side tampering.
2. **Express 4 + Mongoose 8**: Chosen for maximum stability with security middleware, multipart uploads, and Node 24.
3. **Tailwind CSS v3**: Standard `tailwind.config.js` + `postcss.config.js` setup for rock-solid Vite compatibility.
4. **Cookie-Based JWT + Refresh Token Rotation + CSRF**: Short-lived access token (`15m`) and rotating refresh token (`7d`, stored as SHA-256 hash in `Session`) in `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookies, paired with double-submit `pp_csrf` / `X-CSRF-Token` CSRF protection on state-changing requests.
5. **Payment Abstraction**: Cash on Delivery (COD) works out of the box without third-party credentials. Razorpay test mode activates automatically when valid credentials are configured via environment variables, with server-side HMAC signature verification and idempotent webhook replay protection.
6. **Image Assets**: Locally generated, license-free editorial assets bundled cleanly via Vite (plus Multer local upload storage for dev and Cloudinary adapter for production with magic-byte MIME validation).
7. **Admin Bootstrapping**: Secure CLI script (`npm run admin:create`) reading `ADMIN_EMAIL` and `ADMIN_PASSWORD` from environment variables; no hardcoded admin passwords.
8. **Zero Fake Reviews / Clearly Marked Demo Data**: Seed script creates 44 realistic demo products across 9 categories and clearly flags demo data. Demo data is never auto-seeded in production.

## Phases
1. **Phase 1 — Planning & Architecture**: Environment inspection, docs, schema & API design.
2. **Phase 2 — Project Initialization**: npm workspaces (`client/`, `server/`), Vite, Tailwind v3, ESLint, Prettier, Docker Compose, GitHub Actions CI, `.env.example`.
3. **Phase 3 — Backend Foundation**: Config validation, DB connection (+ dev replica-set fallback), all Mongoose models & indexes, security middleware, error handler, auth/session/CSRF system.
4. **Phase 4 — Product & Commerce APIs**: Products, categories, brands, cart, wishlist, addresses, coupons, orders (transactional stock updates + idempotency), payments (COD + Razorpay adapter), reviews, contact, newsletter, admin CRUD & analytics.
5. **Phase 5 — Seed Script & Assets**: Idempotent seed script (9 categories, 10 brands, 44+ products with variants & paint/electrical specs, coupons, store settings) + generated local product/category/banner imagery.
6. **Phase 6 — Frontend Design System & Layouts**: Tailwind theme tokens, Poppins/Inter typography, Framer Motion variants (reduced-motion aware), navbar, announcement bar, mobile bottom nav, cart drawer, footer, skeletons, modals, reusable UI primitives.
7. **Phase 7 — Customer Storefront**: Homepage (all required sections), shop/catalogue (URL-synced backend filters, sort, grid/list, pagination), category page, offers, search, product details (gallery, zoom, variants, specs, reviews, related).
8. **Phase 8 — Auth, Account, Cart & Wishlist**: Login/register/forgot/reset modals & pages, protected account dashboard (profile, addresses, orders, tracking, security), full cart page, guest+server cart/wishlist sync & merge.
9. **Phase 9 — Checkout & Orders**: 6-step checkout with idempotency key, COD + Razorpay test-mode flow, order success, order details, tracking timeline, cancel/return, PDF invoice download, reorder.
10. **Phase 10 — Admin Dashboard**: Protected sidebar dashboard, Recharts analytics (date range), CRUD for products (images, variants, specs), categories, brands, inventory (movements), orders, customers, coupons, reviews, messages, reports, settings, audit logs.
11. **Phase 11 — Testing, Build & Browser QA**: Backend Supertest suite (auth, RBAC, catalog, cart, coupons, transactional orders, concurrency, webhooks), frontend Vitest/RTL suite, ESLint, production build, Playwright/browser verification across viewports.
12. **Phase 12 — Documentation & Delivery**: Update `TEST_REPORT.md`, `DEPLOYMENT.md`, `README.md`, security audit, and final delivery report.
