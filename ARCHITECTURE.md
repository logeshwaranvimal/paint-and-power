# Paint & Power — System Architecture

## High-Level Architecture

```
[ Browser (React 18 + Vite + Redux Toolkit + Tailwind + Framer Motion) ]
         │  HTTPS / Vite Dev Proxy (/api -> http://localhost:5000)
         │  HttpOnly Cookies (pp_access, pp_refresh) + X-CSRF-Token header
         ▼
[ Express 4 REST API (/api/v1) ]
  ├── Security Layer: Helmet, CORS Allowlist, Rate Limiter, NoSQL Sanitizer, CSRF Guard
  ├── Request Layer: Request ID, Morgan/Structured Logger, Body Size Limit, Compression
  ├── Validation Layer: Zod schemas on params, query, body
  ├── Auth Layer: JWT Verification, Role Guard (customer | admin), Session Check
  ├── Controllers & Services: Business logic separated cleanly from HTTP handlers
  ├── Payment Adapter: COD (built-in) + Razorpay Test Mode (env-gated)
  ├── Storage Adapter: Local Disk (dev) + Cloudinary (prod, env-gated)
  └── Email Adapter: Console/Disabled (dev) + Nodemailer SMTP (env-gated)
         │
         ▼
[ MongoDB (Mongoose 8 ODM, Replica Set rs0 for ACID Transactions) ]
  ├── Core Catalog: Product, Category, Brand, Review
  ├── Users & Security: User, Session, Address, PasswordResetToken, EmailVerificationToken, AuditLog
  ├── Commerce: Cart, Wishlist, Order, Payment, Coupon, CouponRedemption, InventoryMovement
  └── Operations: ContactMessage, NewsletterSubscription, WebhookEvent, StoreSettings
```

## Security Design
- **Authentication**: `bcrypt` password hashing (cost 12). Short-lived JWT access token (`15m`) + rotating refresh token (`7d`, SHA-256 hashed in DB). Replaying a revoked refresh token immediately revokes all active sessions for that user.
- **CSRF**: Double-submit cookie (`pp_csrf`, `HttpOnly: false`, `SameSite=Lax`) paired with `X-CSRF-Token` request header verification on unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) when cookie auth is present (excluding idempotent webhooks verified by HMAC signature).
- **Authorization**: Strict server-side `requireAuth` and `requireRole('admin')` middleware. Public registration always forces `role: 'customer'`. Every resource access checks `userId` ownership for customers.
- **Input Safety**: Zod validation for all endpoints, custom recursive sanitizer stripping `$`-prefixed/dotted MongoDB keys, strict body size limits, Multer upload limits + magic-byte file signature checks (`image/jpeg`, `image/png`, `image/webp`, `image/avif`).
- **Financial Integrity**: Integer paise for all currency values. Server-side cart/order calculation. Idempotency keys (`idempotencyKey`) prevent duplicate orders on double-clicks/retries.
- **Inventory Integrity**: Conditional atomic `$inc` inside MongoDB transactions prevents overselling under concurrent checkouts. Order cancellation/stock restoration is guarded by status transition checks and transaction atomicity so stock is never restored twice.
- **Webhooks**: Razorpay webhooks verify raw-body HMAC-SHA256 signatures and store `WebhookEvent.eventId` with a unique index for strict idempotency.

## Frontend Architecture
- **State**: Redux Toolkit (`authSlice`, `cartSlice`, `wishlistSlice`, `uiSlice`, `checkoutSlice`) + Axios service modules with transparent token refresh queue & CSRF header attachment.
- **Routing**: React Router v6 with `React.lazy` + `Suspense` route-based code splitting, `ProtectedRoute`, `AdminRoute`, `ScrollRestoration`, and `ErrorBoundary`.
- **Guest Persistence**: Guest cart and guest wishlist persist in `localStorage` (no tokens/passwords ever stored in `localStorage`) and merge automatically into MongoDB upon login/registration.
- **SEO & Accessibility**: Dynamic `<SEOHead />` (title, meta description, Open Graph, canonical, JSON-LD Product/Breadcrumb/Organization structured data without fabricated ratings), semantic HTML, focus management, keyboard escape handling, live regions, `prefers-reduced-motion` support.
- **Design System**: Palette (`#2563EB`, `#00BFFF`, `#0F172A`, `#F97316`, `#F8FAFC`, `#FFFFFF`, `#111827`, `#64748B`, `#16A34A`, `#DC2626`), Poppins headings, Inter body.

## Deployment Architecture
- **Frontend**: Vercel static build (`client/dist`) with SPA rewrite rules in `client/vercel.json`.
- **Backend**: Render Web Service (`server/`), health/readiness probes at `/api/v1/health` and `/api/v1/ready`, graceful SIGTERM/SIGINT shutdown.
- **Database**: MongoDB Atlas M0+ cluster with replica set transactions, restricted DB user, IP allowlist, and automatic backups.
- **Media**: Cloudinary for persistent production uploads.
