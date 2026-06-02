'use strict';
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { AuthError, ForbiddenError, BadRequestError } = require('../utils/errors');

/**
 * Optional authentication — populate req.user if a valid token is provided,
 * but never block the request when the token is missing or invalid.
 * Used by public catalog endpoints that need to know whether the caller is
 * an admin/staff so they can show inactive products.
 */
const authenticateOptional = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await User.findById(decoded.userId);
    if (user && !user.is_banned) {
      req.user = user;
      req.userId = user.id;
    }
  } catch { /* ignore — public endpoint, fall through as guest */ }
  next();
};

/**
 * Verify access JWT and attach user to req.user
 */
const authenticate = async (req, res, next) => {
  try {
    // Accept token from Authorization header only
    // (QR/receipt routes pre-process ?token= via allowQueryToken middleware in reservationRoutes.js)
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthError('Access denied. No token provided.', 'MISSING_TOKEN');
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await User.findById(decoded.userId);
    if (!user) throw new AuthError('User not found.', 'USER_NOT_FOUND');
    if (user.is_banned) throw new ForbiddenError('Your account has been suspended.', 'ACCOUNT_SUSPENDED');
    req.user = user;
    req.userId = user.id;
    next();
  } catch (err) {
    // JWT-specific errors are auto-translated by the global error handler too,
 // but we keep this branch so we don't double-log via `console.error`.
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AuthError('Invalid or expired token.', err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'));
    }
    next(err);
  }
};

/**
 * Verify refresh token (from request body)
 */
const verifyRefreshToken = (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new BadRequestError('Refresh token required.', 'REFRESH_TOKEN_REQUIRED');
    const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AuthError('Invalid or expired refresh token.', 'INVALID_REFRESH_TOKEN'));
    }
    next(err);
  }
};

/**
 * Role-based access control middleware factory.
 * Usage: requireRole('admin') or requireRole('admin', 'staff')
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AuthError('Authentication required.'));
  if (!roles.includes(req.user.role)) {
    return next(new ForbiddenError(`Access denied. Requires role: ${roles.join(' or ')}.`, 'ROLE_FORBIDDEN'));
  }
  next();
};

/** Shorthand kept for backward compatibility */
const requireAdmin = requireRole('admin');

module.exports = { authenticate, authenticateOptional, requireAdmin, requireRole, verifyRefreshToken };
