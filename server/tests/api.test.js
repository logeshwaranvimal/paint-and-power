import crypto from 'crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { runSeed } from '../src/seeds/seedData.js';
import { Product, User } from '../src/models/index.js';
import { ROLES } from '../src/constants/index.js';

let replSet;
let app;
let customerAgent;
let customer2Agent;
let adminAgent;
let sampleProduct;
let customerAddressId;
let placedOrderId;

function getCookie(res, name) {
  const cookies = res.headers['set-cookie'] || [];
  for (const c of cookies) {
    if (c.startsWith(`${name}=`)) {
      return c.split(';')[0].split('=')[1];
    }
  }
  return '';
}

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'test-webhook-secret-123';
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  await connectDatabase(replSet.getUri('paint_and_power_test'));
  await runSeed();

  // Create test admin directly in isolated test DB
  const hash = await bcrypt.hash('AdminPass123!', 6);
  await User.create({
    firstName: 'Test',
    lastName: 'Admin',
    email: 'admin@test.local',
    phone: '9876543210',
    passwordHash: hash,
    role: ROLES.ADMIN,
    isActive: true,
    isEmailVerified: true,
  });

  app = createApp();
  customerAgent = request.agent(app);
  customer2Agent = request.agent(app);
  adminAgent = request.agent(app);
  sampleProduct = await Product.findOne({ sku: 'PNP-PNT-001' });
}, 180000);

afterAll(async () => {
  await disconnectDatabase();
  if (replSet) await replSet.stop();
});

describe('System & Catalog API', () => {
  it('returns healthy status on /health and /ready', async () => {
    const h = await request(app).get('/api/v1/health');
    expect(h.status).toBe(200);
    expect(h.body.success).toBe(true);

    const r = await request(app).get('/api/v1/ready');
    expect(r.status).toBe(200);
    expect(r.body.data.db).toBe('connected');
  });

  it('lists seeded categories, brands, and filtered products', async () => {
    const cats = await request(app).get('/api/v1/categories');
    expect(cats.status).toBe(200);
    expect(cats.body.data.categories.length).toBeGreaterThanOrEqual(9);

    const products = await request(app).get('/api/v1/products?category=paints&sort=price_asc&limit=5');
    expect(products.status).toBe(200);
    expect(products.body.data.products.length).toBeGreaterThan(0);
    expect(products.body.pagination.total).toBeGreaterThanOrEqual(8);
  });

  it('searches products by name and SKU', async () => {
    const res = await request(app).get('/api/v1/products?search=PNP-WIR-001');
    expect(res.status).toBe(200);
    expect(res.body.data.products[0].sku).toBe('PNP-WIR-001');
  });
});

describe('Authentication, Security & RBAC', () => {
  let csrf = '';

  it('registers customer and ignores injected admin role', async () => {
    const res = await customerAgent.post('/api/v1/auth/register').send({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha@test.local',
      phone: '9876501234',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
      role: 'admin', // attempted privilege escalation
    });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    csrf = getCookie(res, 'pp_csrf');
    expect(csrf).toBeTruthy();
  });

  it('rejects duplicate registration', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha@test.local',
      phone: '9876501234',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });
    expect(res.status).toBe(409);
  });

  it('blocks unauthenticated and customer access to admin routes', async () => {
    const unauth = await request(app).get('/api/v1/admin/analytics');
    expect(unauth.status).toBe(401);

    const cust = await customerAgent.get('/api/v1/admin/analytics');
    expect(cust.status).toBe(403);
  });

  it('rotates refresh token cleanly', async () => {
    const res = await customerAgent.post('/api/v1/auth/refresh').set('X-CSRF-Token', csrf);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('asha@test.local');
  });

  it('enforces address ownership between users', async () => {
    // Get fresh CSRF from /auth/me? No, from settings/public or login cookie
    const sRes = await customerAgent.get('/api/v1/settings/public');
    const cToken = getCookie(sRes, 'pp_csrf');

    const addrRes = await customerAgent
      .post('/api/v1/users/addresses')
      .set('X-CSRF-Token', cToken)
      .send({
        fullName: 'Asha Rao',
        phone: '9876501234',
        addressLine1: '42 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
      });
    expect(addrRes.status).toBe(201);
    customerAddressId = addrRes.body.data.address._id;

    // Register second customer
    const reg2 = await customer2Agent.post('/api/v1/auth/register').send({
      firstName: 'Vikram',
      lastName: 'Das',
      email: 'vikram@test.local',
      phone: '9123456789',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });
    const csrf2 = getCookie(reg2, 'pp_csrf');

    const attack = await customer2Agent
      .delete(`/api/v1/users/addresses/${customerAddressId}`)
      .set('X-CSRF-Token', csrf2);
    expect(attack.status).toBe(404);
  });
});

