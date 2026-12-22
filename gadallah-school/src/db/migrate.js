'use strict';

const fs = require('node:fs');
const path = require('node:path');

const config = require('../config');

if (process.argv.includes('--reset')) {
  for (const suffix of ['', '-wal', '-shm']) {
    const file = config.databaseFile + suffix;
    if (fs.existsSync(file)) fs.rmSync(file);
  }
  console.log(`Deleted existing database at ${config.databaseFile}`);
}

const db = require('./connection');

function runFile(name) {
  const sql = fs.readFileSync(path.join(__dirname, name), 'utf8');
  db.exec(sql);
}

runFile('schema.sql');
runFile('seed-rbac.sql');

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all()
  .map((row) => row.name);
const roles = db.prepare('SELECT key, scope FROM roles ORDER BY id').all();
const permissions = db.prepare('SELECT COUNT(*) AS n FROM permissions').get().n;

console.log(`Schema applied to ${config.databaseFile}`);
console.log(`Tables (${tables.length}): ${tables.join(', ')}`);
console.log(`Roles: ${roles.map((role) => `${role.key} (${role.scope})`).join(', ')}`);
console.log(`Permissions: ${permissions}`);
db.close();
