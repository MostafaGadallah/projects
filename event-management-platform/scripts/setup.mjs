#!/usr/bin/env node
// One-command setup: dependencies, .env, database schema and seed data.
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const serverDir = resolve(root, 'server');
const clientDir = resolve(root, 'client');

const step = (message) => console.log(`\n> ${message}`);
const run = (command, cwd) => {
  console.log(`  $ ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
};

step('Installing server dependencies');
run('npm install', serverDir);

step('Installing client dependencies');
run('npm install', clientDir);

step('Preparing server/.env');
const envFile = resolve(serverDir, '.env');
if (existsSync(envFile)) {
  console.log('  server/.env already exists, leaving it untouched');
} else {
  copyFileSync(resolve(serverDir, '.env.example'), envFile);
  console.log('  created server/.env from server/.env.example');
}

step('Generating the Prisma client');
run('npx prisma generate', serverDir);

step('Creating the SQLite schema');
run('npx prisma db push', serverDir);

step('Seeding events, categories and tickets');
run('npm run seed', serverDir);

console.log(`
Done. Seeded accounts (password for all: Password123!):

  Admin      admin@events.local
  Organizer  layla@events.local
  Organizer  omar@events.local
  Attendee   nour@events.local
  Attendee   hassan@events.local

Start everything with:  npm run dev:all
  API     http://localhost:5000
  Client  http://localhost:5173

Integration tests run against their own database:  npm test
`);
