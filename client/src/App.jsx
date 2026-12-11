import { Route, Routes } from 'react-router-dom';
import { StorageProvider } from './context/StorageContext.jsx';
import Auth from './pages/Auth.jsx';
import Availability from './pages/Availability.jsx';
import Bookings from './pages/Bookings.jsx';
import MyAvailability from './pages/MyAvailability.jsx';
import Links from './pages/Links.jsx';
import Booking from './pages/Booking.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <StorageProvider>
      <Routes>
        <Route path="/" element={<Availability />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/availability" element={<MyAvailability />} />
        <Route path="/links" element={<Links />} />
        <Route path="/book/:token" element={<Booking />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </StorageProvider>
  );
}
