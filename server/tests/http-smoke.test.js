import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('Express HTTP Layer & Security Headers (DB-independent)', () => {
  it('returns 200 and requestId on GET /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns 503 on GET /api/v1/ready when database is disconnected', async () => {
    const res = await request(app).get('/api/v1/ready');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
  });

  it('returns 404 JSON structure for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Route not found');
  });

  it('blocks unauthenticated access to protected customer and admin endpoints', async () => {
    const r1 = await request(app).get('/api/v1/auth/me');
    expect(r1.status).toBe(401);

    const r2 = await request(app).get('/api/v1/cart');
    expect(r2.status).toBe(401);

    const r3 = await request(app).get('/api/v1/orders');
    expect(r3.status).toBe(401);

    const r4 = await request(app).get('/api/v1/admin/analytics');
    expect(r4.status).toBe(401);
  });

  it('rejects invalid registration payloads with structured 400 validation errors', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'A',
      email: 'not-an-email',
      phone: '123',
      password: 'short',
      confirmPassword: 'diff',
      acceptTerms: false,
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('rejects invalid Razorpay webhook signatures with 401', async () => {
    const res = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-razorpay-signature', 'invalid')
      .send({ event: 'payment.captured' });
    expect(res.status).toBe(401);
  });
});
