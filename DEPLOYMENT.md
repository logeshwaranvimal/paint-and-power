# Paint & Power — Production Deployment Guide

> **Note**: Do not deploy publicly, purchase services, or attach live Razorpay keys without explicit authorization and security review.

## 1. Database — MongoDB Atlas
1. Create a MongoDB Atlas cluster (M0+ supports replica-set transactions).
2. Create a **least-privilege database user** (`readWrite` on `paint_and_power` only).
3. Restrict Network Access to your backend egress IPs (or configure private peering).
4. Enable automated continuous backups (or scheduled snapshots on M10+).
5. Copy the SRV connection string into `MONGODB_URI`.
6. Create indexes once before serving heavy traffic (`autoIndex` is disabled in production).

## 2. Backend — Render Web Service
A ready-to-use `render.yaml` blueprint is included at the repository root.

Required environment variables:
- `NODE_ENV=production`
- `PORT=5000`
- `MONGODB_URI` (MongoDB Atlas SRV string)
- `USE_MEMORY_DB=false` (**enforced off in production**)
- `CLIENT_URL` (comma-separated allowed frontend origins, e.g., `https://your-app.vercel.app`)
- `JWT_ACCESS_SECRET` (random >= 32 chars)
- `JWT_REFRESH_SECRET` (random >= 32 chars)
- `ACCESS_TOKEN_TTL=15m`
- `REFRESH_TOKEN_TTL=7d`

Optional integrations (gracefully disabled when unset):
- **Cloudinary** (required for persistent uploads in production): `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Razorpay Test/Live Mode**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **SMTP Email**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`

Health checks:
- Liveness: `GET /api/v1/health`
- Readiness: `GET /api/v1/ready`

## 3. Frontend — Vercel
1. Import the repository into Vercel and set **Root Directory** to `client`.
2. Build Command: `npm run build` | Output Directory: `dist`.
3. `client/vercel.json` configures SPA rewrites to `/index.html`.
4. Set environment variables:
   - `VITE_API_BASE_URL=https://your-api.onrender.com/api/v1`
   - `VITE_APP_NAME=Paint & Power`
   - `VITE_RAZORPAY_KEY_ID=` (optional public test key only — never secret!)

> **Cross-domain cookies**: When frontend and backend run on different domains in production, cookies use `Secure; HttpOnly; SameSite=None`. For optimal browser reliability, consider routing `/api/v1` through a Vercel rewrite or shared parent domain.

## 4. Admin Account Setup
Run locally pointing at the target database (never hardcode passwords in git):
```bash
ADMIN_EMAIL="admin@yourdomain.com" ADMIN_PASSWORD="YourStrongUniquePassword123!" npm run admin:create
```

## 5. Rollback & Operations
- **Rollback**: Redeploy previous green commit/tag in Vercel & Render dashboards.
- **Monitoring**: Configure uptime probes against `/api/v1/ready` and structured log alerting for 5xx spikes.
- **Dependency Hygiene**: Run `npm audit` regularly in CI and resolve critical/high findings.
- **Migrations**: Always back up MongoDB before destructive schema updates and run forward-compatible migrations.
