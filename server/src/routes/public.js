import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import { bookingSchema, dateQuerySchema, monthQuerySchema } from '../validation/schemas.js';

export function publicRoutes(bookingService) {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: { error: { message: 'Too many bookings from this network. Try again later.' } },
  });

  router.get('/:token/dates', validate(monthQuerySchema, 'query'), async (req, res) => {
    res.json(await bookingService.availableDates(req.params.token, req.valid.month));
  });

  router.get('/:token/slots', validate(dateQuerySchema, 'query'), async (req, res) => {
    res.json(await bookingService.slots(req.params.token, req.valid.date));
  });

  router.post('/:token/bookings', limiter, validate(bookingSchema), async (req, res) => {
    const booking = await bookingService.book(req.params.token, req.valid);
    res.status(201).json({ booking });
  });

  return router;
}
