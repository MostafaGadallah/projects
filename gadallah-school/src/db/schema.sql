-- Gadallah School platform schema (SQLite).
-- Structure only: the baseline roles and permissions live in seed-rbac.sql so
-- that adding a role later is a data change, not a code change.
-- Every statement is IF NOT EXISTS / INSERT OR IGNORE so migrate can re-run.

-- ---------------------------------------------------------------- roles ----
-- A role is data. `scope` says which slice of the school a role may see:
--   all      - everything (admin office, the general supervisor)
--   classes  - the classes this person teaches (teachers)
--   self     - their own records (students)
--   children - their own children (parents)
--   assigned - only the classes assigned to them (floor supervisors)
CREATE TABLE IF NOT EXISTS roles (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  key         TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  description TEXT,
  scope       TEXT    NOT NULL DEFAULT 'self'
              CHECK (scope IN ('all', 'classes', 'self', 'children', 'assigned')),
  is_system   INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- A permission is a single thing someone may do. Permissions are checked in
-- middleware on every request, so route files never mention a role name.
CREATE TABLE IF NOT EXISTS permissions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  key         TEXT    NOT NULL UNIQUE,
  description TEXT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id       INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- ---------------------------------------------------------------- people ---
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  role_id       INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  full_name     TEXT    NOT NULL,
  email         TEXT    NOT NULL COLLATE NOCASE UNIQUE,
  phone         TEXT,
  password_hash TEXT    NOT NULL,
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS academic_years (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL UNIQUE,
  starts_on  TEXT    NOT NULL,
  ends_on    TEXT    NOT NULL,
  is_current INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0, 1))
);

CREATE TABLE IF NOT EXISTS students (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  student_code  TEXT    NOT NULL UNIQUE,
  date_of_birth TEXT,
  grade_level   INTEGER,
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS parents (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  occupation TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS teachers (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  employee_code  TEXT    NOT NULL UNIQUE,
  specialization TEXT,
  hired_on       TEXT,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS parent_students (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id          INTEGER NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  student_id         INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  relationship       TEXT    NOT NULL DEFAULT 'ولي أمر',
  is_primary_contact INTEGER NOT NULL DEFAULT 0 CHECK (is_primary_contact IN (0, 1)),
  created_at         TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (parent_id, student_id)
);

-- -------------------------------------------------------------- academics --
CREATE TABLE IF NOT EXISTS subjects (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  code        TEXT    NOT NULL UNIQUE,
  description TEXT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS classes (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  academic_year_id    INTEGER NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  name                TEXT    NOT NULL,
  grade_level         INTEGER NOT NULL,
  room                TEXT,
  homeroom_teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
  capacity            INTEGER NOT NULL DEFAULT 30,
  created_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (academic_year_id, name)
);

CREATE TABLE IF NOT EXISTS class_subjects (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id         INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id       INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id       INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
  periods_per_week INTEGER NOT NULL DEFAULT 3,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (class_id, subject_id)
);

CREATE TABLE IF NOT EXISTS enrollments (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id       INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id         INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  academic_year_id INTEGER NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  status           TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'withdrawn', 'completed')),
  enrolled_on      TEXT    NOT NULL,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (student_id, class_id)
);

-- What a floor supervisor follows: the classes assigned to them. A general
-- supervisor is not listed here, because their role already covers the school.
CREATE TABLE IF NOT EXISTS supervisor_assignments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id   INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, class_id)
);

-- ------------------------------------------------------------- attendance --
-- A fixed window in which one teacher may check in and out. Where they have to
-- be is the school building itself: one place, set once in school_settings, so
-- no session carries its own coordinates.
CREATE TABLE IF NOT EXISTS attendance_sessions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id    INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  class_id      INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  slot_id       INTEGER REFERENCES timetable_slots(id) ON DELETE SET NULL,
  session_date  TEXT    NOT NULL,
  opens_at      TEXT    NOT NULL,
  closes_at     TEXT    NOT NULL,
  label         TEXT,
  created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- The timetable is entered once at the start of the year. Every row is one
