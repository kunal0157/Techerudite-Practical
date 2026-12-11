import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { createAuth } from './middleware/auth.js';
import { apiNotFound, errorHandler } from './middleware/error.js';
import { authRoutes } from './routes/auth.js';
import { hostRoutes } from './routes/host.js';
import { publicRoutes } from './routes/public.js';
import { AppError } from './utils/errors.js';

const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

export function createApp({ storage, authService, availabilityService, bookingService, scheduleService }) {
  const auth = createAuth(storage.key);
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  app.get('/api/status', (req, res) => {
    res.json({ storage: storage.mode, connected: storage.isConnected() });
  });

  // Fail fast with 503 if DB drops after startup rather than waiting on driver timeouts.
  app.use('/api', (req, res, next) => {
    if (storage.isConnected()) return next();
    return next(new AppError(503, 'The service is temporarily unavailable. Please try again shortly.'));
  });

  app.use('/api/auth', authRoutes(authService, auth));
  app.use('/api/public', publicRoutes(bookingService));
  app.use('/api', hostRoutes({
    availabilityService,
    bookingService,
    scheduleService,
    requireAuth: auth.requireAuth,
  }));
  app.use('/api', apiNotFound);

  // Serve built React app in production.
  if (existsSync(clientDist)) {
    const indexHtml = path.join(clientDist, 'index.html');
    app.use(express.static(clientDist, { index: false }));

    // Return real 404 status for unknown booking tokens in production.
    app.get('/book/:token', async (req, res) => {
      if (!storage.isConnected()) return res.status(503).sendFile(indexHtml);
      const found = await bookingService.linkExists(req.params.token);
      return res.status(found ? 200 : 404).sendFile(indexHtml);
    });
    app.get(['/', '/login', '/bookings', '/availability', '/links'], (req, res) => res.sendFile(indexHtml));
    app.use((req, res) => res.status(404).sendFile(indexHtml));
  }

  app.use(errorHandler);
  return app;
}
