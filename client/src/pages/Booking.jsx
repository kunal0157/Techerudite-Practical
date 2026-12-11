import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import Calendar from '../components/Calendar.jsx';
import { loadMine, rememberMine } from '../lib/myBookings.js';
import { formatDate, formatTime, now } from '../lib/time.js';
import NotFound from './NotFound.jsx';

export default function Booking() {
  const { token } = useParams();
  const [mine, setMine] = useState(() => loadMine(token));
  const currentMonth = now().date.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [calendar, setCalendar] = useState(null); // { dates, timeZone }
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState(null); // null: loading
  const [slot, setSlot] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);
  // Only the newest request may update the screen when the user clicks quickly.
  const latestDates = useRef(0);
  const latestSlots = useRef(0);

  const fail = useCallback((err) => {
    if (err.status === 404) setNotFound(true);
    else setMessage({ type: 'error', text: err.message });
  }, []);

  const loadDates = useCallback(async () => {
    const id = ++latestDates.current;
    setCalendar(null);
    try {
      const data = await api.dates(token, month);
      if (id === latestDates.current) setCalendar(data);
    } catch (err) {
      if (id === latestDates.current) {
        setCalendar({ dates: [] });
        fail(err);
      }
    }
  }, [token, month, fail]);

  const loadSlots = useCallback(
    async (value) => {
      const id = ++latestSlots.current;
      setSlot('');
      setSlots(null);
      try {
        const data = await api.slots(token, value);
        if (id === latestSlots.current) setSlots(data.slots);
      } catch (err) {
        if (id === latestSlots.current) {
          setSlots([]);
          fail(err);
        }
      }
    },
    [token, fail],
  );

  useEffect(() => {
    loadDates();
  }, [loadDates]);

  if (notFound) return <NotFound />;

  async function book(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const { booking } = await api.book(token, { date, start: slot, name, email });
      setMine(rememberMine(token, { ...booking, name }));
      setMessage({
        type: 'success',
        text: `Booked: ${formatDate(booking.date)}, ${formatTime(booking.start)} – ${formatTime(booking.end)}`,
      });
      await Promise.all([loadSlots(date), loadDates()]);
    } catch (err) {
      fail(err);
      // Someone else took the slot: show what is still free.
      if (err.status === 409) await Promise.all([loadSlots(date), loadDates()]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="booking panel">
        <aside className="ticket">
          <span className="brand">Mini Calendly</span>
          <h1>Book a time</h1>
          <dl>
            <div>
              <dt>Length</dt>
              <dd>30 minutes</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{date ? formatDate(date) : 'Not chosen yet'}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{slot ? formatTime(slot) : 'Not chosen yet'}</dd>
            </div>
            {calendar?.timeZone && (
              <div>
                <dt>Time zone</dt>
                <dd>{calendar.timeZone}</dd>
              </div>
            )}
          </dl>
          {mine.length > 0 && (
            <div className="mine">
              <h2>Your bookings</h2>
              <ul>
                {mine.map((item) => (
                  <li key={`${item.date}-${item.start}`}>
                    <strong>{formatDate(item.date)}</strong>
                    <span>
                      {formatTime(item.start)} to {formatTime(item.end)}, {item.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {message && (
            <p className={`alert ${message.type}`} role="alert">
              {message.text}
            </p>
          )}
        </aside>

        <section className="pane">
          <h2>Select a date</h2>
          <Calendar
            month={month}
            minMonth={currentMonth}
            today={now().date}
            onMonthChange={setMonth}
            selected={date}
            onSelect={(value) => {
              setDate(value);
              setMessage(null);
              loadSlots(value);
            }}
            isEnabled={(value) => Boolean(calendar?.dates.includes(value))}
          />
          {!calendar && <p className="muted">Loading dates…</p>}
          {calendar?.dates.length === 0 && (
            <p className="empty">No free dates this month. Try the next one.</p>
          )}
        </section>

        <section className="pane">
          <h2>Select a time</h2>
          {!date && <p className="empty">Choose a highlighted date to see free times.</p>}
          {date && <p className="picked">{formatDate(date)}</p>}
          {date && slots === null && <p className="muted">Loading times…</p>}
          {date && slots?.length === 0 && <p className="empty">No times left on this date.</p>}
          {date && slots?.length > 0 && (
            <div className="chips">
              {slots.map((value) => (
                <button
                  key={value}
                  type="button"
                  data-slot={value}
                  className={value === slot ? 'chip selected' : 'chip'}
                  aria-pressed={value === slot}
                  onClick={() => {
                    setSlot(value);
                    setMessage(null);
                  }}
                >
                  {formatTime(value)}
                </button>
              ))}
            </div>
          )}

          {slot && (
            <form className="details" onSubmit={book}>
              <label>
                Your name
                <input name="name" value={name} required minLength={2} maxLength={60}
                  autoComplete="name" onChange={(e) => setName(e.target.value)} />
              </label>
              <label>
                Your email
                <input name="email" type="email" value={email} required autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)} />
              </label>
              <button className="primary wide" disabled={busy}>
                {busy ? 'Booking…' : `Book ${formatTime(slot)}`}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
