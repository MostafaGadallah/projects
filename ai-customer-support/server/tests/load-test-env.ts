/**
 * Loads server/.env.test before anything else in the suite, and refuses to run
 * unless DATABASE_URL points at the test database. The suite deletes every row
 * in every table, so pointing it at dev.db would wipe local data.
 */
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });

const url = process.env.DATABASE_URL ?? '';
if (!url.includes('test.db')) {
  throw new Error(
    `Refusing to run the test suite: DATABASE_URL is "${url || '(unset)'}", not a test database. ` +
      'It must come from server/.env.test and end in test.db.'
  );
}
