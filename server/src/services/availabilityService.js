import { AppError, isDuplicateKey } from '../utils/errors.js';
import { isPast, nowIn, toMinutes, toTime } from '../utils/time.js';

export function createAvailabilityService({ Availability, timeZone, clock = () => new Date() }) {
  /** Adds a window only if it overlaps none on that date, in a single atomic update. */
  const pushWindow = (userId, date, window) =>
    Availability.updateOne(
      {
        userId,
        date,
        windows: { $not: { $elemMatch: { start: { $lt: window.end }, end: { $gt: window.start } } } },
      },
      { $push: { windows: window } },
      { upsert: true },
    );

  return {
    async add(userId, { date, start, end }) {
      const window = { start: toMinutes(start), end: toMinutes(end) };
      if (isPast(date, window.start, nowIn(timeZone, clock()))) {
        throw new AppError(400, 'Start time must be in the future');
      }

      // Duplicate key can mean either an overlapping window or a concurrent upsert for the same date; retry once.
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          await pushWindow(userId, date, window);
          return { date, start: toTime(window.start), end: toTime(window.end) };
        } catch (err) {
          if (!isDuplicateKey(err)) throw err;
        }
      }
      throw new AppError(409, 'This time overlaps an availability you already saved for this date');
    },
  };
}
