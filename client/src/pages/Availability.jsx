import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import Calendar from '../components/Calendar.jsx';
import HostLayout from '../components/HostLayout.jsx';
import { useStorage } from '../context/StorageContext.jsx';
import { formatDate, formatTime, now, toMinutes } from '../lib/time.js';

const PRESETS = [
  { label: 'Morning', start: '10:00', end: '13:00' },
  { label: 'Afternoon', start: '14:00', end: '17:00' },
  { label: 'Evening', start: '18:00', end: '20:00' },
];

function validate(date, start, end) {
  if (!date) return 'Select a date';
  if (!start || !end) return 'Select start and end time';
  if (toMinutes(end) - toMinutes(start) < 30) {
    return 'End time must be at least 30 minutes after start time';
  }
  const current = now();
  if (date === current.date && toMinutes(start) <= current.minutes) {
    return 'Start time must be in the future';
  }
  return '';
}

export default function Availability() {
  return <HostLayout>{({ onError }) => <AddAvailability onError={onError} />}</HostLayout>;
}

function AddAvailability({ onError }) {
  const today = now().date;
  const { temporary } = useStorage();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [date, setDate] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [saved, setSaved] = useState([]);
  const [message, setMessage] = useState(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState('');

  const fail = (err) => {
    if (!onError(err)) setMessage({ type: 'error', text: err.message });
  };

  async function save(event) {
    event.preventDefault();
    const problem = validate(date, start, end);
    if (problem) return setMessage({ type: 'error', text: problem });
    setMessage(null);
    setBusy('save');
    try {
      const { availability } = await api.saveAvailability({ date, start, end });
      setSaved((list) =>
        [...list, availability].sort((a, b) =>
          `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`),
        ),
      );
      setStart('');
      setEnd('');
      setMessage({ type: 'success', text: 'Availability saved' });
    } catch (err) {
      fail(err);
    } finally {
      setBusy('');
    }
  }

  async function generateLink() {
    setMessage(null);
    setBusy('link');
    try {
      const { token } = await api.createLink();
      setLink(`${window.location.origin}/book/${token}`);
    } catch (err) {
      fail(err);
    } finally {
      setBusy('');
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage({ type: 'success', text: 'Link copied' });
    } catch {
      setMessage({ type: 'error', text: 'Could not copy. Select the link and copy it manually.' });
    }
  }

  return (
    <>
      <h1>When are you free?</h1>
      <p className="lead">Add your free hours, then share one link so people can book 30 minutes.</p>

      {message && (
        <p className={`alert ${message.type}`} role="alert">
          {message.text}
        </p>
      )}

      <div className="host-layout">
        <section className="panel editor" aria-label="Add availability">
          <div className="pane">
            <h2>Date</h2>
            <Calendar
              month={month}
              minMonth={today.slice(0, 7)}
              today={today}
              onMonthChange={setMonth}
              selected={date}
              onSelect={(value) => {
                setDate(value);
                setMessage(null);
              }}
              isEnabled={(value) => value >= today}
            />
          </div>

          <form className="pane" onSubmit={save} noValidate>
            <h2>Hours</h2>
            <p className="picked">{date ? formatDate(date) : 'Choose a date first'}</p>
            <div className="presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="preset"
                  disabled={!date}
                  onClick={() => {
                    setStart(preset.start);
                    setEnd(preset.end);
                    setMessage(null);
                  }}
                >
                  <strong>{preset.label}</strong>
                  <span>
                    {formatTime(preset.start)} to {formatTime(preset.end)}
                  </span>
                </button>
              ))}
            </div>
            <div className="time-row">
              <label>
                Start time
                <input name="start" type="time" value={start} disabled={!date}
                  onChange={(e) => setStart(e.target.value)} />
              </label>
              <label>
                End time
                <input name="end" type="time" value={end} disabled={!date}
                  onChange={(e) => setEnd(e.target.value)} />
              </label>
            </div>
            <button className="primary wide" disabled={!date || busy === 'save'}>
              {busy === 'save' ? 'Saving…' : 'Save'}
            </button>
          </form>
        </section>

        <aside className="side">
          <section className="share-card">
            <h2>Your booking link</h2>
            <p>Anyone with the link can pick one of your free times.</p>
            <button type="button" className="accent wide" onClick={generateLink} disabled={busy === 'link'}>
              {busy === 'link' ? 'Generating…' : 'Generate link'}
            </button>
            {link && (
              <div className="share">
                <input readOnly value={link} aria-label="Booking link" onFocus={(e) => e.target.select()} />
                <button type="button" onClick={copy}>
                  Copy
                </button>
                <a href={link} target="_blank" rel="noreferrer">
                  Open booking page
                </a>
                {temporary && <p>This is a temporary demo link.</p>}
              </div>
            )}
          </section>

          <section className="panel pane">
            <h2>Just added</h2>
            <p className="muted">
              See every date under <Link to="/availability">My availability</Link>.
            </p>
            {saved.length === 0 ? (
              <p className="empty">Pick a date and add your hours.</p>
            ) : (
              <ul className="saved">
                {saved.map((item) => (
                  <li key={`${item.date}-${item.start}`}>
                    <strong>{formatDate(item.date)}</strong>
                    <span>
                      {formatTime(item.start)} to {formatTime(item.end)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
