import { nowIn, toTime } from '../utils/time.js';

/** Read-only, paginated views of a host's own data. */
export function createScheduleService({
  Availability,
  Booking,
  BookingLink,
  timeZone,
  clock = () => new Date(),
}) {
  const paginate = async (Model, filter, sort, { page, limit }) => {
    const [docs, total] = await Promise.all([
      Model.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Model.countDocuments(filter),
    ]);
    return { docs, page, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
  };

  /** Upcoming is soonest first, past is most recent first. */
  const period = (when) => {
    const { date } = nowIn(timeZone, clock());
    return when === 'past'
      ? { range: { $lt: date }, direction: -1 }
      : { range: { $gte: date }, direction: 1 };
  };

  return {
    async availability(userId, { when, ...paging }) {
      const { range, direction } = period(when);
      const { docs, ...meta } = await paginate(
        Availability,
        { userId, date: range },
        { date: direction },
        paging,
      );
      const items = docs.map(({ date, windows }) => ({
        date,
        windows: [...windows]
          .sort((a, b) => a.start - b.start)
          .map(({ start, end }) => ({ start: toTime(start), end: toTime(end) })),
      }));
      return { items, ...meta };
    },

    async bookings(userId, { when, ...paging }) {
      const { range, direction } = period(when);
      const links = await BookingLink.find({ userId }).select('_id token').lean();
      const tokens = new Map(links.map((link) => [String(link._id), link.token]));
      const { docs, ...meta } = await paginate(
        Booking,
        { linkId: { $in: links.map((link) => link._id) }, date: range },
        { date: direction, start: direction },
        paging,
      );
      const items = docs.map((booking) => ({
        id: String(booking._id),
        date: booking.date,
        start: toTime(booking.start),
        end: toTime(booking.end),
        name: booking.name,
        email: booking.email,
        token: tokens.get(String(booking.linkId)),
      }));
      return { items, ...meta };
    },

    async links(userId, paging) {
      const { docs, ...meta } = await paginate(BookingLink, { userId }, { createdAt: -1 }, paging);
      const items = docs.map(({ token, createdAt }) => ({ token, createdAt }));
      return { items, ...meta };
    },
  };
}
