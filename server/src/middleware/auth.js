import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

const COOKIE = 'session';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.cookieSecure,
  path: '/',
};
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** `storeKey` ties a login to the storage that holds the account. */
export function createAuth(storeKey) {
  return {
    startSession(res, userId) {
      const token = jwt.sign({ sub: userId, store: storeKey }, config.jwtSecret, { expiresIn: '1d' });
      res.cookie(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE_MS });
    },

    endSession: (res) => res.clearCookie(COOKIE, cookieOptions),

    requireAuth(req, res, next) {
      try {
        const payload = jwt.verify(req.cookies?.[COOKIE] ?? '', config.jwtSecret, {
          algorithms: ['HS256'],
        });
        if (payload.store !== storeKey) throw new Error('storage changed');
        req.userId = payload.sub;
        return next();
      } catch {
        return next(new AppError(401, 'Please log in to continue'));
      }
    },
  };
}
