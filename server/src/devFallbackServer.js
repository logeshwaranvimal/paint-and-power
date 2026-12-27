/**
 * Temporary development-only preview server used strictly while MongoDB 7.0.24
 * is being downloaded/installed on machines without local MongoDB or Docker.
 * Production (`server/src/server.js`) ALWAYS requires real MongoDB + Mongoose.
 */
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import { DEFAULT_STORE_SETTINGS } from './constants/index.js';
import { BRANDS, buildProducts, CATEGORIES, COUPONS } from './seeds/seedData.js';

const PORT = Number(process.env.PORT || 5000);
const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

// Build in-memory read-only catalog from the exact seed dataset
const oid = (n) => n.toString(16).padStart(24, '0');
let seq = 1;

const categories = CATEGORIES.map((c) => ({
  ...c,
  _id: oid(seq++),
  isActive: true,
}));
const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));
const catById = Object.fromEntries(categories.map((c) => [c._id, { _id: c._id, name: c.name, slug: c.slug, description: c.description }]));

const brands = BRANDS.map((b) => ({
  ...b,
  _id: oid(seq++),
  isActive: true,
}));
const brandMap = Object.fromEntries(brands.map((b) => [b.slug, b._id]));
const brandById = Object.fromEntries(brands.map((b) => [b._id, { _id: b._id, name: b.name, slug: b.slug, description: b.description }]));

const products = buildProducts(catMap, brandMap).map((p, idx) => ({
  ...p,
  _id: oid(1000 + idx),
  categoryId: catById[p.categoryId],
  brandId: brandById[p.brandId],
  variants: (p.variants || []).map((v, vIdx) => ({ ...v, _id: oid(5000 + idx * 20 + vIdx), isActive: true })),
  averageRating: 0,
  reviewCount: 0,
  isActive: true,
  isDemo: true,
  createdAt: new Date(Date.now() - idx * 3600000).toISOString(),
  updatedAt: new Date().toISOString(),
}));

const ok = (res, data, message = 'OK', pagination) => {
  res.setHeader('X-Dev-Fallback', 'true');
  return res.json({
    success: true,
    message,
    data,
    ...(pagination ? { pagination } : {}),
    requestId: crypto.randomUUID(),
  });
};

app.get('/api/v1/health', (_req, res) =>
  ok(res, { status: 'ok', mode: 'dev-preview-awaiting-mongodb' })
);

app.get('/api/v1/ready', (_req, res) =>
  res.status(503).json({
    success: false,
    message: 'Waiting for MongoDB binary download to finish.',
    data: { db: 'downloading' },
  })
);

app.get('/api/v1/settings/public', (_req, res) => {
  const csrfToken = crypto.randomBytes(16).toString('hex');
  res.cookie('pp_csrf', csrfToken, { httpOnly: false, sameSite: 'lax', path: '/' });
  return ok(res, { settings: DEFAULT_STORE_SETTINGS, csrfToken });
});

app.get('/api/v1/auth/me', (_req, res) =>
  res.status(401).json({ success: false, message: 'Please connect MongoDB to enable authentication.' })
);

app.get('/api/v1/categories', (_req, res) => {
  const result = categories.map((c) => ({
    ...c,
    productCount: products.filter((p) => p.categoryId._id === c._id).length,
  }));
  return ok(res, { categories: result });
});

app.get('/api/v1/categories/:slug', (req, res) => {
  const c = categories.find((x) => x.slug === req.params.slug);
  if (!c) return res.status(404).json({ success: false, message: 'Category not found.' });
  return ok(res, {
    category: { ...c, productCount: products.filter((p) => p.categoryId._id === c._id).length },
  });
});

app.get('/api/v1/brands', (_req, res) => {
  const result = brands.map((b) => ({
    ...b,
    productCount: products.filter((p) => p.brandId._id === b._id).length,
  }));
  return ok(res, { brands: result });
});

app.get('/api/v1/products/featured', (_req, res) =>
  ok(res, {
    featured: products.filter((p) => p.isFeatured).slice(0, 8),
    bestSellers: [...products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 8),
    newArrivals: products.filter((p) => p.isNewArrival).slice(0, 8),
    offers: products.filter((p) => p.originalPricePaise && p.originalPricePaise > p.pricePaise).slice(0, 8),
  })
);

app.get('/api/v1/products', (req, res) => {
  const { search, category, brand, minPrice, maxPrice, inStock, featured, onOffer, sort = 'relevance', page = 1, limit = 12 } = req.query;
  let list = [...products];

  if (search) {
    const q = String(search).toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brandId.name.toLowerCase().includes(q) ||
        p.categoryId.name.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }
  if (category) {
    const slugs = String(category).split(',');
    list = list.filter((p) => slugs.includes(p.categoryId.slug));
  }
  if (brand) {
    const slugs = String(brand).split(',');
    list = list.filter((p) => slugs.includes(p.brandId.slug));
  }
  if (minPrice) list = list.filter((p) => p.pricePaise >= Number(minPrice) * 100);
  if (maxPrice) list = list.filter((p) => p.pricePaise <= Number(maxPrice) * 100);
  if (inStock === 'true') list = list.filter((p) => p.stock > 0);
  if (featured === 'true') list = list.filter((p) => p.isFeatured);
  if (onOffer === 'true') list = list.filter((p) => p.originalPricePaise && p.originalPricePaise > p.pricePaise);

  if (sort === 'price_asc') list.sort((a, b) => a.pricePaise - b.pricePaise);
  else if (sort === 'price_desc') list.sort((a, b) => b.pricePaise - a.pricePaise);
  else if (sort === 'best_selling') list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
  else if (sort === 'newest') list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const total = list.length;
  const paged = list.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  return ok(res, { products: paged }, 'OK', {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.max(1, Math.ceil(total / limitNum)),
  });
});

app.get('/api/v1/products/:slug', (req, res) => {
  const p = products.find((x) => x.slug === req.params.slug);
  if (!p) return res.status(404).json({ success: false, message: 'Product not found.' });
  return ok(res, { product: p, ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } });
});

app.get('/api/v1/products/:slug/related', (req, res) => {
  const p = products.find((x) => x.slug === req.params.slug);
  if (!p) return ok(res, { products: [] });
  return ok(res, {
    products: products.filter((x) => x._id !== p._id && x.categoryId._id === p.categoryId._id).slice(0, 4),
  });
});

app.get('/api/v1/products/:productId/reviews', (_req, res) =>
  ok(res, { reviews: [] }, 'OK', { page: 1, limit: 10, total: 0, totalPages: 1 })
);

app.post('/api/v1/newsletter/subscribe', (_req, res) =>
  ok(res, { preview: true }, 'Subscribed (preview mode while MongoDB initializes).')
);

app.post('/api/v1/contact', (_req, res) =>
  ok(res, { preview: true }, 'Message received (preview mode while MongoDB initializes).')
);

app.get('/api/v1/coupons', (_req, res) => ok(res, { coupons: COUPONS }));

app.use((req, res) =>
  res.status(503).json({
    success: false,
    message: 'Database is still initializing (MongoDB 7.0.24 download in progress). Auth, orders, and admin will activate automatically once MongoDB connects.',
    path: req.originalUrl,
  })
);

app.listen(PORT, () => {
  console.log(`⚡ Paint & Power temporary dev catalog preview listening on http://localhost:${PORT}`);
  console.log(`   Serving ${categories.length} categories, ${brands.length} brands, ${products.length} demo products while MongoDB downloads.`);
});
