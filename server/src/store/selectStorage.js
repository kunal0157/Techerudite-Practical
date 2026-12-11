import { randomUUID } from 'node:crypto';
import { createMemoryModels } from './memoryModels.js';

/**
 * Chooses the storage once, at startup. Switching while running would split data
 * between two places and could allow double booking.
 * `key` is stored in the login cookie, so a login from one storage is not used on another.
 */
export async function selectStorage({ connect, databaseModels, isConnected, logger = console }) {
  try {
    await connect();
    return { mode: 'database', key: 'database', models: databaseModels, isConnected };
  } catch (err) {
    logger.warn(`Database not connected: ${err.message}`);
    logger.warn('Using temporary session storage. Data will be lost when the server stops.');
    return {
      mode: 'session',
      key: `session-${randomUUID()}`,
      models: createMemoryModels(),
      isConnected: () => true,
    };
  }
}
