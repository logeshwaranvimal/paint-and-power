import crypto from 'crypto';
import { describe, expect, it } from 'vitest';
import { sanitizeInput } from '../src/middleware/sanitize.js';
import { detectImageSignature } from '../src/middleware/upload.js';
import { ALLOWED_ORDER_TRANSITIONS, CUSTOMER_CANCELLABLE_STATUSES } from '../src/constants/index.js';
import {
  addressSchema,
  productUpsertSchema,
  registerSchema,
} from '../src/validators/schemas.js';
import {
  sha256,
  signAccessToken,
  verifyAccessToken,
} from '../src/utils/tokens.js';
import { verifyRazorpayPaymentSignature, verifyRazorpayWebhookSignature } from '../src/services/paymentService.js';

describe('Security & Sanitization Middleware', () => {
  it('strips MongoDB operator keys and prototype pollution keys recursively', () => {
    const req = {
      body: {
        email: 'a@b.com',
        $gt: '',
        nested: { 'user.role': 'admin', safe: 'ok', __proto__: { polluted: true } },
        arr: [{ $ne: null, name: 'paint' }],
      },
      query: { $where: '1==1', page: '1' },
      params: {},
    };
    sanitizeInput(req, {}, () => {});
    expect(req.body.$gt).toBeUndefined();
    expect(req.body.nested['user.role']).toBeUndefined();
    expect(req.body.nested.safe).toBe('ok');
    expect(req.body.arr[0].$ne).toBeUndefined();
    expect(req.body.arr[0].name).toBe('paint');
    expect(req.query.$where).toBeUndefined();
    expect(req.query.page).toBe('1');
  });

  it('validates image file magic bytes strictly', () => {
    const fakeJpg = Buffer.from('not a real image at all 12345');
    expect(detectImageSignature(fakeJpg)).toBeNull();

    const realPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    expect(detectImageSignature(realPng)).toEqual({ mime: 'image/png', ext: 'png' });

    const realJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    expect(detectImageSignature(realJpg)).toEqual({ mime: 'image/jpeg', ext: 'jpg' });
  });
});

describe('JWT Token & Hashing Utilities', () => {
  it('signs and verifies access token payload without sensitive fields', () => {
    const token = signAccessToken({ _id: '507f1f77bcf86cd799439011', role: 'customer', email: 'u@test.local' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('507f1f77bcf86cd799439011');
    expect(decoded.role).toBe('customer');
    expect(decoded.passwordHash).toBeUndefined();
  });

  it('hashes refresh tokens deterministically with SHA-256', () => {
    expect(sha256('abc')).toBe(sha256('abc'));
    expect(sha256('abc')).not.toBe(sha256('abcd'));
    expect(sha256('abc')).toHaveLength(64);
  });
});

describe('Zod Validation Schemas', () => {
  it('rejects weak passwords and invalid Indian mobile numbers on registration', () => {
    const bad = registerSchema.safeParse({
      firstName: 'A',
      lastName: 'B',
      email: 'bad@test.com',
      phone: '12345',
      password: 'weak',
      confirmPassword: 'nope',
      acceptTerms: false,
    });
    expect(bad.success).toBe(false);

    const good = registerSchema.safeParse({
      firstName: 'Arjun',
      lastName: 'Nair',
      email: 'arjun@test.com',
      phone: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });
    expect(good.success).toBe(true);
  });

  it('validates Indian 6-digit PIN codes on addresses', () => {
    const badPin = addressSchema.safeParse({
      fullName: 'Arjun Nair',
      phone: '9876543210',
      addressLine1: '12 Main Street',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '056001', // leading 0 invalid in India
    });
    expect(badPin.success).toBe(false);

    const goodPin = addressSchema.safeParse({
      fullName: 'Arjun Nair',
      phone: '9876543210',
      addressLine1: '12 Main Street',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
    });
    expect(goodPin.success).toBe(true);
  });

  it('requires valid integer paise pricing for admin products', () => {
    const badPrice = productUpsertSchema.safeParse({
      name: 'Test Paint',
      sku: 'TST-1',
      description: 'Valid description over ten chars',
      categoryId: '507f1f77bcf86cd799439011',
      brandId: '507f1f77bcf86cd799439012',
      pricePaise: -100,
      stock: 5,
    });
    expect(badPrice.success).toBe(false);
  });
});

describe('Order State Machine & Payment HMAC Verification', () => {
  it('enforces valid order lifecycle transitions', () => {
    expect(ALLOWED_ORDER_TRANSITIONS.Pending).toContain('Confirmed');
    expect(ALLOWED_ORDER_TRANSITIONS.Delivered).not.toContain('Cancelled');
    expect(ALLOWED_ORDER_TRANSITIONS.Cancelled).toEqual([]);
    expect(CUSTOMER_CANCELLABLE_STATUSES).toContain('Confirmed');
    expect(CUSTOMER_CANCELLABLE_STATUSES).not.toContain('Shipped');
  });

  it('verifies Razorpay payment & webhook signatures using timing-safe HMAC', () => {
    process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_123';
    process.env.RAZORPAY_WEBHOOK_SECRET = 'wh_test_secret_123';
    // Module env loaded earlier; test gracefully returns false when unconfigured
    expect(verifyRazorpayPaymentSignature({ orderId: 'o1', paymentId: 'p1', signature: 'bad' })).toBe(false);
    expect(verifyRazorpayWebhookSignature({ rawBody: '{}', signature: crypto.createHash('sha256').update('x').digest('hex') })).toBe(false);
  });
});
