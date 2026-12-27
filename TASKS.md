# Paint & Power — Task Checklist

## Phase 1: Planning & Architecture
- [x] Inspect workspace and preserve unrelated files
- [x] Check Node.js, npm, Git, MongoDB, Docker availability
- [x] Create `IMPLEMENTATION_PLAN.md`, `TASKS.md`, `ARCHITECTURE.md`, `API_DOCUMENTATION.md`

## Phase 2: Project Initialization
- [x] Configure root workspace `package.json`, `.gitignore`, ESLint, Prettier
- [x] Create `docker-compose.yml` (MongoDB replica set + server)
- [x] Create `.github/workflows/ci.yml`, `client/vercel.json`, `render.yaml`
- [x] Initialize `client/` and `server/` and install 700 packages
- [x] Create `.env.example` files and ignored local `.env` files with generated dev secrets

## Phase 3: Backend Foundation
- [x] Startup env validation and MongoDB connection (+ dev replica-set fallback)
- [x] All 21 Mongoose models with unique, compound, text, and TTL indexes
- [x] Security middleware: Helmet, CORS allowlist, CSRF double-submit, NoSQL sanitizer, rate limiting, request ID, error handler
- [x] Upload middleware (Multer + magic-byte validation + local/Cloudinary adapter)
- [x] Auth & RBAC middleware + Auth controller/routes (register, login, logout, refresh rotation, me, forgot/reset, verify-email, change-password)

## Phase 4: Backend Commerce & Admin APIs
- [x] Products, Categories, Brands (search, multi-filter, sort, pagination, related)
- [x] Cart (server validation, merge, coupons) & Wishlist (merge)
- [x] User profile & Indian-validated addresses
- [x] Orders (transactional stock deduction, idempotency, status transitions, cancel/return with idempotent stock restore, PDF invoice)
- [x] Payments (COD + Razorpay adapter, HMAC verification, webhook replay guard)
- [x] Reviews (verified delivered purchase, rating aggregation, moderation)
- [x] Contact messages & Newsletter subscribe/unsubscribe
- [x] Admin APIs (analytics, products, categories, brands, inventory movements, orders, customers, coupons, reviews, messages, reports, settings, audit logs, uploads)
- [x] System endpoints (`/health`, `/ready`, `/settings/public`)

## Phase 5: Seed Script & Local Assets
- [x] Generated all 12 cohesive studio editorial images locally (`client/public/images/`)
- [x] Created idempotent seed script (9 categories, 10 brands, 45 demo products, 3 coupons, store settings)
- [x] Created secure CLI script `admin:create`

## Phase 6–10: Full Frontend Storefront, Auth, Cart, Checkout & Admin
- [x] Tailwind v3 design tokens, Poppins & Inter typography, Framer Motion (`prefers-reduced-motion`)
- [x] Redux Toolkit store (auth, cart, wishlist, ui, checkout) & Axios refresh/CSRF interceptors
- [x] Homepage, Shop/Catalogue, Category, Offers, Product Details, Quick View, Cart Drawer, Cart Page, Wishlist Page
- [x] Login, Register, Forgot/Reset Password, Customer Account Dashboard (Overview, Profile, Addresses, Orders, Detail/Timeline, Security)
- [x] 6-step Checkout (COD + env-gated Razorpay), Order Success, PDF Invoice link
- [x] Admin Dashboard with Recharts analytics & full CRUD management screens
- [x] About, Contact, FAQ, Policy pages, Unauthorized, 404, ErrorBoundary, SEOHead

## Phase 11–12: Testing, Build, Browser QA & Documentation
- [x] ESLint clean (`0 errors, 0 warnings`)
- [x] Production Vite build verified
- [x] Frontend Vitest/RTL tests passed (`5/5`)
- [x] Backend unit/security & HTTP smoke tests passed (`15/15`)
- [x] Browser QA verified desktop (`1440×900`) & mobile (`390×844`) UI + fixes applied
- [x] Completed `README.md`, `DEPLOYMENT.md`, `TEST_REPORT.md`
- [x] Run `server/tests/api.test.js` & `npm run seed` against live MongoDB (`27/27` server tests passed on MongoDB 7.0.24 replica set!)
- [x] Implemented conversion-boosting upgrades: Paint Coverage & Cost Estimator (variant-synced), Wire Gauge & Load Helper, Indian PIN-code checker, always-visible desktop Search Bar with live autocomplete, clickable Color Swatch Dots on Product Cards, Recently Viewed Products strip, Sticky Mobile Add-to-Cart Bar, Empty Cart Popular Picks, React Router v7 future flags
- [ ] Run Playwright E2E suite against live full stack (blocked locally — requires MongoDB + Playwright browser install)
