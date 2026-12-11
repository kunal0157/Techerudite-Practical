export const TIME_ZONE = import.meta.env?.VITE_APP_TIMEZONE || 'Asia/Kolkata';

export const toMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** "14:30" -> "2:30 PM" */
export const formatTime = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
};

export const formatDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** Current date and time in the configured app time zone. */
export function now() {
  const text = new Date().toLocaleString('sv-SE', { timeZone: TIME_ZONE });
  const [date, time] = text.split(' ');
  return { date, minutes: toMinutes(time) };
}
