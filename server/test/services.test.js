import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createAvailabilityService } from '../src/services/availabilityService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createScheduleService } from '../src/services/scheduleService.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { nowIn } from '../src/utils/time.js';
import { createMemoryModels } from '../src/store/memoryModels.js';
import { selectStorage } from '../src/store/selectStorage.js';

const timeZone = 'Asia/Kolkata';
const clock = () => new Date('2026-12-11T05:00:00Z'); // 10:30 IST
const DATE = '2026-12-15';
const visitor = { name: 'Asha', email: 'asha@example.com' };

async function setup() {
  const models = createMemoryModels();
  const availability = createAvailabilityService({ ...models, timeZone, clock });
  const booking = createBookingService({ ...models, timeZone, clock });
  await availability.add('host', { date: DATE, start: '10:00', end: '11:30' });
  const { token } = await booking.createLink('host');
  return { availability, booking, token };
}

describe('time', () => {
  test('uses the app time zone, including the day change', () => {
    assert.deepEqual(nowIn(timeZone, new Date('2026-12-11T19:00:00Z')), {
      date: '2026-12-12',
      minutes: 30,
    });
  });
});

describe('availability', () => {
  test('rejects overlap but allows touching windows', async () => {
    const { availability } = await setup();
    await assert.rejects(
      availability.add('host', { date: DATE, start: '11:00', end: '12:00' }),
      { status: 409 },
    );
    await availability.add('host', { date: DATE, start: '11:30', end: '12:00' });
  });

  test('rejects a past time', async () => {
    const { availability } = await setup();
    await assert.rejects(
      availability.add('host', { date: '2026-12-11', start: '10:00', end: '12:00' }),
      { status: 400 },
    );
  });
});

describe('booking', () => {
  test('lists slots and hides a booked one on that link only', async () => {
    const { booking, token } = await setup();
    const other = (await booking.createLink('host')).token;
    await booking.book(token, { date: DATE, start: '10:30', ...visitor });

    assert.deepEqual((await booking.slots(token, DATE)).slots, ['10:00', '11:00']);
    assert.deepEqual((await booking.slots(other, DATE)).slots, ['10:00', '10:30', '11:00']);
  });

  test('parallel requests for one slot: exactly one wins', async () => {
    const { booking, token } = await setup();
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => booking.book(token, { date: DATE, start: '10:00', ...visitor })),
    );
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    assert.ok(results.filter((r) => r.status === 'rejected').every((r) => r.reason.status === 409));
  });

  test('rejects a time that is not a slot', async () => {
    const { booking, token } = await setup();
    await assert.rejects(booking.book(token, { date: DATE, start: '10:15', ...visitor }), {
      status: 409,
    });
  });

  test('a fully booked date leaves the calendar', async () => {
    const { booking, token } = await setup();
    assert.deepEqual((await booking.availableDates(token, '2026-12')).dates, [DATE]);
    for (const start of ['10:00', '10:30', '11:00']) {
      await booking.book(token, { date: DATE, start, ...visitor });
    }
    assert.deepEqual((await booking.availableDates(token, '2026-12')).dates, []);
    assert.deepEqual((await booking.availableDates(token, '2026-11')).dates, []);
  });

  test('unknown link is 404', async () => {
    const { booking } = await setup();
    await assert.rejects(booking.slots('nope', DATE), { status: 404 });
  });
});

describe('password', () => {
  test('verifies only the right password', async () => {
    const stored = await hashPassword('correct horse');
    assert.equal(await verifyPassword('correct horse', stored), true);
    assert.equal(await verifyPassword('wrong', stored), false);
  });
});

describe('storage selection', () => {
  const databaseModels = {};
  const logger = { warn() {} };

  test('uses the database when it connects', async () => {
    const storage = await selectStorage({ connect: async () => {}, databaseModels, logger });
    assert.equal(storage.mode, 'database');
    assert.equal(storage.models, databaseModels);
  });

  test('falls back to a temporary session when it does not', async () => {
    const connect = async () => {
      throw new Error('ECONNREFUSED');
    };
    const first = await selectStorage({ connect, databaseModels, logger });
    const second = await selectStorage({ connect, databaseModels, logger });
    assert.equal(first.mode, 'session');
    assert.notEqual(first.models, databaseModels);
    assert.notEqual(first.key, second.key); // old logins do not survive a restart
  });
});

describe('history pages', () => {
  const query = { page: 1, limit: 2, when: 'upcoming' };

  async function scheduleSetup() {
    const models = createMemoryModels();
    const deps = { ...models, timeZone, clock };
    const availability = createAvailabilityService(deps);
    const booking = createBookingService(deps);
    await availability.add('host', { date: DATE, start: '10:00', end: '12:00' });
    const { token } = await booking.createLink('host');
    for (const start of ['11:00', '10:00', '10:30']) {
      await booking.book(token, { date: DATE, start, ...visitor });
    }
    return { schedule: createScheduleService(deps), token };
  }

  test('bookings are sorted, paged and show who booked', async () => {
    const { schedule, token } = await scheduleSetup();
    const first = await schedule.bookings('host', query);
    const second = await schedule.bookings('host', { ...query, page: 2 });
    assert.deepEqual(first.items.map((b) => b.start), ['10:00', '10:30']);
    assert.deepEqual(second.items.map((b) => b.start), ['11:00']);
    assert.equal(first.total, 3);
    assert.equal(first.totalPages, 2);
    assert.equal(first.items[0].name, 'Asha');
    assert.equal(first.items[0].token, token);
  });

  test('a host never sees another host data', async () => {
    const { schedule } = await scheduleSetup();
    for (const method of ['bookings', 'availability', 'links']) {
      assert.equal((await schedule[method]('someone-else', query)).total, 0);
    }
  });

  test('availability is split into upcoming and past', async () => {
    const { schedule } = await scheduleSetup();
    const upcoming = await schedule.availability('host', query);
    assert.deepEqual(upcoming.items, [{ date: DATE, windows: [{ start: '10:00', end: '12:00' }] }]);
    assert.equal((await schedule.availability('host', { ...query, when: 'past' })).total, 0);
  });
});
