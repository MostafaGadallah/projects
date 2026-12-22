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

  const me = await call('GET', '/auth/me', { token: sara });
  check(
    'a signed-in account can read its own permissions',
    me.status === 200 && Array.isArray(me.json.data.access.permissions) && me.json.data.access.permissions.includes('content.manage'),
    me.json && me.json.data && me.json.data.access
  );

  // --- reference data ------------------------------------------------------
  const classes = (await call('GET', '/classes', { token: admin })).json.data;
  const classA = classes.find((c) => c.name === 'Grade 10 - A');
  const classB = classes.find((c) => c.name === 'Grade 10 - B');
  const class11 = classes.find((c) => c.name === 'Grade 11 - A');

  const students = (await call('GET', '/students', { token: admin })).json.data.students;
  const adamStudent = students.find((s) => s.full_name === 'Adam Hany');
  const ziadStudent = students.find((s) => s.full_name === 'Ziad Fathy');

  const teachers = (await call('GET', '/teachers', { token: admin })).json.data;
  const hodaTeacher = teachers.find((t) => t.full_name === 'Hoda Salem');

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
    children.status === 200 && children.json.data.length === 1 && children.json.data[0].full_name === 'Adam Hany',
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
  const allOwnFamily = parentInvoices.json.data.invoices.every((invoice) => invoice.student === 'Adam Hany');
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

  const payment = await call('POST', `/finance/invoices/${newInvoice.json.data.id}/payments`, {
    token: admin,
    body: { amount_cents: 25000, method: 'cash', reference: 'REC-9' }
  });
  check('full payment marks the invoice paid', payment.status === 201 && payment.json.data.status === 'paid', payment.json && payment.json.data && payment.json.data.status);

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
  const session = await call('POST', '/attendance/sessions', {
    token: admin,
    body: {
      teacher_id: hodaTeacher.teacher_id,
      session_date: new Date().toISOString().slice(0, 10),
      opens_at: minutesFromNow(-10),
      closes_at: minutesFromNow(120),
      label: 'Smoke test window',
      latitude: SCHOOL.latitude,
      longitude: SCHOOL.longitude,
      radius_meters: 200
    }
  });
  check('admin can open an attendance session (201)', session.status === 201, session.json);
  const sessionId = session.json.data.id;

  const teacherCreates = await call('POST', '/attendance/sessions', {
    token: hoda,
    body: {
      teacher_id: hodaTeacher.teacher_id,
      session_date: new Date().toISOString().slice(0, 10),
      opens_at: minutesFromNow(0),
      closes_at: minutesFromNow(60),
      latitude: SCHOOL.latitude,
      longitude: SCHOOL.longitude
    }
  });
  check('teacher cannot create attendance sessions (403)', teacherCreates.status === 403, teacherCreates.status);

  const farCheckIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, {
    token: hoda,
    body: FAR_AWAY
  });
  check('check-in away from the school is refused (422)', farCheckIn.status === 422, farCheckIn.json);

  const otherTeacher = await call('POST', `/attendance/sessions/${sessionId}/check-in`, { token: sara, body: SCHOOL });
  check("another teacher cannot check in on someone else's session (403)", otherTeacher.status === 403, otherTeacher.status);

  const studentCheckIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, { token: adam, body: SCHOOL });
  check('student cannot record attendance (403)', studentCheckIn.status === 403, studentCheckIn.status);

  const checkIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, { token: hoda, body: SCHOOL });
  check('check-in at the school is accepted', checkIn.status === 200 && Boolean(checkIn.json.data.check_in_at), checkIn.json);

  const doubleCheckIn = await call('POST', `/attendance/sessions/${sessionId}/check-in`, { token: hoda, body: SCHOOL });
  check('second check-in is refused (409)', doubleCheckIn.status === 409, doubleCheckIn.status);

  const farCheckOut = await call('POST', `/attendance/sessions/${sessionId}/check-out`, { token: hoda, body: FAR_AWAY });
  check('check-out away from the school is refused (422)', farCheckOut.status === 422, farCheckOut.status);

  const checkOut = await call('POST', `/attendance/sessions/${sessionId}/check-out`, { token: hoda, body: SCHOOL });
  check('check-out at the school is accepted', checkOut.status === 200 && checkOut.json.data.status === 'checked_out', checkOut.json && checkOut.json.data && checkOut.json.data.status);

  const saraReads = await call('GET', `/attendance/sessions/${sessionId}`, { token: sara });
  check("teacher cannot read another teacher's session (403)", saraReads.status === 403, saraReads.status);

  const summary = await call('GET', '/attendance/summary', { token: admin });
  check('admin can read the attendance summary', summary.status === 200 && Array.isArray(summary.json.data), summary.status);

  const teacherSummary = await call('GET', '/attendance/summary', { token: hoda });
  check('teacher cannot read the school-wide summary (403)', teacherSummary.status === 403, teacherSummary.status);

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
      student: { student_code: 'GS-2026-009', date_of_birth: '2010-06-06', grade_level: 10, class_id: classA.id }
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
