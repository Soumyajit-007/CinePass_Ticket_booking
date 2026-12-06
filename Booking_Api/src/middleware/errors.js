const AppError = require('../utils/AppError');

exports.notFound = (req, res, next) => next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

exports.errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  if (err.code === 11000) { statusCode = 409; message = 'A record with that value already exists'; }
  if (err.name === 'ValidationError') { statusCode = 400; message = err.message; }
  if (err.name === 'CastError') { statusCode = 400; message = 'Invalid resource ID'; }
  if (process.env.NODE_ENV === 'production' && statusCode === 500) message = 'Internal server error';
  res.status(statusCode).json({ success: false, message });
};
