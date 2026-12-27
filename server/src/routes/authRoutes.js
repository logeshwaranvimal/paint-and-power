import { Router } from 'express';
import * as authCtrl from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), authCtrl.register);
router.post('/login', authLimiter, validate(loginSchema), authCtrl.login);
router.post('/logout', authCtrl.logout);
router.post('/refresh', authLimiter, authCtrl.refresh);
router.get('/me', requireAuth, authCtrl.me);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), authCtrl.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authCtrl.resetPassword);
router.post('/verify-email', authLimiter, authCtrl.verifyEmail);
router.post('/change-password', requireAuth, validate(changePasswordSchema), authCtrl.changePassword);

export default router;