-- weekly slot: this class, this subject, this teacher, this weekday and hour.
-- Sessions are generated from it, never typed by hand.
-- The days the school runs, and the days it does not. A row here is an
-- exception to the rule; the rule itself lives in one place in the code.
CREATE TABLE IF NOT EXISTS school_calendar_days (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  day        TEXT    NOT NULL UNIQUE,
  kind       TEXT    NOT NULL CHECK (kind IN ('closed', 'open')),
  note       TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS timetable_slots (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id    INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id  INTEGER NOT NULL REFERENCES subjects(id),
  teacher_id  INTEGER NOT NULL REFERENCES teachers(id),
  weekday     INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  starts_at   TEXT    NOT NULL,
  ends_at     TEXT    NOT NULL,
  room        TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (class_id, weekday, starts_at)
);

CREATE INDEX IF NOT EXISTS idx_timetable_teacher ON timetable_slots(teacher_id, weekday);

-- What the teacher saw in the room: one row per student per session. The
-- teacher records the class, a floor supervisor fixes exceptions in the
-- classes assigned to them, and an admin can change anything.
CREATE TABLE IF NOT EXISTS student_attendance (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id   INTEGER NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  student_id   INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status       TEXT    NOT NULL CHECK (status IN ('present', 'late', 'absent', 'excused')),
  minutes_late INTEGER NOT NULL DEFAULT 0,
  note         TEXT,
  recorded_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  recorded_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (session_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_student_attendance_session ON student_attendance(session_id);
CREATE INDEX IF NOT EXISTS idx_student_attendance_student ON student_attendance(student_id);

CREATE TABLE IF NOT EXISTS teacher_attendance (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id           INTEGER NOT NULL UNIQUE REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  teacher_id           INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  check_in_at          TEXT,
  check_in_latitude    REAL,
  check_in_longitude   REAL,
  check_in_distance_m  INTEGER,
  check_out_at         TEXT,
  check_out_latitude   REAL,
  check_out_longitude  REAL,
  check_out_distance_m INTEGER,
  status               TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'present', 'late', 'checked_out', 'absent')),
  minutes_late         INTEGER NOT NULL DEFAULT 0,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------- content --
-- One library for the whole school. Items are links plus metadata; the files
-- themselves live wherever the school already stores them.
CREATE TABLE IF NOT EXISTS content_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT    NOT NULL,
  description  TEXT,
  type         TEXT    NOT NULL CHECK (type IN ('video', 'document', 'link', 'assignment')),
  url          TEXT    NOT NULL,
  provider     TEXT,
  class_id     INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id   INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------- finance --
CREATE TABLE IF NOT EXISTS invoices (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id       INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id INTEGER NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  title            TEXT    NOT NULL,
  amount_cents     INTEGER NOT NULL CHECK (amount_cents > 0),
  currency         TEXT    NOT NULL DEFAULT 'EGP',
  due_date         TEXT    NOT NULL,
  status           TEXT    NOT NULL DEFAULT 'unpaid'
                   CHECK (status IN ('unpaid', 'partial', 'paid', 'void')),
  created_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- A fee is a rule, not a bill: it says who it lands on and for how much. The
-- invoice is still the bill a family pays. A fee targets a grade, the bus
-- roster, or a named list, and a new kind of target is another row here rather
-- than a change to the existing ones.
CREATE TABLE IF NOT EXISTS fees (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  academic_year_id INTEGER NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  title            TEXT    NOT NULL,
  amount_cents     INTEGER NOT NULL CHECK (amount_cents > 0),
  currency         TEXT    NOT NULL DEFAULT 'EGP',
  due_date         TEXT    NOT NULL,
  target_kind      TEXT    NOT NULL CHECK (target_kind IN ('grade', 'bus', 'list')),
  target_grade     INTEGER,
  is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- The named list a fee can target, so a third kind never needs a migration.
CREATE TABLE IF NOT EXISTS fee_students (
  fee_id     INTEGER NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  PRIMARY KEY (fee_id, student_id)
);

-- A per-student exception on top of a fee: a sibling discount and anything
-- like it. The original price stays on the invoice, so nothing is lost.
CREATE TABLE IF NOT EXISTS student_adjustments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id  INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  fee_id      INTEGER NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
  kind        TEXT    NOT NULL CHECK (kind IN ('amount', 'percent')),
  value       INTEGER NOT NULL,
  reason      TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- The bus roster: who is subscribed, for how much, from when. Deliberately
-- thin; routes and stops are not modelled.
CREATE TABLE IF NOT EXISTS bus_subscriptions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id   INTEGER NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  starts_on    TEXT    NOT NULL,
  is_active    INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id   INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  method       TEXT    NOT NULL CHECK (method IN ('cash', 'bank_transfer', 'card', 'other')),
  paid_at      TEXT    NOT NULL,
  reference    TEXT,
  recorded_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action        TEXT    NOT NULL,
  entity        TEXT,
  entity_id     INTEGER,
  metadata      TEXT,
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- --------------------------------------------------------------- settings --
-- Things the school sets once. The building never moves, so its coordinates
-- live here instead of on every attendance session.
CREATE TABLE IF NOT EXISTS school_settings (
  key        TEXT    PRIMARY KEY,
  value      TEXT    NOT NULL,
  updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_class ON enrollments(class_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_class_subjects_teacher ON class_subjects(teacher_id);
CREATE INDEX IF NOT EXISTS idx_parent_students_parent ON parent_students(parent_id);
CREATE INDEX IF NOT EXISTS idx_parent_students_student ON parent_students(student_id);
CREATE INDEX IF NOT EXISTS idx_sessions_teacher_date ON attendance_sessions(teacher_id, session_date);
CREATE INDEX IF NOT EXISTS idx_attendance_teacher ON teacher_attendance(teacher_id);
CREATE INDEX IF NOT EXISTS idx_content_class ON content_items(class_id);
CREATE INDEX IF NOT EXISTS idx_content_subject ON content_items(subject_id);
CREATE INDEX IF NOT EXISTS idx_invoices_student ON invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_user ON supervisor_assignments(user_id);
