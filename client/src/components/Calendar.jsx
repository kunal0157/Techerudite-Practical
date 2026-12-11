const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const shiftMonth = (month, delta) => {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon - 1 + delta, 1)).toISOString().slice(0, 7);
};

export default function Calendar({ month, minMonth, onMonthChange, selected, onSelect, isEnabled, today }) {
  const [year, mon] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, mon - 1, 1));
  const blanks = (first.getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const title = first.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <div className="calendar">
      <div className="calendar-header">
        <button
          type="button"
          className="icon"
          aria-label="Previous month"
          disabled={month <= minMonth}
          onClick={() => onMonthChange(shiftMonth(month, -1))}
        >
          ‹
        </button>
        <strong aria-live="polite">{title}</strong>
        <button
          type="button"
          className="icon"
          aria-label="Next month"
          onClick={() => onMonthChange(shiftMonth(month, 1))}
        >
          ›
        </button>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <span key={day} className="weekday">
            {day}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: dayCount }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, '0')}`;
          return (
            <button
              key={date}
              type="button"
              data-date={date}
              className={['day', date === selected && 'selected', date === today && 'today']
                .filter(Boolean)
                .join(' ')}
              aria-pressed={date === selected}
              disabled={!isEnabled(date)}
              onClick={() => onSelect(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
