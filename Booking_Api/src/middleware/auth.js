const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.requireAuth = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError('Authentication required', 401);
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { throw new AppError('Invalid or expired token', 401); }
  const user = await User.findById(payload.sub).populate('role', 'name');
  if (!user) throw new AppError('Account no longer exists', 401);
  req.user = user;
  next();
});

exports.requireAdmin = (req, res, next) => {
  if (req.user?.role?.name !== 'admin') return next(new AppError('Admin access required', 403));
  next();
};
