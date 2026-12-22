-- Baseline permissions and roles. Re-running is safe: every statement ignores
-- rows that already exist. Add a role later by inserting one row here (or via
-- POST /api/roles) plus its role_permissions rows - no route code changes.

INSERT OR IGNORE INTO permissions (key, description) VALUES
  ('*',                  'Every permission, including permissions added later'),
  ('users.manage',      'Create and edit accounts, reset passwords, assign roles'),
  ('academic.manage',   'Academic years, subjects, classes, timetables, enrolments'),
  ('students.read',     'Read student records within the role''s scope'),
  ('children.read',     'Read the children linked to a parent account'),
  ('classes.read',      'Read classes and their subjects within scope'),
  ('attendance.read',   'Read teacher attendance within scope'),
  ('attendance.manage', 'Create and cancel teacher attendance sessions'),
  ('attendance.record', 'Check in and check out of your own attendance session'),
  ('content.read',      'Read the content library within scope'),
  ('content.manage',    'Add and edit content for classes within scope'),
  ('invoices.read',     'Read invoices within scope'),
  ('invoices.manage',   'Create invoices and record payments'),
  ('reports.read',      'Read school-wide reports and dashboard figures'),
  ('audit.read',        'Read the audit trail');

INSERT OR IGNORE INTO roles (key, name, description, scope, is_system) VALUES
  ('admin',   'Admin',   'Runs the school: accounts, academics, fees and reports.', 'all',      1),
  ('teacher', 'Teacher', 'Teaches classes and records their own attendance.',        'classes',  1),
  ('student', 'Student', 'Sees their own class, subjects and materials.',            'self',     1),
  ('parent',  'Parent',  'Follows their own children: class, materials, fees.',      'children', 1),
  ('supervisor', 'Supervisor', 'Example extra role: follows performance across the school without editing anything.', 'all', 0);

-- Admin holds the wildcard permission, so a permission added later is covered
-- without touching this file again.
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.key = 'admin';

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'teacher'
  AND p.key IN ('students.read', 'classes.read', 'attendance.read', 'attendance.record',
                'content.read', 'content.manage');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'student'
  AND p.key IN ('classes.read', 'content.read');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'parent'
  AND p.key IN ('children.read', 'students.read', 'classes.read', 'content.read', 'invoices.read');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'supervisor'
  AND p.key IN ('students.read', 'classes.read', 'attendance.read', 'content.read', 'reports.read');
