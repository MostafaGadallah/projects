-- Baseline permissions and roles. Re-running is safe: every statement ignores
-- rows that already exist, and the UPDATE lines keep the Arabic labels of the
-- built-in rows in one place.
-- Add a role later by inserting one row here (or via POST /api/roles) plus its
-- role_permissions rows - no route code changes.

INSERT OR IGNORE INTO permissions (key, description) VALUES
  ('*',                  'كل الصلاحيات، بما فيها أي صلاحية تُضاف بعد كده'),
  ('users.manage',      'إنشاء الحسابات وتعديلها وتغيير كلمات المرور وتحديد الأدوار'),
  ('academic.manage',   'السنوات الدراسية والمواد والفصول والجداول والتسجيل'),
  ('students.read',     'قراءة بيانات الطلاب في نطاق الدور'),
  ('children.read',     'قراءة الأولاد المرتبطين بحساب ولي الأمر'),
  ('classes.read',      'قراءة الفصول وموادها في النطاق المسموح'),
  ('attendance.read',   'قراءة حضور المدرسين في النطاق المسموح'),
  ('attendance.manage', 'فتح حصص الحضور وإلغاؤها'),
  ('attendance.record', 'كتابة الحضور: حضورك وانصرافك في حصتك، وحضور الطلاب في نطاقك'),
  ('attendance.students.read', 'قراءة حضور الطلاب في النطاق المسموح'),
  ('content.read',      'قراءة مكتبة المواد في النطاق المسموح'),
  ('content.manage',    'إضافة المواد وتعديلها للفصول في النطاق المسموح'),
  ('invoices.read',     'قراءة المصروفات في النطاق المسموح'),
  ('invoices.manage',   'إنشاء المصروفات وتسجيل المدفوعات'),
  ('fees.manage',       'ضبط الرسوم الدراسية وإنشاء الفواتير منها'),
  ('bus.manage',        'إدارة اشتراكات الباص والرسوم اللي عليها'),
  ('reports.read',      'قراءة تقارير المدرسة وأرقام لوحة المتابعة'),
  ('audit.read',        'قراءة سجل التغييرات'),
  ('settings.manage',   'ضبط مكان المبنى وإعدادات المدرسة');

UPDATE permissions SET description = 'كل الصلاحيات، بما فيها أي صلاحية تُضاف بعد كده' WHERE key = '*';
UPDATE permissions SET description = 'إنشاء الحسابات وتعديلها وتغيير كلمات المرور وتحديد الأدوار' WHERE key = 'users.manage';
UPDATE permissions SET description = 'السنوات الدراسية والمواد والفصول والجداول والتسجيل' WHERE key = 'academic.manage';
UPDATE permissions SET description = 'قراءة بيانات الطلاب في نطاق الدور' WHERE key = 'students.read';
UPDATE permissions SET description = 'قراءة الأولاد المرتبطين بحساب ولي الأمر' WHERE key = 'children.read';
UPDATE permissions SET description = 'قراءة الفصول وموادها في النطاق المسموح' WHERE key = 'classes.read';
UPDATE permissions SET description = 'قراءة حضور المدرسين في النطاق المسموح' WHERE key = 'attendance.read';
UPDATE permissions SET description = 'فتح حصص الحضور وإلغاؤها' WHERE key = 'attendance.manage';
UPDATE permissions SET description = 'كتابة الحضور: حضورك وانصرافك في حصتك، وحضور الطلاب في نطاقك' WHERE key = 'attendance.record';
UPDATE permissions SET description = 'قراءة حضور الطلاب في النطاق المسموح' WHERE key = 'attendance.students.read';
UPDATE permissions SET description = 'قراءة مكتبة المواد في النطاق المسموح' WHERE key = 'content.read';
UPDATE permissions SET description = 'إضافة المواد وتعديلها للفصول في النطاق المسموح' WHERE key = 'content.manage';
UPDATE permissions SET description = 'قراءة المصروفات في النطاق المسموح' WHERE key = 'invoices.read';
UPDATE permissions SET description = 'إنشاء المصروفات وتسجيل المدفوعات' WHERE key = 'invoices.manage';
UPDATE permissions SET description = 'ضبط الرسوم الدراسية وإنشاء الفواتير منها' WHERE key = 'fees.manage';
UPDATE permissions SET description = 'إدارة اشتراكات الباص والرسوم اللي عليها' WHERE key = 'bus.manage';
UPDATE permissions SET description = 'قراءة تقارير المدرسة وأرقام لوحة المتابعة' WHERE key = 'reports.read';
UPDATE permissions SET description = 'قراءة سجل التغييرات' WHERE key = 'audit.read';
UPDATE permissions SET description = 'ضبط مكان المبنى وإعدادات المدرسة' WHERE key = 'settings.manage';

