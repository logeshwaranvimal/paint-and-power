import bcrypt from 'bcrypt';
import { COOKIE_NAMES, ROLES } from '../constants/index.js';
import { env } from '../config/env.js';
import {
  EmailVerificationToken,
  PasswordResetToken,
  Session,
  User,
} from '../models/index.js';
import { issueCsrfCookie } from '../middleware/csrf.js';
import { sendEmail } from '../services/emailService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/http.js';
import {
  generateRandomToken,
  parseDurationMs,
  sha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

const BCRYPT_ROUNDS = env.isTest ? 6 : 12;

function setAuthCookies(res, accessToken, refreshToken) {
  const cookieBase = {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
  };

  res.cookie(COOKIE_NAMES.ACCESS, accessToken, {
    ...cookieBase,
    path: '/',
    maxAge: parseDurationMs(env.ACCESS_TOKEN_TTL),
  });

  res.cookie(COOKIE_NAMES.REFRESH, refreshToken, {
    ...cookieBase,
    path: '/api/v1/auth',
    maxAge: parseDurationMs(env.REFRESH_TOKEN_TTL),
  });

  return issueCsrfCookie(res);
}

function clearAuthCookies(res) {
  const base = {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
  };
  res.clearCookie(COOKIE_NAMES.ACCESS, { ...base, path: '/' });
  res.clearCookie(COOKIE_NAMES.REFRESH, { ...base, path: '/api/v1/auth' });
  res.clearCookie(COOKIE_NAMES.CSRF, { path: '/' });
}

async function createSessionAndTokens(user, req, res) {
  const refreshTtlMs = parseDurationMs(env.REFRESH_TOKEN_TTL);
  const expiresAt = new Date(Date.now() + refreshTtlMs);

  const session = new Session({
    userId: user._id,
    refreshTokenHash: sha256(generateRandomToken(32)),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    ipAddress: req.ip || '',
    expiresAt,
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, session._id);
  session.refreshTokenHash = sha256(refreshToken);
  await session.save();

  const csrfToken = setAuthCookies(res, accessToken, refreshToken);
  return { csrfToken };
}

export const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  // Public registration NEVER grants admin privileges
  const user = await User.create({
    firstName,
    lastName,
    email,
    phone,
    passwordHash,
    role: ROLES.CUSTOMER,
    lastLoginAt: new Date(),
  });

  // Create verification token (emailed only if SMTP configured)
  const verifyToken = generateRandomToken(32);
  await EmailVerificationToken.create({
    userId: user._id,
    tokenHash: sha256(verifyToken),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  await sendEmail({
    to: user.email,
    subject: 'Verify your Paint & Power account',
    text: `Welcome to Paint & Power! Verify your email using token: ${verifyToken}`,
  });

  const { csrfToken } = await createSessionAndTokens(user, req, res);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully.',
    data: { user: user.toSafeJSON(), csrfToken },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('This account has been suspended. Please contact support.', 403);
  }

  user.lastLoginAt = new Date();
  await user.save();

  const { csrfToken } = await createSessionAndTokens(user, req, res);

  return sendSuccess(res, {
    message: 'Logged in successfully.',
    data: { user: user.toSafeJSON(), csrfToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[COOKIE_NAMES.REFRESH];
  if (refreshToken) {
    await Session.updateOne(
      { refreshTokenHash: sha256(refreshToken), revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }
  clearAuthCookies(res);
  return sendSuccess(res, { message: 'Logged out successfully.' });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[COOKIE_NAMES.REFRESH];
  if (!rawToken) {
    clearAuthCookies(res);
    throw new AppError('Refresh token missing. Please log in again.', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawToken);
  } catch {
    clearAuthCookies(res);
    throw new AppError('Invalid or expired refresh token.', 401);
  }

  const tokenHash = sha256(rawToken);
  const session = await Session.findOne({ refreshTokenHash: tokenHash });

  if (!session) {
    clearAuthCookies(res);
    throw new AppError('Session not found. Please log in again.', 401);
  }

  // Reuse detection: if already revoked, invalidate all sessions for that user
  if (session.revokedAt) {
    await Session.updateMany(
      { userId: session.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    clearAuthCookies(res);
    throw new AppError('Session compromised or expired. Please log in again.', 401);
  }

  if (session.expiresAt < new Date()) {
    session.revokedAt = new Date();
    await session.save();
    clearAuthCookies(res);
    throw new AppError('Session expired. Please log in again.', 401);
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    clearAuthCookies(res);
    throw new AppError('Account unavailable.', 401);
  }

  // Rotate refresh token
  const newSession = new Session({
    userId: user._id,
    refreshTokenHash: sha256(generateRandomToken(32)),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    ipAddress: req.ip || '',
    expiresAt: new Date(Date.now() + parseDurationMs(env.REFRESH_TOKEN_TTL)),
  });

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user, newSession._id);
  const newHash = sha256(newRefreshToken);
  newSession.refreshTokenHash = newHash;
  await newSession.save();

  session.revokedAt = new Date();
  session.replacedByTokenHash = newHash;
  await session.save();

  const csrfToken = setAuthCookies(res, newAccessToken, newRefreshToken);

  return sendSuccess(res, {
    message: 'Session refreshed.',
    data: { user: user.toSafeJSON(), csrfToken },
  });
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    data: { user: req.user.toSafeJSON() },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  let devPreviewToken = null;
  if (user && user.isActive) {
    await PasswordResetToken.deleteMany({ userId: user._id, usedAt: null });
    const rawToken = generateRandomToken(32);
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const resetUrl = `${env.clientOrigins[0]}/reset-password?token=${rawToken}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Reset your Paint & Power password',
      text: `Use the link below within 30 minutes to reset your password:\n${resetUrl}`,
    });
    if (!emailResult.sent && env.isDev) {
      devPreviewToken = rawToken;
    }
  }

  // Generic message prevents account enumeration
  return sendSuccess(res, {
    message:
      'If an account exists for this email, password reset instructions have been prepared.',
    data: {
      emailConfigured: env.smtpEnabled,
      ...(devPreviewToken ? { devResetToken: devPreviewToken } : {}),
    },
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const record = await PasswordResetToken.findOne({
    tokenHash: sha256(token),
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new AppError('Reset link is invalid or has expired.', 400);
  }

  const user = await User.findById(record.userId);
  if (!user) {
    throw new AppError('Account not found.', 404);
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await user.save();

  record.usedAt = new Date();
  await record.save();

  // Revoke all active sessions on password reset
  await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  clearAuthCookies(res);

  return sendSuccess(res, {
    message: 'Password reset successful. Please log in with your new password.',
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw new AppError('Verification token is required.', 400);

  const record = await EmailVerificationToken.findOne({
    tokenHash: sha256(token),
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new AppError('Verification token is invalid or has expired.', 400);
  }

  await User.updateOne({ _id: record.userId }, { $set: { isEmailVerified: true } });
  record.usedAt = new Date();
  await record.save();

  return sendSuccess(res, { message: 'Email verified successfully.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  // Revoke all existing sessions and issue a fresh one for this device
  await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  const { csrfToken } = await createSessionAndTokens(user, req, res);

  return sendSuccess(res, {
    message: 'Password updated successfully.',
    data: { csrfToken },
  });
});
