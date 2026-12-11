import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';
import { Availability } from './models/Availability.js';
import { Booking } from './models/Booking.js';
import { BookingLink } from './models/BookingLink.js';
import { User } from './models/User.js';
import { createAuthService } from './services/authService.js';
import { createAvailabilityService } from './services/availabilityService.js';
import { createBookingService } from './services/bookingService.js';
import { createScheduleService } from './services/scheduleService.js';
import { selectStorage } from './store/selectStorage.js';

const databaseModels = { User, Availability, BookingLink, Booking };

async function connect() {
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
    // Unique indexes enforce correctness, so build them before accepting requests.
    await Promise.all(Object.values(databaseModels).map((model) => model.init()));
  } catch (err) {
    await mongoose.disconnect().catch(() => {});
    throw err;
  }
}

async function main() {
  const storage = await selectStorage({
    connect,
    databaseModels,
    isConnected: () => mongoose.connection.readyState === 1,
  });
  const { models } = storage;
  const { timeZone } = config;
  const app = createApp({
    storage,
    authService: createAuthService(models),
    availabilityService: createAvailabilityService({ ...models, timeZone }),
    bookingService: createBookingService({ ...models, timeZone }),
    scheduleService: createScheduleService({ ...models, timeZone }),
  });

  app.listen(config.port, () =>
    console.log(`API listening on http://localhost:${config.port} (storage: ${storage.mode})`),
  );
}

main().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
