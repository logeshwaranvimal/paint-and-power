import { COOKIE_NAMES } from '../constants/index.js';
import { User } from '../models/index.js';
import { AppError } from '../utils/http.js';
import { verifyAccessToken } from '../utils/tokens.js';

function extractAccessToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAMES.ACCESS]) {
    return req.cookies[COOKIE_NAMES.ACCESS];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(new AppError('Session expired or invalid token.', 401));
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return next(new AppError('Account unavailable or deactivated.', 401));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) return next();
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  return next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    return next();
  };
}
