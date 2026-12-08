import path from 'path';
import dotenv from 'dotenv';

// The suite runs against its own SQLite file so a test run never touches the
// development database or the demo data created with `npm run dev` + prisma db push.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });
