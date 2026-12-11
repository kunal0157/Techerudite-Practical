import { api } from '../lib/api.js';
import HostLayout from '../components/HostLayout.jsx';
import PeriodList from '../components/PeriodList.jsx';
import { formatDate, formatTime } from '../lib/time.js';

export default function MyAvailability() {
  return (
    <HostLayout>
      {({ onError }) => (
        <PeriodList
          title="My availability"
          load={api.listAvailability}
          onError={onError}
          empty={(when) => `No ${when} dates.`}
        >
          {(day) => (
            <li key={day.date}>
              <strong>{formatDate(day.date)}</strong>
              <div className="windows">
                {day.windows.map((w) => (
                  <span key={w.start}>
                    {formatTime(w.start)} to {formatTime(w.end)}
                  </span>
                ))}
              </div>
            </li>
          )}
        </PeriodList>
      )}
    </HostLayout>
  );
}
