export const SLOT_MINUTES = 30;

export const toMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export const toTime = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

/** Current date (YYYY-MM-DD) and minute of day in the given time zone. */
export function nowIn(timeZone, instant = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export const isPast = (date, minutes, now) =>
  date < now.date || (date === now.date && minutes <= now.minutes);

/** Bookable slot start times: inside a window, not booked, not in the past. */
export function freeSlots({ date, windows, bookedStarts = [], now }) {
  const booked = new Set(bookedStarts);
  const slots = [];
  for (const { start, end } of windows) {
    for (let at = start; at + SLOT_MINUTES <= end; at += SLOT_MINUTES) {
      if (!booked.has(at) && !isPast(date, at, now)) slots.push(at);
    }
  }
  return slots.sort((a, b) => a - b);
}
