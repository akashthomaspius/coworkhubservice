const { User } = require('../models');
const { verifyAccessToken } = require('../utils/jwt');

// Protect — require valid access token
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const user = await User.findByPk(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User not found or inactive' });
    }
    if (user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({ success: false, message: 'Password changed. Please log in again.' });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

// Optional auth — attach user if token present, else continue
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const decoded = verifyAccessToken(authHeader.split(' ')[1]);
      req.user = await User.findByPk(decoded.id);
    }
  } catch (_) { /* ignore */ }
  next();
};

// Role check — exact match
const roles = (...allowed) => (req, res, next) => {
  if (!allowed.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  }
  next();
};

// Minimum role level
const ROLE_LEVELS = { staff: 1, manager: 2, admin: 3, super_admin: 4 };
const atLeast = (minRole) => (req, res, next) => {
  if (ROLE_LEVELS[req.user.role] < ROLE_LEVELS[minRole]) {
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  }
  next();
};

// Center scope — filter data to user's assigned centers
const centerScope = (req, res, next) => {
  if (req.user.role !== 'super_admin') {
    const centerId = req.query.center || req.body.center;
    if (centerId && !req.user.canAccessCenter(centerId)) {
      return res.status(403).json({ success: false, message: 'Access to this center is not allowed' });
    }
  }
  next();
};

module.exports = { protect, optionalAuth, roles, atLeast, centerScope };
