import { AppError } from '../utils/errors.js';

export const apiNotFound = (req, res, next) => next(new AppError(404, 'Not found'));

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }
  // Errors from the body parser (bad JSON, payload too large) carry their own status.
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: { message: 'Invalid request' } });
  }
  console.error(err);
  return res.status(500).json({ error: { message: 'Something went wrong. Please try again.' } });
}