INSERT OR IGNORE INTO roles (key, name, description, scope, is_system) VALUES
  ('admin',              'مدير المدرسة', 'يدير المدرسة: الحسابات والدراسة والمصروفات والتقارير.', 'all',      1),
  ('teacher',            'مدرس',         'يدرّس الفصول ويسجل حضوره.',                          'classes',  1),
  ('student',            'طالب',         'يشوف فصله ومواده والمواد المرفوعة.',                 'self',     1),
  ('parent',             'ولي أمر',      'يتابع أولاده: الفصل والمواد والمصروفات.',            'children', 1),
  ('floor_supervisor',   'مشرف دور',     'يتابع الفصول المسندة له: الطلاب والمواد، ويعدل حضور الطلاب فيها.', 'assigned', 1),
  ('general_supervisor', 'مشرف عام',     'فوق مشرفي الأدوار: يتابع المدرسة كلها من غير تعديل.', 'all',      1),
  ('student_affairs',    'شؤون الطلبة',  'الرسوم والاشتراكات ومتابعة حضور الطلاب على مستوى المدرسة.', 'all', 1),
  ('bus_supervisor',     'مسؤول الباص',  'يسجل المشتركين في الباص واشتراكهم، ومش مسؤول عن باقي الرسوم.', 'all', 1);

-- The Arabic labels above are the ones the app shows, so keep the built-in rows
-- on them even if they were created earlier with other names.
UPDATE roles SET name = 'مدير المدرسة', description = 'يدير المدرسة: الحسابات والدراسة والمصروفات والتقارير.' WHERE key = 'admin';
UPDATE roles SET name = 'مدرس', description = 'يدرّس الفصول ويسجل حضوره.' WHERE key = 'teacher';
UPDATE roles SET name = 'طالب', description = 'يشوف فصله ومواده والمواد المرفوعة.' WHERE key = 'student';
UPDATE roles SET name = 'ولي أمر', description = 'يتابع أولاده: الفصل والمواد والمصروفات.' WHERE key = 'parent';
UPDATE roles SET name = 'مشرف دور', description = 'يتابع الفصول المسندة له: الطلاب والمواد، ويعدل حضور الطلاب فيها.' WHERE key = 'floor_supervisor';
UPDATE roles SET name = 'مشرف عام', description = 'فوق مشرفي الأدوار: يتابع المدرسة كلها من غير تعديل.' WHERE key = 'general_supervisor';
UPDATE roles SET name = 'شؤون الطلبة', description = 'الرسوم والاشتراكات ومتابعة حضور الطلاب على مستوى المدرسة.' WHERE key = 'student_affairs';
UPDATE roles SET name = 'مسؤول الباص', description = 'يسجل المشتركين في الباص واشتراكهم، ومش مسؤول عن باقي الرسوم.' WHERE key = 'bus_supervisor';

-- Admin holds the wildcard permission, so a permission added later is covered
-- without touching this file again.
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.key = 'admin';

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'teacher'
  AND p.key IN ('students.read', 'classes.read', 'attendance.read', 'attendance.record',
                'attendance.students.read', 'content.read', 'content.manage');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'student'
  AND p.key IN ('classes.read', 'content.read', 'attendance.students.read');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'parent'
  AND p.key IN ('children.read', 'students.read', 'classes.read', 'content.read', 'invoices.read',
                'attendance.students.read');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'floor_supervisor'
  AND p.key IN ('students.read', 'classes.read', 'attendance.read', 'attendance.record',
                'attendance.students.read', 'content.read');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'general_supervisor'
  AND p.key IN ('students.read', 'classes.read', 'attendance.read', 'attendance.students.read',
                'content.read', 'reports.read');

-- شؤون الطلبة owns the money side and follows attendance, but does not manage
-- accounts or the academic structure.
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'student_affairs'
  AND p.key IN ('students.read', 'classes.read', 'attendance.read', 'attendance.record',
                'attendance.students.read', 'invoices.read', 'invoices.manage', 'fees.manage',
                'reports.read');

-- مسؤول الباص owns the bus roster and the bus fee, and nothing else in fees.
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.key = 'bus_supervisor'
  AND p.key IN ('students.read', 'classes.read', 'bus.manage', 'invoices.read');
