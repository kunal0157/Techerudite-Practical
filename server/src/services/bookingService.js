import { randomBytes } from 'node:crypto';
import { AppError, isDuplicateKey } from '../utils/errors.js';
import { SLOT_MINUTES, freeSlots, nowIn, toMinutes, toTime } from '../utils/time.js';

export function createBookingService({
  Availability,
  Booking,
  BookingLink,
  timeZone,
  clock = () => new Date(),
}) {
  const findLink = async (token) => {
    const link = await BookingLink.findOne({ token }).lean();
    if (!link) throw new AppError(404, 'Booking link not found');
    return link;
  };

  const slotsFor = async (link, date, now) => {
    const [day, bookings] = await Promise.all([
      Availability.findOne({ userId: link.userId, date }).lean(),
      Booking.find({ linkId: link._id, date }).select('start').lean(),
    ]);
    if (!day) return [];
    return freeSlots({ date, windows: day.windows, bookedStarts: bookings.map((b) => b.start), now });
  };

  return {
    async createLink(userId) {
      const link = await BookingLink.create({ userId, token: randomBytes(12).toString('base64url') });
      return { token: link.token };
    },

    linkExists: async (token) => Boolean(await BookingLink.exists({ token })),

    /** Dates of one month that still have at least one free slot. */
    async availableDates(token, month) {
      const link = await findLink(token);
      const now = nowIn(timeZone, clock());
      const first = `${month}-01`;
      const from = first > now.date ? first : now.date;
      const to = `${month}-31`;
      if (from > to) return { today: now.date, timeZone, dates: [] };

      const range = { $gte: from, $lte: to };
      const [days, bookings] = await Promise.all([
        Availability.find({ userId: link.userId, date: range }).lean(),
        Booking.find({ linkId: link._id, date: range }).select('date start').lean(),
      ]);

      const bookedByDate = new Map();
      for (const { date, start } of bookings) {
        bookedByDate.set(date, [...(bookedByDate.get(date) ?? []), start]);
      }

      const dates = days
        .filter(
          ({ date, windows }) =>
            freeSlots({ date, windows, bookedStarts: bookedByDate.get(date), now }).length > 0,
        )
        .map((day) => day.date)
        .sort();
      return { today: now.date, timeZone, dates };
    },

    async slots(token, date) {
      const link = await findLink(token);
      const slots = await slotsFor(link, date, nowIn(timeZone, clock()));
      return { date, slots: slots.map(toTime) };
    },

    async book(token, { date, start, name, email }) {
      const link = await findLink(token);
      const startMinutes = toMinutes(start);
      const free = await slotsFor(link, date, nowIn(timeZone, clock()));
      const taken = new AppError(409, 'This slot is no longer available. Please pick another one.');
      if (!free.includes(startMinutes)) throw taken;

      try {
        await Booking.create({
          linkId: link._id,
          date,
          start: startMinutes,
          end: startMinutes + SLOT_MINUTES,
          name,
          email,
        });
      } catch (err) {
        // Someone else booked it between the check above and this insert.
        if (isDuplicateKey(err)) throw taken;
        throw err;
      }
      return { date, start: toTime(startMinutes), end: toTime(startMinutes + SLOT_MINUTES) };
    },
  };
}