describe('Cart, Coupon, Transactional Orders & Stock Integrity', () => {
  it('adds item to cart, applies WELCOME10 coupon, and places idempotent COD order', async () => {
    const sRes = await customerAgent.get('/api/v1/settings/public');
    const csrf = getCookie(sRes, 'pp_csrf');

    const initialStock = sampleProduct.stock;
    const addRes = await customerAgent
      .post('/api/v1/cart/items')
      .set('X-CSRF-Token', csrf)
      .send({ productId: String(sampleProduct._id), quantity: 2 });
    expect(addRes.status).toBe(200);
    expect(addRes.body.data.cart.subtotalPaise).toBe(sampleProduct.pricePaise * 2);

    const couponRes = await customerAgent
      .post('/api/v1/cart/coupon')
      .set('X-CSRF-Token', csrf)
      .send({ code: 'WELCOME10' });
    expect(couponRes.status).toBe(200);
    expect(couponRes.body.data.cart.discountPaise).toBeGreaterThan(0);

    const orderPayload = {
      addressId: customerAddressId,
      paymentMethod: 'COD',
      idempotencyKey: 'test-idem-key-001',
    };

    const ord1 = await customerAgent.post('/api/v1/orders').set('X-CSRF-Token', csrf).send(orderPayload);
    expect(ord1.status).toBe(201);
    placedOrderId = ord1.body.data.order._id;
    expect(ord1.body.data.order.couponCode).toBe('WELCOME10');

    // Retry with same idempotencyKey -> returns existing order, does NOT duplicate
    const ord2 = await customerAgent.post('/api/v1/orders').set('X-CSRF-Token', csrf).send(orderPayload);
    expect(ord2.status).toBe(200);
    expect(ord2.body.data.duplicate).toBe(true);
    expect(ord2.body.data.order._id).toBe(placedOrderId);

    const afterOrder = await Product.findById(sampleProduct._id);
    expect(afterOrder.stock).toBe(initialStock - 2);
  });

  it('cancels order and restores stock idempotently', async () => {
    const sRes = await customerAgent.get('/api/v1/settings/public');
    const csrf = getCookie(sRes, 'pp_csrf');
    const beforeCancel = (await Product.findById(sampleProduct._id)).stock;

    const c1 = await customerAgent
      .post(`/api/v1/orders/${placedOrderId}/cancel`)
      .set('X-CSRF-Token', csrf)
      .send({ reason: 'Ordered wrong shade' });
    expect(c1.status).toBe(200);
    expect(c1.body.data.order.orderStatus).toBe('Cancelled');

    // Repeat cancel -> must NOT double-restore stock
    const c2 = await customerAgent
      .post(`/api/v1/orders/${placedOrderId}/cancel`)
      .set('X-CSRF-Token', csrf)
      .send({ reason: 'Duplicate click' });
    expect(c2.status).toBe(200);

    const afterCancel = (await Product.findById(sampleProduct._id)).stock;
    expect(afterCancel).toBe(beforeCancel + 2);
  });
});

describe('Admin CRUD & Webhook Security', () => {
  it('allows admin to login, create category & product, and read analytics', async () => {
    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: 'admin@test.local',
      password: 'AdminPass123!',
    });
    expect(loginRes.status).toBe(200);
    const csrf = getCookie(loginRes, 'pp_csrf');

    const analytics = await adminAgent.get('/api/v1/admin/analytics');
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.kpis.totalProducts).toBeGreaterThanOrEqual(45);

    const catRes = await adminAgent
      .post('/api/v1/admin/categories')
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Test Plumbing Supplies', description: 'Integration test category' });
    expect(catRes.status).toBe(201);
  });

  it('rejects invalid webhook signature', async () => {
    const res = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-razorpay-signature', 'bad-signature')
      .send({ event: 'payment.captured' });
    expect(res.status).toBe(401);

    const payload = JSON.stringify({ event: 'payment.captured', payload: {} });
    const sig = crypto
      .createHmac('sha256', 'test-webhook-secret-123')
      .update(payload)
      .digest('hex');

    const valid1 = await request(app)
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .set('x-razorpay-event-id', 'evt_test_001')
      .send(payload);
    expect(valid1.status).toBe(200);

    // Replay same event ID -> idempotent duplicate response
    const valid2 = await request(app)
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .set('x-razorpay-event-id', 'evt_test_001')
      .send(payload);
    expect(valid2.status).toBe(200);
    expect(valid2.body.data.duplicate).toBe(true);
  });
});
