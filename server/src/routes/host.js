import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { availabilitySchema, pageQuerySchema } from '../validation/schemas.js';

export function hostRoutes({ availabilityService, bookingService, scheduleService, requireAuth }) {
  const router = Router();

  const list = (path, load) =>
    router.get(path, requireAuth, validate(pageQuerySchema, 'query'), async (req, res) => {
      res.json(await load(req.userId, req.valid));
    });

  list('/availability', (userId, query) => scheduleService.availability(userId, query));
  list('/bookings', (userId, query) => scheduleService.bookings(userId, query));
  list('/links', (userId, query) => scheduleService.links(userId, query));

  router.post('/availability', requireAuth, validate(availabilitySchema), async (req, res) => {
    const availability = await availabilityService.add(req.userId, req.valid);
    res.status(201).json({ availability });
  });

  router.post('/links', requireAuth, async (req, res) => {
    res.status(201).json(await bookingService.createLink(req.userId));
  });

  return router;
}
