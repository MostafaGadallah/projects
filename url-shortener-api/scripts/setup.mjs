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


step('Installing dependencies in the project');
run('npm install', root);

step('Preparing the .env for the project');
const envPathRoot = resolve(root, '.env');
if (!existsSync(envPathRoot) && existsSync(resolve(root, '.env.example'))) {
  copyFileSync(resolve(root, '.env.example'), envPathRoot);
  console.log('  created .env from .env.example');
} else if (existsSync(envPathRoot)) {
  console.log('  .env already exists, leaving it untouched');
}

const pkgRoot = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const scriptsRoot = pkgRoot.scripts ?? {};
const hasSchemaRoot = existsSync(resolve(root, 'prisma/schema.prisma'));

step('Preparing the database in the project');
if (scriptsRoot['db:setup']) {
  run('npm run db:setup', root);
} else if (hasSchemaRoot) {
  run('npx prisma generate', root);
  run('npx prisma db push', root);
} else {
  console.log('  no database schema here, nothing to prepare');
}

if (scriptsRoot.seed) {
  step('Seeding the project');
  run('npm run seed', root);
}
