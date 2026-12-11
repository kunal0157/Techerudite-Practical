import { useState } from 'react';
import PagedList from './PagedList.jsx';

export default function PeriodList({ title, load, empty, onError, children }) {
  const [when, setWhen] = useState('upcoming');
  return (
    <section className="panel">
      <div className="list-head">
        <h1>{title}</h1>
        <div className="toggle">
          {['upcoming', 'past'].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={when === value}
              onClick={() => setWhen(value)}
            >
              {value === 'upcoming' ? 'Upcoming' : 'Past'}
            </button>
          ))}
        </div>
      </div>
      <PagedList key={when} load={(page) => load(when, page)} onError={onError} empty={empty(when)}>
        {children}
      </PagedList>
    </section>
  );
}
