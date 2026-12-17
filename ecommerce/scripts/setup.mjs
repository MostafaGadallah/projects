#!/usr/bin/env node
// One-command setup: dependencies, .env, database schema and seed data.
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const serverDir = resolve(root, 'ecommerce-server');
const appDir = resolve(root, 'ecommerce-app');

const step = (message) => console.log(`\n> ${message}`);
const run = (command, cwd) => {
  console.log(`  $ ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
};

step('Installing server dependencies');
run('npm install', serverDir);

step('Installing storefront dependencies');
run('npm install', appDir);

step('Preparing ecommerce-server/.env');
const envFile = resolve(serverDir, '.env');
if (existsSync(envFile)) {
  console.log('  ecommerce-server/.env already exists, leaving it untouched');
} else {
  copyFileSync(resolve(serverDir, '.env.example'), envFile);
  console.log('  created ecommerce-server/.env from ecommerce-server/.env.example');
}

step('Generating the Prisma client');
run('npx prisma generate', serverDir);

step('Creating the database schema');
run('npx prisma db push', serverDir);

step('Seeding the catalogue');
run('npm run seed', serverDir);

console.log(`
Done. Seeded accounts:

  Admin     admin@ecommerce.com     /  Admin123!
  Customer  customer@ecommerce.com  /  Customer123!

Start everything with:  npm run dev:all
  API         http://localhost:5000
  Storefront  http://localhost:5173
`);
