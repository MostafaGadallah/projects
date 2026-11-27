import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import type { Contract } from '../../prisma/schema.d';
import contractJson from '../../prisma/schema.json';

export const db = postgres<Contract>({
  contractJson,
  url: process.env['DATABASE_URL'] || 'postgresql://postgres:postgres@localhost:5432/campus_companion',
});
