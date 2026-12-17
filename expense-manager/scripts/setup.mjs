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


step('Installing dependencies in mobile');
run('npm install', resolve(root, 'mobile'));
