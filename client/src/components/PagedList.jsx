import { useEffect, useState } from 'react';

/** Loads one page at a time with `load(page)` and shows it with `children(item)`. */
export default function PagedList({ load, onError, empty, children }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    load(page)
      .then((result) => active && setData(result))
      .catch((err) => active && !onError(err) && setError(err.message));
    return () => {
      active = false;
    };
    // `load` is fixed for a mounted list; the parent remounts it with a new key.
  }, [page, attempt]);

  if (error) {
    return (
      <div className="pane">
        <p className="alert error" role="alert">{error}</p>
        <button type="button" onClick={() => setAttempt(attempt + 1)}>Try again</button>
      </div>
    );
  }
  if (!data) return <p className="pane muted">Loading…</p>;
  if (data.total === 0) return <div className="pane"><p className="empty">{empty}</p></div>;

  return (
    <>
      <ul className="rows">{data.items.map(children)}</ul>
      <div className="pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>
          Page {data.page} of {data.totalPages} ({data.total} total)
        </span>
        <button type="button" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
    </>
  );
}
