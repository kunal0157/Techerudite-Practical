import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validation/schemas.js';

export function authRoutes(authService, { startSession, endSession, requireAuth }) {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    message: { error: { message: 'Too many attempts. Try again in a few minutes.' } },
  });

  router.post('/register', limiter, validate(registerSchema), async (req, res) => {
    const user = await authService.register(req.valid);
    startSession(res, user.id);
    res.status(201).json({ user });
  });

  router.post('/login', limiter, validate(loginSchema), async (req, res) => {
    const user = await authService.login(req.valid);
    startSession(res, user.id);
    res.json({ user });
  });

  router.post('/logout', (req, res) => {
    endSession(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth, async (req, res) => {
    res.json({ user: await authService.findById(req.userId) });
  });

  return router;
}
