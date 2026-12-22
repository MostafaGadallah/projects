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

function hasColumn(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((entry) => entry.name === column);
}

// A database created before the building location moved to school_settings has
// coordinates on every session, and a roles table that does not know the
// "assigned" scope yet. SQLite cannot alter a CHECK constraint or drop a column
// in place, so those two tables are rebuilt with their rows copied across.
function upgradeOlderShape() {
  const sessionsHaveLocation = hasColumn('attendance_sessions', 'latitude');
  const rolesRow = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'roles'").get();
  const rolesKnowAssigned = Boolean(rolesRow && rolesRow.sql.includes("'assigned'"));
  if (!sessionsHaveLocation && rolesKnowAssigned) return false;

  db.pragma('foreign_keys = OFF');
  const run = db.transaction(() => {
    if (!rolesKnowAssigned) {
      db.exec(`
        CREATE TABLE roles_new (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          key         TEXT    NOT NULL UNIQUE,
          name        TEXT    NOT NULL,
          description TEXT,
          scope       TEXT    NOT NULL DEFAULT 'self'
                      CHECK (scope IN ('all', 'classes', 'self', 'children', 'assigned')),
          is_system   INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
          created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        INSERT INTO roles_new (id, key, name, description, scope, is_system, created_at)
          SELECT id, key, name, description, scope, is_system, created_at FROM roles;
        DROP TABLE roles;
        ALTER TABLE roles_new RENAME TO roles;
      `);
    }

    if (sessionsHaveLocation) {
      db.exec(`
        CREATE TABLE attendance_sessions_new (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          teacher_id    INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
          session_date  TEXT    NOT NULL,
          opens_at      TEXT    NOT NULL,
          closes_at     TEXT    NOT NULL,
          label         TEXT,
          created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
          created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        INSERT INTO attendance_sessions_new (id, teacher_id, session_date, opens_at, closes_at, label, created_by, created_at)
          SELECT id, teacher_id, session_date, opens_at, closes_at, label, created_by, created_at FROM attendance_sessions;
        DROP TABLE attendance_sessions;
        ALTER TABLE attendance_sessions_new RENAME TO attendance_sessions;
        CREATE INDEX IF NOT EXISTS idx_sessions_teacher_date ON attendance_sessions(teacher_id, session_date);
      `);
    }
  });
  run();
  db.pragma('foreign_keys = ON');
  return true;
}

// The example "supervisor" role is gone: floor supervisors follow assigned
// classes and one general supervisor sits above them. Anybody who held the old
// role becomes a floor supervisor, who then gets their classes assigned.
function retireExampleSupervisor() {
  const old = db.prepare("SELECT id FROM roles WHERE key = 'supervisor'").get();
  if (!old) return false;
  const floor = db.prepare("SELECT id FROM roles WHERE key = 'floor_supervisor'").get();
  db.prepare('UPDATE users SET role_id = ? WHERE role_id = ?').run(floor.id, old.id);
  db.prepare('DELETE FROM roles WHERE id = ?').run(old.id);
  return true;
}

runFile('schema.sql');

// A session now belongs to a class, because the students in it are the class
// roster, and it is generated from a timetable slot. Older databases get the
// columns added in place.
if (!hasColumn('attendance_sessions', 'class_id')) {
  db.exec('ALTER TABLE attendance_sessions ADD COLUMN class_id INTEGER REFERENCES classes(id)');
  console.log('Added class_id to attendance_sessions.');
}
if (!hasColumn('attendance_sessions', 'slot_id')) {
  db.exec('ALTER TABLE attendance_sessions ADD COLUMN slot_id INTEGER REFERENCES timetable_slots(id)');
  console.log('Added slot_id to attendance_sessions.');
}
// An invoice created by a fee remembers which fee made it and what the price
// was before any per-student adjustment.
if (!hasColumn('invoices', 'fee_id')) {
  db.exec('ALTER TABLE invoices ADD COLUMN fee_id INTEGER REFERENCES fees(id)');
  console.log('Added fee_id to invoices.');
}
if (!hasColumn('invoices', 'base_amount_cents')) {
  db.exec('ALTER TABLE invoices ADD COLUMN base_amount_cents INTEGER');
  console.log('Added base_amount_cents to invoices.');
}
// One invoice per fee per student: generating twice cannot double-bill.
db.exec(
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_fee_student
     ON invoices(fee_id, student_id) WHERE fee_id IS NOT NULL`
);

// One session per slot per day: re-running the generator can never duplicate.
db.exec(
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_slot_date
     ON attendance_sessions(slot_id, session_date) WHERE slot_id IS NOT NULL`
);

const upgraded = upgradeOlderShape();
runFile('seed-rbac.sql');
const retired = retireExampleSupervisor();

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all()
  .map((row) => row.name);
const roles = db.prepare('SELECT key, scope FROM roles ORDER BY id').all();
const permissions = db.prepare('SELECT COUNT(*) AS n FROM permissions').get().n;

console.log(`Schema applied to ${config.databaseFile}`);
if (upgraded) console.log('Upgraded an older database: session coordinates removed, roles table rebuilt.');
if (retired) console.log('Retired the old supervisor role; its accounts are now floor supervisors.');
console.log(`Tables (${tables.length}): ${tables.join(', ')}`);
console.log(`Roles: ${roles.map((role) => `${role.key} (${role.scope})`).join(', ')}`);
console.log(`Permissions: ${permissions}`);
db.close();
