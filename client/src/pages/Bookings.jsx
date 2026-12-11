import { api } from '../lib/api.js';
import HostLayout from '../components/HostLayout.jsx';
import PeriodList from '../components/PeriodList.jsx';
import { formatDate, formatTime } from '../lib/time.js';

export default function Bookings() {
  return (
    <HostLayout>
      {({ onError }) => (
        <PeriodList
          title="Bookings"
          load={api.listBookings}
          onError={onError}
          empty={(when) => `No ${when} bookings.`}
        >
          {(booking) => (
            <li key={booking.id}>
              <div>
                <strong>{formatDate(booking.date)}</strong>
                <span>
                  {formatTime(booking.start)} to {formatTime(booking.end)}
                </span>
              </div>
              <div>
                <strong>{booking.name}</strong>
                <a href={`mailto:${booking.email}`}>{booking.email}</a>
              </div>
              <a href={`/book/${booking.token}`} target="_blank" rel="noreferrer">
                View link
              </a>
            </li>
          )}
        </PeriodList>
      )}
    </HostLayout>
  );
}
