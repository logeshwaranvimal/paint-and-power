import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { sanitizeInput } from './middleware/sanitize.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { csrfProtection, issueCsrfCookie } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { getStoreSettings } from './services/settingsService.js';
import { asyncHandler, sendSuccess } from './utils/http.js';
import authRoutes from './routes/authRoutes.js';
import catalogRoutes from './routes/catalogRoutes.js';
import commerceRoutes from './routes/commerceRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.clientOrigins.includes(origin) || env.isDev) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-Id'],
    })
  );

  app.use(compression());
  app.use(cookieParser());

  // Capture raw body for webhook HMAC verification
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        if (req.originalUrl?.includes('/payments/webhook')) {
          req.rawBody = buf.toString('utf8');
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeInput);

  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // Serve local dev uploads safely
  app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

  // Rate limit API
  app.use('/api/v1', apiLimiter);

  // System endpoints
  app.get('/api/v1/health', (_req, res) =>
    sendSuccess(res, {
      message: 'Paint & Power API is healthy.',
      data: { status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() },
    })
  );

  app.get('/api/v1/ready', (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    if (!dbReady) {
      return res.status(503).json({
        success: false,
        message: 'Database not ready',
        data: { dbState: mongoose.connection.readyState },
      });
    }
    return sendSuccess(res, {
      message: 'Service is ready.',
      data: { db: 'connected', razorpayEnabled: env.razorpayEnabled, smtpEnabled: env.smtpEnabled },
    });
  });

  app.get(
    '/api/v1/settings/public',
    asyncHandler(async (_req, res) => {
      const settings = await getStoreSettings();
      const csrfToken = issueCsrfCookie(res);
      return sendSuccess(res, {
        data: {
          settings: {
            storeName: settings.storeName,
            tagline: settings.tagline,
            supportEmail: settings.supportEmail,
            supportPhone: settings.supportPhone,
            businessAddress: settings.businessAddress,
            isDemoContact: settings.isDemoContact,
            freeShippingThresholdPaise: settings.freeShippingThresholdPaise,
            standardShippingChargePaise: settings.standardShippingChargePaise,
            taxRatePercent: settings.taxRatePercent,
            announcementBar: settings.announcementBar,
            returnPolicyDays: settings.returnPolicyDays,
            codEnabled: settings.codEnabled,
            razorpayEnabled: env.razorpayEnabled,
          },
          csrfToken,
        },
      });
    })
  );

  app.use('/api/v1', csrfProtection);

  // Feature routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1', catalogRoutes);
  app.use('/api/v1', commerceRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
