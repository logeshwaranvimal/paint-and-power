import crypto from 'crypto';
import { COOKIE_NAMES } from '../constants/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/http.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const EXEMPT_PATHS = new Set([
  '/api/v1/payments/webhook',
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/v1/auth/verify-email',
  '/api/v1/contact',
  '/api/v1/newsletter/subscribe',
  '/api/v1/newsletter/unsubscribe',
]);

export function issueCsrfCookie(res) {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie(COOKIE_NAMES.CSRF, token, {
    httpOnly: false,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (EXEMPT_PATHS.has(req.originalUrl.split('?')[0])) return next();

  // Only enforce double-submit CSRF when auth cookies are present (not pure Bearer/test requests)
  const hasAuthCookie = Boolean(
    req.cookies && (req.cookies[COOKIE_NAMES.ACCESS] || req.cookies[COOKIE_NAMES.REFRESH])
  );
  if (!hasAuthCookie) return next();

  const cookieToken = req.cookies[COOKIE_NAMES.CSRF];
  const headerToken = req.headers['x-csrf-token'];

  if (
    !cookieToken ||
    !headerToken ||
    typeof headerToken !== 'string' ||
    cookieToken.length !== headerToken.length ||
    !crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
  ) {
    return next(new AppError('Invalid or missing CSRF token.', 403));
  }

  return next();
}
