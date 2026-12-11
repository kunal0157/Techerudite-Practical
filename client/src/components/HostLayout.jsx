import { useEffect, useState } from 'react';
import { NavLink, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

const TABS = [
  ['/', 'Add availability'],
  ['/bookings', 'Bookings'],
  ['/availability', 'My availability'],
  ['/links', 'My links'],
];

/** Header, tabs and login check shared by all host pages. */
export default function HostLayout({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(undefined); // undefined: checking, null: logged out
  const [error, setError] = useState('');

  // Returns true when the error was an expired login and has been handled.
  const onError = (err) => {
    if (err.status !== 401) return false;
    setUser(null);
    return true;
  };

  useEffect(() => {
    api
      .me()
      .then(({ user: me }) => setUser(me))
      .catch((err) => (err.status === 401 ? setUser(null) : setError(err.message)));
  }, []);

  if (error) return <p className="alert error narrow" role="alert">{error}</p>;
  if (user === undefined) return <p className="narrow center">Loading…</p>;
  if (user === null) return <Navigate to="/login" replace />;

  async function logout() {
    try {
      await api.logout();
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <span className="brand">Mini Calendly</span>
        <span className="who">
          Signed in as {user.name}
          <button type="button" className="link" onClick={logout}>
            Log out
          </button>
        </span>
      </header>
      <nav className="tabs">
        {TABS.map(([to, label]) => (
          <NavLink key={to} to={to} end>
            {label}
          </NavLink>
        ))}
      </nav>
      {children({ user, onError })}
    </main>
  );
}
