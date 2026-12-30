// End-to-end smoke test: builds a throwaway database, starts the API on a free
// port and exercises the permission rules from the outside, the way the app
// will. Run with: npm run smoke
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbFile = path.join(os.tmpdir(), `gadallah-smoke-${Date.now()}.db`);
const PASSWORD = 'Passw0rd!';
const SCHOOL = { latitude: 30.0131, longitude: 31.2089 };
const FAR_AWAY = { latitude: 30.05, longitude: 31.25 };

const childEnv = {
  ...process.env,
  DATABASE_FILE: dbFile,
  NODE_ENV: 'test',
  JWT_SECRET: 'smoke-test-secret',
  SEED_DEFAULT_PASSWORD: PASSWORD
};

execFileSync(process.execPath, [path.join(root, 'src/db/migrate.js')], { env: childEnv, stdio: 'pipe' });
execFileSync(process.execPath, [path.join(root, 'src/db/seed.js')], { env: childEnv, stdio: 'pipe' });

process.env.DATABASE_FILE = dbFile;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'smoke-test-secret';

const app = require(path.join(root, 'src/app.js'));
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}/api`;

let passed = 0;
let failed = 0;
const lines = [];

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    lines.push(`  PASS  ${name}`);
  } else {
    failed += 1;
    lines.push(`  FAIL  ${name}${detail ? ` -> ${JSON.stringify(detail)}` : ''}`);
  }
}

async function call(method, route, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + route, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json };
}

async function login(email) {
  const res = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  return res.json && res.json.data ? res.json.data.token : null;
}

function minutesFromNow(minutes) {
  return new Date(Date.now() + minutes * 60000).toISOString();
}

try {
  // --- basics --------------------------------------------------------------
  const health = await call('GET', '/health');
  check('health endpoint answers', health.status === 200 && health.json.data.status === 'ok', health.status);

  const anonymous = await call('GET', '/classes');
  check('anonymous request is rejected with 401', anonymous.status === 401, anonymous.status);

  const badLogin = await call('POST', '/auth/login', { body: { email: 'admin@gadallah.school', password: 'nope' } });
  check('wrong password is rejected with 401', badLogin.status === 401, badLogin.status);

  const unknown = await call('GET', '/nope');
  check('unknown route returns 404', unknown.status === 404, unknown.status);

  const admin = await login('admin@gadallah.school');
  const sara = await login('sara.mansour@gadallah.school'); // Mathematics, homeroom of Grade 10 - A
  const hoda = await login('hoda.salem@gadallah.school'); // Arabic, homeroom of Grade 10 - B
  const adam = await login('adam.hany@student.gadallah.school'); // Grade 10 - A
  const ali = await login('ali.nabil@student.gadallah.school'); // Grade 11 - A
  const hany = await login('hany.mostafa@example.com'); // parent of Adam
  check(
    'all five demo accounts can sign in',
    Boolean(admin && sara && hoda && adam && ali && hany),
    { admin: Boolean(admin), sara: Boolean(sara), hoda: Boolean(hoda), adam: Boolean(adam), ali: Boolean(ali), hany: Boolean(hany) }
  );

  // --- the school building is one place, set once --------------------------
  const buildingBefore = await call('GET', '/settings/building', { token: admin });
  const teacherSetsBuilding = await call('PUT', '/settings/building', { token: sara, body: SCHOOL });
  const buildingSet = await call('PUT', '/settings/building', {
    token: admin,
    body: { ...SCHOOL, radius_meters: 250, name: 'مبنى المدرسة' }
  });
  const buildingAfter = await call('GET', '/settings/building', { token: sara });
  check(
    'the building is one place the admin sets once and a teacher can read',
    buildingBefore.status === 200 &&
      buildingBefore.json.data.latitude === SCHOOL.latitude &&
      teacherSetsBuilding.status === 403 &&
      buildingSet.status === 200 &&
      buildingSet.json.data.radius_meters === 250 &&
      buildingAfter.json.data.radius_meters === 250,
    { before: buildingBefore.json.data, teacher: teacherSetsBuilding.status, after: buildingAfter.json.data }
  );

  const me = await call('GET', '/auth/me', { token: sara });
  check(
    'a signed-in account can read its own permissions',
    me.status === 200 && Array.isArray(me.json.data.access.permissions) && me.json.data.access.permissions.includes('content.manage'),
    me.json && me.json.data && me.json.data.access
  );

  // --- reference data ------------------------------------------------------
  const classes = (await call('GET', '/classes', { token: admin })).json.data;
  const classA = classes.find((c) => c.name === 'الصف العاشر - أ');
  const classB = classes.find((c) => c.name === 'الصف العاشر - ب');
  const class11 = classes.find((c) => c.name === 'الصف الحادي عشر - أ');

  const students = (await call('GET', '/students', { token: admin })).json.data.students;
  const adamStudent = students.find((s) => s.full_name === 'آدم هاني');
  const ziadStudent = students.find((s) => s.full_name === 'زياد فتحي');

  const teachers = (await call('GET', '/teachers', { token: admin })).json.data;
  const hodaTeacher = teachers.find((t) => t.full_name === 'هدى سالم');

  check('admin can list classes, students and teachers', Boolean(classA && classB && class11 && adamStudent && hodaTeacher));

  // --- students cannot browse other people --------------------------------
  const studentList = await call('GET', '/students', { token: adam });
  check('student cannot browse the student list (403)', studentList.status === 403, studentList.status);

  const studentOther = await call('GET', `/students/${ziadStudent.student_id}`, { token: adam });
  check('student cannot read another student (403)', studentOther.status === 403, studentOther.status);

  const studentOwn = await call('GET', '/students', { token: sara });
  check('teacher can read students in her classes (200)', studentOwn.status === 200, studentOwn.status);

  const hodaStudents = await call('GET', '/students', { token: hoda });
  const hodaClassIds = new Set([classA.id, classB.id]);
  const hodaSeesOnlyHerClasses = hodaStudents.json.data.students.every((s) => hodaClassIds.has(s.class_id));
  check(
    "teacher's student list only covers her own classes",
    hodaStudents.status === 200 && hodaSeesOnlyHerClasses,
    hodaStudents.json.data.students.map((s) => s.class_id)
  );

  const hodaClass11 = await call('GET', `/classes/${class11.id}`, { token: hoda });
  check('teacher cannot open a class she does not teach (403)', hodaClass11.status === 403, hodaClass11.status);

  // --- parents -------------------------------------------------------------
  const children = await call('GET', '/me/children', { token: hany });
  check(
    'parent sees exactly their own children',
    children.status === 200 && children.json.data.length === 1 && children.json.data[0].full_name === 'آدم هاني',
    children.json && children.json.data
  );

  const parentRoster = await call('GET', `/classes/${classA.id}/students`, { token: hany });
  check('parent cannot read the class roster (403)', parentRoster.status === 403, parentRoster.status);

  const parentBrowse = await call('GET', '/students', { token: hany });
  check('parent cannot browse the student list (403)', parentBrowse.status === 403, parentBrowse.status);

  const ownChild = await call('GET', `/students/${adamStudent ? adamStudent.student_id : 1}`, { token: hany });
  const otherChild = await call('GET', `/students/${ziadStudent.student_id}`, { token: hany });
  check(
    'parent can read their own child and nobody else (200 / 403)',
    ownChild.status === 200 && otherChild.status === 403,
    { own: ownChild.status, other: otherChild.status }
  );

  // --- fees ----------------------------------------------------------------
  const parentInvoices = await call('GET', '/finance/invoices', { token: hany });
  const allOwnFamily = parentInvoices.json.data.invoices.every((invoice) => invoice.student === 'آدم هاني');
  check('parent sees only their own family invoices', parentInvoices.status === 200 && allOwnFamily, parentInvoices.status);

  const ziadInvoices = await call('GET', `/finance/invoices?student_id=${ziadStudent.student_id}`, { token: hany });
  check('parent cannot list another family invoices', ziadInvoices.status === 200 && ziadInvoices.json.data.invoices.length === 0, ziadInvoices.json && ziadInvoices.json.data);

  const studentInvoices = await call('GET', '/finance/invoices', { token: adam });
  check('student cannot read fees (403)', studentInvoices.status === 403, studentInvoices.status);

  const newInvoice = await call('POST', '/finance/invoices', {
    token: admin,
    body: { student_id: adamStudent.student_id, title: 'Lab fee', amount_cents: 25000, due_date: '2027-01-15' }
  });
  check('admin can create an invoice (201)', newInvoice.status === 201, newInvoice.json);

  const overpay = await call('POST', `/finance/invoices/${newInvoice.json.data.id}/payments`, {
    token: admin,
    body: { amount_cents: 30000, method: 'cash' }
  });
  check('payment larger than the balance is rejected (400)', overpay.status === 400, overpay.status);

  const partPayment = await call('POST', `/finance/invoices/${newInvoice.json.data.id}/payments`, {
    token: admin,
    body: { amount_cents: 10000, method: 'cash' }
  });
  check('part payment leaves the invoice partial', partPayment.status === 201 && partPayment.json.data.status === 'partial', partPayment.json && partPayment.json.data && partPayment.json.data.status);

  const voidPartPaid = await call('POST', `/finance/invoices/${newInvoice.json.data.id}/void`, {
    token: admin,
    body: { reason: 'written off by mistake' }
  });
  check('an invoice with payments cannot be voided (409)', voidPartPaid.status === 409, voidPartPaid.status);

  const payment = await call('POST', `/finance/invoices/${newInvoice.json.data.id}/payments`, {
    token: admin,
    body: { amount_cents: 15000, method: 'cash', reference: 'REC-9' }
  });
  check('the rest of the payment marks the invoice paid', payment.status === 201 && payment.json.data.status === 'paid', payment.json && payment.json.data && payment.json.data.status);

  const voidableInvoice = await call('POST', '/finance/invoices', {
    token: admin,
    body: { student_id: adamStudent.student_id, title: 'Trip fee, cancelled', amount_cents: 5000, due_date: '2027-02-01' }
  });
  const voided = await call('POST', `/finance/invoices/${voidableInvoice.json.data.id}/void`, {
    token: admin,
    body: { reason: 'trip cancelled' }
  });
  check('an invoice with no payments can still be voided', voided.status === 200 && voided.json.data.status === 'void', voided.json && voided.json.data && voided.json.data.status);

  const parentPayment = await call('POST', `/finance/invoices/${newInvoice.json.data.id}/payments`, {
    token: hany,
    body: { amount_cents: 100, method: 'cash' }
  });
  check('parent cannot record payments (403)', parentPayment.status === 403, parentPayment.status);

  // --- content -------------------------------------------------------------
  const teacherContent = await call('POST', '/content', {
    token: hoda,
    body: {
      title: 'Arabic grammar notes',
      type: 'document',
      url: 'https://media.example.com/gadallah/arabic/grammar.pdf',
      class_id: classB.id
    }
  });
  check('teacher can add content to her class (201)', teacherContent.status === 201, teacherContent.json);

  const wrongClassContent = await call('POST', '/content', {
    token: hoda,
    body: {
      title: 'Not mine',
      type: 'link',
      url: 'https://example.com/x',
      class_id: class11.id
    }
  });
  check('teacher cannot add content to another class (403)', wrongClassContent.status === 403, wrongClassContent.status);

  const studentContent = await call('GET', '/content', { token: adam });
  const studentSeesOwnClassOnly = studentContent.json.data.items.every((item) => item.class_id === classA.id);
  check(
    'student sees only published content of their own class',
    studentContent.status === 200 && studentContent.json.data.items.length > 0 && studentSeesOwnClassOnly,
    studentContent.json && studentContent.json.data && studentContent.json.data.items.map((i) => i.class_id)
  );

  const otherClassItem = studentContent.json.data.items[0];
  const alienItem = (await call('GET', '/content?class_id=' + class11.id, { token: admin })).json.data.items[0];
  const studentReadsAlien = await call('GET', `/content/${alienItem.id}`, { token: adam });
  check('student cannot open another class content (403)', studentReadsAlien.status === 403, studentReadsAlien.status);
  check('student can open their own class content (200)', (await call('GET', `/content/${otherClassItem.id}`, { token: adam })).status === 200);

  const parentContent = await call('GET', '/content', { token: hany });
  check('parent sees the material for their child class', parentContent.status === 200 && parentContent.json.data.items.length > 0, parentContent.status);

  // --- attendance with location -------------------------------------------
  // A teacher of the test's own, so the suite never collides with the session
  // the seed gives every teacher for today, and never depends on the clock.
  const freshTeacherUser = await call('POST', '/users', {
    token: admin,
    body: {
      role: 'teacher',
      full_name: 'Nour Adel',
      email: 'nour.adel@gadallah.school',
      password: PASSWORD,
      teacher: { employee_code: 'T-900', specialization: 'رياضيات', hired_on: '2024-09-01' }
    }
  });
  check('admin can add a teacher (201)', freshTeacherUser.status === 201, freshTeacherUser.json);
  const freshTeacher = await login('nour.adel@gadallah.school');
  const allTeachers = (await call('GET', '/teachers', { token: admin })).json.data;
  const freshTeacherRow = allTeachers.find((t) => t.full_name === 'Nour Adel');
  check('the new teacher has a teacher profile', Boolean(freshTeacherRow && freshTeacherRow.teacher_id));

  const session = await call('POST', '/attendance/sessions', {
    token: admin,
    body: {
      teacher_id: freshTeacherRow.teacher_id,
      session_date: new Date().toISOString().slice(0, 10),
      opens_at: minutesFromNow(-10),
      closes_at: minutesFromNow(120),
      label: 'حصة اختبار'
    }
  });
  check('admin can open an attendance session (201)', session.status === 201, session.json);
  check('a session carries no coordinates of its own', session.json.data.latitude === undefined, session.json.data);
  const sessionId = session.json.data.id;

  const teacherCreates = await call('POST', '/attendance/sessions', {
    token: freshTeacher,
    body: {
      teacher_id: freshTeacherRow.teacher_id,
      session_date: new Date().toISOString().slice(0, 10),
      opens_at: minutesFromNow(0),
      closes_at: minutesFromNow(60)
    }
  });
  check('teacher cannot create attendance sessions (403)', teacherCreates.status === 403, teacherCreates.status);

  const farCheckIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, {
    token: freshTeacher,
    body: FAR_AWAY
  });
  check('check-in away from the school is refused (422)', farCheckIn.status === 422, farCheckIn.json);

  const otherTeacher = await call('POST', `/attendance/sessions/${sessionId}/check-in`, { token: sara, body: SCHOOL });
  check("another teacher cannot check in on someone else's session (403)", otherTeacher.status === 403, otherTeacher.status);

  const studentCheckIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, { token: adam, body: SCHOOL });
  check('student cannot record attendance (403)', studentCheckIn.status === 403, studentCheckIn.status);

  const checkIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, {
    token: freshTeacher,
    body: { ...SCHOOL, at: minutesFromNow(-240) }
  });
  const checkInAge =
    checkIn.json && checkIn.json.data && checkIn.json.data.check_in_at
      ? Math.abs(Date.now() - Date.parse(checkIn.json.data.check_in_at))
      : null;
  check('check-in at the school is accepted', checkIn.status === 200 && Boolean(checkIn.json.data.check_in_at), checkIn.json);
  check(
    'the check-in time is the server clock, not a time the request brought (forged at ignored)',
    checkInAge !== null && checkInAge < 60000,
    { check_in_at: checkIn.json && checkIn.json.data && checkIn.json.data.check_in_at, age_ms: checkInAge }
  );

  const doubleCheckIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, { token: freshTeacher, body: SCHOOL });
  check('second check-in is refused (409)', doubleCheckIn.status === 409, doubleCheckIn.status);

  const farCheckOut = await call('POST', `/attendance/sessions/${sessionId}/check-out`, { token: freshTeacher, body: FAR_AWAY });
  check('check-out away from the school is refused (422)', farCheckOut.status === 422, farCheckOut.status);

  const checkOut = await call('POST', `/attendance/sessions/${sessionId}/check-out`, { token: freshTeacher, body: SCHOOL });
  check('check-out at the school is accepted', checkOut.status === 200 && checkOut.json.data.status === 'checked_out', checkOut.json && checkOut.json.data && checkOut.json.data.status);

  const saraReads = await call('GET', `/attendance/sessions/${sessionId}`, { token: sara });
  check("teacher cannot read another teacher's session (403)", saraReads.status === 403, saraReads.status);

  const summary = await call('GET', '/attendance/summary', { token: admin });
  check('admin can read the attendance summary', summary.status === 200 && Array.isArray(summary.json.data), summary.status);

  const teacherSummary = await call('GET', '/attendance/summary', { token: freshTeacher });
  check('teacher cannot read the school-wide summary (403)', teacherSummary.status === 403, teacherSummary.status);

  // --- the timetable is the only source of sessions -----------------------
  const slots = await call('GET', '/timetable', { token: admin });
  check('the timetable holds weekly slots', slots.status === 200 && slots.json.data.length > 0, {
    status: slots.status,
    slots: slots.json.data && slots.json.data.length
  });

  const slot = slots.json.data[0];
  // Next Sunday to Saturday: the school week here, which is what the timetable
  // is written against.
  const monday = new Date();
  monday.setDate(monday.getDate() + ((7 - monday.getDay()) % 7 || 7));
  const mondayString = monday.toISOString().slice(0, 10);
  const saturday = new Date(monday);
  saturday.setDate(saturday.getDate() + 6);

  const generated = await call('POST', '/timetable/generate', {
    token: admin,
    body: { from: mondayString, to: saturday.toISOString().slice(0, 10) }
  });
  check('one timetable row produces its session on every matching weekday', generated.status === 200 && generated.json.data.created > 0, generated.json.data);

  const weekSessions = await call('GET', `/attendance/sessions?from=${mondayString}&to=${saturday.toISOString().slice(0, 10)}`, {
    token: admin
  });
  const slotClock = (iso) => {
    const date = new Date(iso);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  };
  // The same class can meet several times a week, so the check is for this
  // slot's own day and hour, not for the teacher in general.
  const fromThatSlot = (weekSessions.json.data || []).filter(
    (session) =>
      session.teacher_id === slot.teacher_id &&
      session.class_id === slot.class_id &&
      slotClock(session.opens_at) === slot.starts_at &&
      new Date(session.opens_at).getDay() === slot.weekday
  );
  check(
    'the slot has exactly one session that week, not one per run',
    fromThatSlot.length === 1,
    { sessions: fromThatSlot.length, slot: { teacher: slot.teacher_id, class: slot.class_id } }
  );

  const regenerated = await call('POST', '/timetable/generate', {
    token: admin,
    body: { from: mondayString, to: saturday.toISOString().slice(0, 10) }
  });
  check('running the generator again adds nothing', regenerated.status === 200 && regenerated.json.data.created === 0, regenerated.json.data);

  // --- roles are data ------------------------------------------------------
  const newRole = await call('POST', '/roles', {
    token: admin,
    body: {
      key: 'librarian',
      name: 'Librarian',
      description: 'Keeps the material library tidy.',
      scope: 'all',
      permissions: ['content.read', 'content.manage', 'classes.read']
    }
  });
  check('admin can add a new role at runtime (201)', newRole.status === 201, newRole.json);

  const librarianUser = await call('POST', '/users', {
    token: admin,
    body: {
      role: 'librarian',
      full_name: 'Rania Sobhy',
      email: 'rania.sobhy@gadallah.school',
      password: PASSWORD
    }
  });
  check('an account can be created on the new role (201)', librarianUser.status === 201, librarianUser.json);

  const librarian = await login('rania.sobhy@gadallah.school');
  const librarianContent = await call('GET', '/content', { token: librarian });
  const librarianUsers = await call('GET', '/users', { token: librarian });
  const librarianAudit = await call('GET', '/admin/audit-logs', { token: librarian });
  check(
    'the new role gets exactly its permissions (content yes, users and audit no)',
    librarianContent.status === 200 && librarianUsers.status === 403 && librarianAudit.status === 403,
    { content: librarianContent.status, users: librarianUsers.status, audit: librarianAudit.status }
  );

  const roleEdit = await call('PUT', `/roles/${newRole.json.data.id}/permissions`, {
    token: admin,
    body: { permissions: ['content.read'] }
  });
  const librarianAfter = await call('POST', '/content', {
    token: librarian,
    body: { title: 'x', type: 'link', url: 'https://example.com', class_id: classA.id }
  });
  check(
    'removing a permission takes effect immediately on the next request',
    roleEdit.status === 200 && librarianAfter.status === 403,
    { edit: roleEdit.status, after: librarianAfter.status }
  );

  // --- student creation and admin surface ---------------------------------
  const createdStudent = await call('POST', '/users', {
    token: admin,
    body: {
      role: 'student',
      full_name: 'Yara Sameh',
      email: 'yara.sameh@student.gadallah.school',
      password: PASSWORD,
      student: { student_code: 'GS-2026-901', date_of_birth: '2010-06-06', grade_level: 10, class_id: classA.id }
    }
  });
  check('admin can enrol a new student (201)', createdStudent.status === 201, createdStudent.json);

  const missingProfile = await call('POST', '/users', {
    token: admin,
    body: { role: 'student', full_name: 'No Profile', email: 'no.profile@student.gadallah.school', password: PASSWORD }
  });
  check('a student account without a student block is rejected (400)', missingProfile.status === 400, missingProfile.status);

  const stats = await call('GET', '/admin/stats', { token: admin });
  check('admin dashboard figures load', stats.status === 200 && stats.json.data.students >= 8, stats.json && stats.json.data);

  const auditLogs = await call('GET', '/admin/audit-logs', { token: admin });
  check('audit trail recorded the changes', auditLogs.status === 200 && auditLogs.json.data.logs.length > 0, auditLogs.status);

  // --- the role model: no supervisor, floor and general instead -----------
  const roles = (await call('GET', '/roles', { token: admin })).json.data;
  const roleKeys = roles.map((role) => role.key);
  const floorRole = roles.find((role) => role.key === 'floor_supervisor');
  const generalRole = roles.find((role) => role.key === 'general_supervisor');
  check('the example supervisor role is gone', !roleKeys.includes('supervisor'), roleKeys);
  check(
    'floor and general supervisors exist and read Arabic in the app',
    Boolean(floorRole && generalRole) && floorRole.name === 'مشرف دور' && generalRole.name === 'مشرف عام',
    { floor: floorRole && floorRole.name, general: generalRole && generalRole.name }
  );

  const secondGeneral = await call('POST', '/users', {
    token: admin,
    body: {
      role: 'general_supervisor',
      full_name: 'مشرف عام تاني',
      email: 'second.general@gadallah.school',
      password: PASSWORD
    }
  });
  check('the school keeps one general supervisor (409)', secondGeneral.status === 409, secondGeneral.json);

  const samah = await login('samah.fouad@gadallah.school');
  const samahUser = (await call('GET', '/users?search=' + encodeURIComponent('سماح'), { token: admin })).json.data.users[0];
  const samahClasses = await call('GET', '/classes', { token: samah });
  const samahClassIds = new Set((samahClasses.json.data || []).map((klass) => klass.id));
  const samahForeign = await call('GET', `/classes/${class11.id}`, { token: samah });
  check(
    'a floor supervisor reaches the assigned classes and nothing else',
    samahClasses.status === 200 &&
      samahClassIds.has(classA.id) &&
      samahClassIds.has(classB.id) &&
      !samahClassIds.has(class11.id) &&
      samahForeign.status === 403,
    { ids: [...samahClassIds], foreign: samahForeign.status }
  );

  const samahStudents = await call('GET', '/students', { token: samah });
  const samahSeesOwnClasses = (samahStudents.json.data.students || []).every(
    (student) => student.class_id === classA.id || student.class_id === classB.id
  );
  check('a floor supervisor sees only students of the assigned classes', samahStudents.status === 200 && samahSeesOwnClasses, samahStudents.json.data);

  // --- student attendance: teacher records, supervisor fixes, office overrides --
  const hodaSession = (await call('GET', '/attendance/sessions?date=' + new Date().toISOString().slice(0, 10), {
    token: admin
  })).json.data.find((session) => session.teacher_id === hodaTeacher.teacher_id);
  check('the seeded session belongs to a class', Boolean(hodaSession && hodaSession.class_id), hodaSession);

  const emptyRoster = await call('GET', `/attendance/sessions/${hodaSession.id}/students`, { token: hoda });
  check(
    'the teacher opens the class roster for their session',
    emptyRoster.status === 200 && emptyRoster.json.data.students.length > 0 && emptyRoster.json.data.recorded === 0,
    { status: emptyRoster.status, students: emptyRoster.json.data && emptyRoster.json.data.students.length }
  );

  const rosterIds = emptyRoster.json.data.students.map((student) => student.student_id);
  const teacherMarks = await call('PUT', `/attendance/sessions/${hodaSession.id}/students`, {
    token: hoda,
    body: {
      records: [
        { student_id: rosterIds[0], status: 'present' },
        { student_id: rosterIds[1], status: 'late', minutes_late: 12 }
      ]
    }
  });
  check(
    'the teacher records the class in one request',
    teacherMarks.status === 200 && teacherMarks.json.data.recorded === 2,
    { status: teacherMarks.status, recorded: teacherMarks.json.data && teacherMarks.json.data.recorded }
  );

  const supervisorFixes = await call('PUT', `/attendance/sessions/${hodaSession.id}/students/${rosterIds[1]}`, {
    token: samah,
    body: { status: 'late', minutes_late: 18, note: 'وصل متأخر 18 دقيقة' }
  });
  const fixedRow = (supervisorFixes.json.data.students || []).find((student) => student.student_id === rosterIds[1]);
  check(
    'a floor supervisor corrects a late arrival in an assigned class',
    supervisorFixes.status === 200 && fixedRow && fixedRow.status === 'late' && fixedRow.minutes_late === 18,
    { status: supervisorFixes.status, row: fixedRow }
  );

  // The floor supervisor holds the same key the teacher does, because that key is
  // what opens the student rows. It does not extend to another teacher's own
  // check-in, which is what "your own session" in its description means.
  const samahCheckIn = await call('POST', `/attendance/sessions/${hodaSession.id}/check-in`, {
    token: samah,
    body: {}
  });
  check(
    'the floor supervisor key writes student rows, not someone else\u2019s check-in (403)',
    samahCheckIn.status === 403,
    samahCheckIn.json
  );

  // Ten days out and in the evening: outside anything the timetable generates
  // for this week, so the session is created rather than refused as a clash.
  const foreignDay = new Date();
  foreignDay.setDate(foreignDay.getDate() + 10);
  const foreignDate = `${foreignDay.getFullYear()}-${String(foreignDay.getMonth() + 1).padStart(2, '0')}-${String(
    foreignDay.getDate()
  ).padStart(2, '0')}`;
  const foreignSession = await call('POST', '/attendance/sessions', {
    token: admin,
    body: {
      teacher_id: teachers.find((t) => t.full_name === 'كريم فؤاد').teacher_id,
      class_id: class11.id,
      session_date: foreignDate,
      opens_at: new Date(`${foreignDate}T18:00:00`).toISOString(),
      closes_at: new Date(`${foreignDate}T19:00:00`).toISOString(),
      label: 'حصة مش مسندة'
    }
  });
  const supervisorForeign = await call('PUT', `/attendance/sessions/${foreignSession.json.data.id}/students`, {
    token: samah,
    body: { records: [{ student_id: rosterIds[0], status: 'present' }] }
  });
  check(
    'a floor supervisor is refused on a class that is not theirs',
    supervisorForeign.status === 403,
    supervisorForeign.json
  );

  const officeOverride = await call('PUT', `/attendance/sessions/${hodaSession.id}/students/${rosterIds[1]}`, {
    token: admin,
    body: { status: 'absent', note: 'اتأكد إنه ما حضرش' }
  });
  const overridden = (officeOverride.json.data.students || []).find((student) => student.student_id === rosterIds[1]);
  check(
    'the office can correct any row',
    officeOverride.status === 200 && overridden && overridden.status === 'absent',
    { status: officeOverride.status, row: overridden }
  );

  // شؤون الطلبة follows attendance across the school, so it can fix a wrong
  // absence in a class it has nothing to do with.
  const affairsUser = await call('POST', '/users', {
    token: admin,
    body: {
      role: 'student_affairs',
      full_name: 'منى صلاح',
      email: 'mona.salah@gadallah.school',
      password: PASSWORD
    }
  });
  check('the student affairs account can be created (201)', affairsUser.status === 201, affairsUser.json);
  const affairs = await login('mona.salah@gadallah.school');
  const class11Students = (await call('GET', `/classes/${class11.id}/students`, { token: admin })).json.data;
  const class11StudentId = (class11Students.students || class11Students || [])[0].student_id;
  const affairsAbsence = await call('PUT', `/attendance/sessions/${foreignSession.json.data.id}/students/${class11StudentId}`, {
    token: affairs,
    body: { status: 'absent', note: 'ما حضرش الحصة' }
  });
  const affairsRow = (affairsAbsence.json.data && affairsAbsence.json.data.students || []).find(
    (student) => student.student_id === class11StudentId
  );
  check(
    'شؤون الطلبة records an absence in a class they are not attached to',
    affairsAbsence.status === 200 && affairsRow && affairsRow.status === 'absent',
    { status: affairsAbsence.status, row: affairsRow }
  );

  // Adam's own class, so his parent has a row to read.
  const adamSessions = await call('GET', '/attendance/sessions?date=' + new Date().toISOString().slice(0, 10), {
    token: admin
  });
  const adamSession = (adamSessions.json.data || []).find((entry) => entry.class_id === adamStudent.class_id);
  if (adamSession) {
    await call('PUT', `/attendance/sessions/${adamSession.id}/students/${adamStudent.student_id}`, {
      token: admin,
      body: { status: 'present' }
    });
  }
  const parentReadsChild = await call('GET', `/attendance/students/${adamStudent.student_id}/attendance`, { token: hany });
  check(
    'a parent reads their own child attendance',
    parentReadsChild.status === 200 && Array.isArray(parentReadsChild.json.data) && parentReadsChild.json.data.length > 0,
    { status: parentReadsChild.status, rows: parentReadsChild.json.data && parentReadsChild.json.data.length }
  );

  // --- the office is unrestricted ----------------------------------------
  const officeCheckIn = await call('POST', `/attendance/sessions/${foreignSession.json.data.id}/check-in`, {
    token: admin,
    body: {}
  });
  check(
    'the office records a check-in on a session it is not attached to, with no position',
    officeCheckIn.status === 200 && Boolean(officeCheckIn.json.data.check_in_at),
    officeCheckIn.json
  );

  const teacherAbsence = await call('PUT', `/attendance/sessions/${hodaSession.id}/students/${rosterIds[0]}`, {
    token: hoda,
    body: { status: 'absent' }
  });
  const absenceRow = (teacherAbsence.json.data && teacherAbsence.json.data.students || []).find(
    (student) => student.student_id === rosterIds[0]
  );
  check(
    'the teacher records an absence in their own class',
    teacherAbsence.status === 200 && absenceRow && absenceRow.status === 'absent',
    { status: teacherAbsence.status, row: absenceRow }
  );

  const untouched = (teacherAbsence.json.data && teacherAbsence.json.data.students || []).find(
    (student) => student.student_id === rosterIds[rosterIds.length - 1]
  );
  check(
    'a student nobody marked stays unmarked, not absent',
    untouched && untouched.status === null,
    { row: untouched }
  );

  // --- the school calendar decides what counts ---------------------------
  const calendarRead = await call('GET', '/calendar', { token: admin });
  check(
    'the calendar knows the year and the weekend',
    calendarRead.status === 200 &&
      calendarRead.json.data.year &&
      Array.isArray(calendarRead.json.data.weekend) &&
      calendarRead.json.data.weekend.length === 2,
    calendarRead.json.data && { year: calendarRead.json.data.year, weekend: calendarRead.json.data.weekend }
  );

  const nextWeekday = (target) => {
    const date = new Date();
    do {
      date.setDate(date.getDate() + 1);
    } while (date.getDay() !== target);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  // A Friday, marked absent, must not count.
  const friday = nextWeekday(5);
  const fridaySession = await call('POST', '/attendance/sessions', {
    token: admin,
    body: {
      teacher_id: hodaTeacher.teacher_id,
      class_id: hodaSession.class_id,
      session_date: friday,
      opens_at: new Date(`${friday}T18:00:00`).toISOString(),
      closes_at: new Date(`${friday}T19:00:00`).toISOString(),
      label: 'حصة يوم الجمعة'
    }
  });
  const fridayStudent = rosterIds[1];
  await call('PUT', `/attendance/sessions/${fridaySession.json.data.id}/students`, {
    token: admin,
    body: { records: [{ student_id: fridayStudent, status: 'absent' }] }
  });
  const fridayRead = await call('GET', `/attendance/students/${fridayStudent}/attendance`, { token: admin });
  const fridayRow = (fridayRead.json.data || []).find((row) => row.session_id === fridaySession.json.data.id);
  check(
    'a Friday session never counts as an absence',
    fridayRow && fridayRow.status === 'absent' && fridayRow.counts === false,
    { row: fridayRow }
  );

  // A normal day counts, then the office closes it and it stops counting
  // without losing the row that was already written.
  const schoolDay = nextWeekday(1);
  const closedSession = await call('POST', '/attendance/sessions', {
    token: admin,
    body: {
      teacher_id: hodaTeacher.teacher_id,
      class_id: hodaSession.class_id,
      session_date: schoolDay,
      opens_at: new Date(`${schoolDay}T18:00:00`).toISOString(),
      closes_at: new Date(`${schoolDay}T19:00:00`).toISOString(),
      label: 'حصة يوم عادي'
    }
  });
  await call('PUT', `/attendance/sessions/${closedSession.json.data.id}/students`, {
    token: admin,
    body: { records: [{ student_id: fridayStudent, status: 'absent' }] }
  });
  const beforeClosing = (await call('GET', `/attendance/students/${fridayStudent}/attendance`, { token: admin })).json.data.find(
    (row) => row.session_id === closedSession.json.data.id
  );
  const closeDay = await call('PUT', `/calendar/days/${schoolDay}`, {
    token: admin,
    body: { kind: 'closed', note: 'مطر' }
  });
  const afterClosing = (await call('GET', `/attendance/students/${fridayStudent}/attendance`, { token: admin })).json.data.find(
    (row) => row.session_id === closedSession.json.data.id
  );
  check(
    'a normal day counts, and the office can close it',
    closeDay.status === 200 && beforeClosing && beforeClosing.counts === true && afterClosing && afterClosing.counts === false,
    { before: beforeClosing && beforeClosing.counts, after: afterClosing && afterClosing.counts }
  );
  check(
    'closing a day keeps the attendance already recorded',
    Boolean(afterClosing) && afterClosing.status === 'absent' && afterClosing.recorded_at === beforeClosing.recorded_at,
    { row: afterClosing }
  );

  // Beyond the year's end nothing counts, however many sessions exist.
  const yearRow = calendarRead.json.data.year;
  const afterYear = new Date(`${yearRow.ends_on}T00:00:00`);
  afterYear.setDate(afterYear.getDate() + 1);
  const afterYearDay = `${afterYear.getFullYear()}-${String(afterYear.getMonth() + 1).padStart(2, '0')}-${String(
    afterYear.getDate()
  ).padStart(2, '0')}`;
  const afterYearSession = await call('POST', '/attendance/sessions', {
    token: admin,
    body: {
      teacher_id: hodaTeacher.teacher_id,
      class_id: hodaSession.class_id,
      session_date: afterYearDay,
      opens_at: new Date(`${afterYearDay}T18:00:00`).toISOString(),
      closes_at: new Date(`${afterYearDay}T19:00:00`).toISOString(),
      label: 'حصة بعد آخر السنة'
    }
  });
  await call('PUT', `/attendance/sessions/${afterYearSession.json.data.id}/students`, {
    token: admin,
    body: { records: [{ student_id: fridayStudent, status: 'absent' }] }
  });
  const afterYearRow = (await call('GET', `/attendance/students/${fridayStudent}/attendance`, { token: admin })).json.data.find(
    (row) => row.session_id === afterYearSession.json.data.id
  );
  check(
    'a date after the year end never counts',
    afterYearRow && afterYearRow.status === 'absent' && afterYearRow.counts === false,
    { row: afterYearRow }
  );



  const otherStudent = rosterIds.find((id) => id !== adamStudent.student_id);
  const adamReadsOther = await call('GET', `/attendance/students/${otherStudent}/attendance`, { token: adam });
  check('a student cannot read another student attendance (403)', adamReadsOther.status === 403, adamReadsOther.status);

  const reassign = await call('PUT', `/users/${samahUser.id}/assignments`, {
    token: admin,
    body: { class_ids: [class11.id] }
  });
  const samahAfter = await call('GET', '/classes', { token: samah });
  check(
    're-assigning the supervisor changes what they reach at once',
    reassign.status === 200 &&
      samahAfter.json.data.length === 1 &&
      samahAfter.json.data[0].id === class11.id,
    samahAfter.json.data
  );

  const assignToNonSupervisor = await call('PUT', `/users/${hodaTeacher.user_id}/assignments`, {
    token: admin,
    body: { class_ids: [classA.id] }
  });
  check('assignments only apply to a floor supervisor (400)', assignToNonSupervisor.status === 400, assignToNonSupervisor.status);

  // --- role changes keep a working account --------------------------------
  const tempStudent = await call('POST', '/users', {
    token: admin,
    body: {
      role: 'student',
      full_name: 'طالب مؤقت',
      email: 'temp.student@student.gadallah.school',
      password: PASSWORD,
      student: { student_code: 'GS-2026-777', date_of_birth: '2011-02-02', grade_level: 10 }
    }
  });
  const tempId = tempStudent.json.data.user.id;
  const changeWithoutProfile = await call('PATCH', `/users/${tempId}`, { token: admin, body: { role: 'teacher' } });
  const changeWithProfile = await call('PATCH', `/users/${tempId}`, {
    token: admin,
    body: { role: 'teacher', teacher: { employee_code: 'T-777', specialization: 'كيمياء', hired_on: '2026-09-01' } }
  });
  const tempLogin = await login('temp.student@student.gadallah.school');
  const tempClasses = await call('GET', '/me/classes', { token: tempLogin });
  check('a role change without the new profile is refused (400)', changeWithoutProfile.status === 400, changeWithoutProfile.json);
  check(
    'a role change with the new profile leaves a usable account',
    changeWithProfile.status === 200 &&
      changeWithProfile.json.data.profile &&
      changeWithProfile.json.data.profile.employee_code === 'T-777' &&
      tempClasses.status === 200,
    { change: changeWithProfile.status, profile: changeWithProfile.json.data && changeWithProfile.json.data.profile, classes: tempClasses.status }
  );

  // --- the last admin stays -----------------------------------------------
  const adminUser = (await call('GET', '/auth/me', { token: admin })).json.data.user;
  const selfDemote = await call('PATCH', `/users/${adminUser.id}`, {
    token: admin,
    body: { role: 'teacher', teacher: { employee_code: 'T-900', specialization: 'إدارة', hired_on: '2026-09-01' } }
  });
  check('the last admin cannot move themselves out of the office (409)', selfDemote.status === 409, selfDemote.json);

  // --- fees: the rule, the bill, and who may touch which -----------------
  const gradeFee = await call('POST', '/fees', {
    token: admin,
    body: { title: 'مصروفات السنة - الصف العاشر', amount_cents: 500000, due_date: nextWeekday(1), target_kind: 'grade', target_grade: 10 }
  });
  check('a fee can be set for a grade (201)', gradeFee.status === 201 && gradeFee.json.data.target_kind === 'grade', gradeFee.json);

  const firstRun = await call('POST', `/fees/${gradeFee.json.data.id}/generate`, { token: admin });
  const secondRun = await call('POST', `/fees/${gradeFee.json.data.id}/generate`, { token: admin });
  check(
    'generating a fee bills each student once, and a second run bills nobody',
    firstRun.status === 200 && firstRun.json.data.created > 0 && secondRun.json.data.created === 0,
    { first: firstRun.json.data, second: secondRun.json.data }
  );

  // An adjustment changes what one student owes and keeps the original price.
  const booksFee = await call('POST', '/fees', {
    token: admin,
    body: { title: 'كتب وزي - الصف العاشر', amount_cents: 100000, due_date: nextWeekday(1), target_kind: 'grade', target_grade: 10 }
  });
  const discount = await call('POST', `/fees/${booksFee.json.data.id}/adjustments`, {
    token: admin,
    body: { student_id: adamStudent.student_id, kind: 'amount', value: 20000, reason: 'خصم أخ' }
  });
  check('an adjustment can be recorded with its reason (201)', discount.status === 201, discount.json);
  await call('POST', `/fees/${booksFee.json.data.id}/generate`, { token: admin });
  const adamInvoices = await call('GET', `/finance/invoices?student_id=${adamStudent.student_id}`, { token: admin });
  const booksInvoice = (adamInvoices.json.data.invoices || adamInvoices.json.data || []).find(
    (invoice) => invoice.title === 'كتب وزي - الصف العاشر'
  );
  check(
    'the adjustment reduces the invoice and the original price is still there',
    booksInvoice && booksInvoice.amount_cents === 80000 && booksInvoice.base_amount_cents === 100000,
    booksInvoice
  );

  const parentFeeView = await call('GET', '/finance/invoices', { token: hany });
  const parentRows = parentFeeView.json.data.invoices || parentFeeView.json.data || [];
  check(
    'a parent sees only their own children on the fees page',
    parentFeeView.status === 200 && parentRows.length > 0 && parentRows.every((invoice) => invoice.student_id === adamStudent.student_id),
    { rows: parentRows.length }
  );

  // The bus supervisor owns the bus, and only the bus.
  const busUser = await call('POST', '/users', {
    token: admin,
    body: { role: 'bus_supervisor', full_name: 'سمير عبد الله', email: 'samir.abdullah@gadallah.school', password: PASSWORD }
  });
  check('the bus supervisor account can be created (201)', busUser.status === 201, busUser.json);
  const busToken = await login('samir.abdullah@gadallah.school');
  const busRoster = await call('POST', '/bus', {
    token: busToken,
    body: { student_id: adamStudent.student_id, amount_cents: 300000, starts_on: nextWeekday(1) }
  });
  check('the bus supervisor adds a subscription to the roster (201)', busRoster.status === 201, busRoster.json);
  const busFeeAttempt = await call('POST', '/fees', {
    token: busToken,
    body: { title: 'مصروفات السنة - الصف العاشر', amount_cents: 500000, due_date: nextWeekday(1), target_kind: 'grade', target_grade: 10 }
  });
  check('the bus supervisor cannot touch a grade fee (403)', busFeeAttempt.status === 403, busFeeAttempt.json);

  const busFee = await call('POST', '/fees', {
    token: busToken,
    body: { title: 'اشتراك الباص', amount_cents: 300000, due_date: nextWeekday(1), target_kind: 'bus' }
  });
  const busGenerated = await call('POST', `/fees/${busFee.json.data.id}/generate`, { token: busToken });
  const busInvoiceRows = (await call('GET', '/finance/invoices?student_id=' + adamStudent.student_id, { token: admin })).json.data;
  const busInvoice = (busInvoiceRows.invoices || busInvoiceRows).find((invoice) => invoice.title === 'اشتراك الباص');
  check(
    'the bus fee lands on the bus roster at the subscription price',
    busFee.status === 201 && busGenerated.json.data.created > 0 && busInvoice && busInvoice.amount_cents === 300000,
    { fee: busFee.status, generated: busGenerated.json.data, invoice: busInvoice }
  );

  // The bus supervisor reads the bus and nothing else on the money side.
  const busFeeList = await call('GET', '/fees', { token: busToken });
  const busFeeRows = busFeeList.json.data || [];
  check(
    'the bus supervisor sees the bus fee and no other fee',
    busFeeList.status === 200 && busFeeRows.length > 0 && busFeeRows.every((fee) => fee.target_kind === 'bus'),
    { rows: busFeeRows.map((fee) => fee.target_kind) }
  );
  const busGradeFee = await call('GET', `/fees/${booksFee.json.data.id}`, { token: busToken });
  check('the bus supervisor cannot open a grade fee (403)', busGradeFee.status === 403, busGradeFee.json);

  const busInvoiceList = await call('GET', '/finance/invoices', { token: busToken });
  const busInvoiceRows2 = busInvoiceList.json.data.invoices || [];
  check(
    'the bus supervisor sees only the invoices the bus fee created',
    busInvoiceList.status === 200 &&
      busInvoiceRows2.length > 0 &&
      busInvoiceRows2.every((invoice) => String(invoice.title).includes('الباص')),
    { rows: busInvoiceRows2.map((invoice) => invoice.title) }
  );
  const busForeignInvoice = await call('GET', `/finance/invoices/${booksInvoice.id}`, { token: busToken });
  check('the bus supervisor cannot open another invoice (403)', busForeignInvoice.status === 403, busForeignInvoice.json);

} catch (err) {
  failed += 1;
  lines.push(`  ERROR ${err.stack || err.message}`);
} finally {
  await new Promise((resolve) => server.close(resolve));
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(dbFile + suffix)) fs.rmSync(dbFile + suffix);
  }
}

console.log(lines.join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
