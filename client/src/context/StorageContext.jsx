import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const StorageContext = createContext({ temporary: false });
export const useStorage = () => useContext(StorageContext);

const REFRESH_MS = 10000;

export function StorageProvider({ children }) {
  const [status, setStatus] = useState(null); // { storage, connected }

  useEffect(() => {
    let active = true;
    const check = () =>
      api
        .status()
        .then((data) => active && setStatus(data))
        .catch(() => {});
    check();
    const timer = setInterval(check, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const temporary = status?.storage === 'session';
  const offline = status?.connected === false;

  return (
    <StorageContext.Provider value={{ temporary }}>
      {temporary && (
        <div className="banner warning" role="status">
          <strong>Demo mode.</strong> Anything you add now is temporary and may be cleared.
        </div>
      )}
      {offline && (
        <div className="banner danger" role="alert">
          <strong>We are having trouble connecting.</strong> Saving and booking are paused for now.
        </div>
      )}
      {children}
    </StorageContext.Provider>
  );
}
