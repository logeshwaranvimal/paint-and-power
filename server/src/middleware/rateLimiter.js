import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max: env.isTest ? 10000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message,
    },
  });

export const apiLimiter = createLimiter(
  15 * 60 * 1000,
  600,
  'Too many requests. Please slow down and try again shortly.'
);

export const authLimiter = createLimiter(
  15 * 60 * 1000,
  30,
  'Too many authentication attempts. Please try again in 15 minutes.'
);

export const contactLimiter = createLimiter(
  60 * 60 * 1000,
  15,
  'Too many messages submitted. Please try again later.'
);

export const paymentLimiter = createLimiter(
  15 * 60 * 1000,
  40,
  'Too many payment requests. Please wait a moment and retry.'
);
