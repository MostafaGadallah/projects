#!/usr/bin/env node
// One-command setup: dependencies, an optional .env, the database schema and seed data.
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const step = (message) => console.log(`\n> ${message}`);
const run = (command, cwd) => {
  console.log(`  $ ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
};


step('Installing dependencies in server');
run('npm install', resolve(root, 'server'));

step('Preparing the .env for server');
const envPathServer = resolve(resolve(root, 'server'), '.env');
if (!existsSync(envPathServer) && existsSync(resolve(resolve(root, 'server'), '.env.example'))) {
  copyFileSync(resolve(resolve(root, 'server'), '.env.example'), envPathServer);
  console.log('  created .env from .env.example');
} else if (existsSync(envPathServer)) {
  console.log('  .env already exists, leaving it untouched');
}

const pkgServer = JSON.parse(readFileSync(resolve(resolve(root, 'server'), 'package.json'), 'utf8'));
const scriptsServer = pkgServer.scripts ?? {};
const hasSchemaServer = existsSync(resolve(resolve(root, 'server'), 'prisma/schema.prisma'));

step('Preparing the database in server');
if (scriptsServer['db:setup']) {
  run('npm run db:setup', resolve(root, 'server'));
} else if (hasSchemaServer) {
  run('npx prisma generate', resolve(root, 'server'));
  run('npx prisma db push', resolve(root, 'server'));
} else {
  console.log('  no database schema here, nothing to prepare');
}

// Some servers name it `seed`, others `db:seed`. Reading only `seed` skipped
// the seed data on a project that names it `db:seed`, so the demo accounts the
// README prints did not exist after setup.
const seedScript = scriptsServer.seed ? 'seed' : scriptsServer['db:seed'] ? 'db:seed' : null;
if (seedScript) {
  step('Seeding server');
  run(`npm run ${seedScript}`, resolve(root, 'server'));
}

step('Installing dependencies in client');
run('npm install', resolve(root, 'client'));
