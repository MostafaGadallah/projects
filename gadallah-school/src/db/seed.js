'use strict';

const config = require('../config');
const db = require('./connection');
const { hashPassword } = require('../utils/password');

// Demo data for the Gadallah School. Safe to re-run only after a reset:
//   npm run reset
// It refuses to touch a database that already holds accounts.

const PASSWORD = config.seedDefaultPassword;
const SCHOOL = { latitude: 30.0131, longitude: 31.2089, radius_meters: 200 };

function iso(date) {
  return date.toISOString();
}

function at(dayOffset, hourUtc, minute = 0) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + dayOffset);
  date.setUTCHours(hourUtc, minute, 0, 0);
  return date;
}

function dayOnly(dayOffset) {
  return at(dayOffset, 0).toISOString().slice(0, 10);
}

async function main() {
  const existing = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (existing > 0 && !process.argv.includes('--force')) {
    console.error(`The database already has ${existing} accounts. Run "npm run reset" first, or pass --force.`);
    process.exit(1);
  }
  if (config.isProduction && !process.argv.includes('--force')) {
    console.error('Refusing to seed demo data with NODE_ENV=production.');
    process.exit(1);
  }

  const passwordHash = await hashPassword(PASSWORD);

  const roleId = (key) => {
    const row = db.prepare('SELECT id FROM roles WHERE key = ?').get(key);
    if (!row) throw new Error(`Role "${key}" is missing. Run "npm run migrate" first.`);
    return row.id;
  };

  const insertUser = db.prepare(
    'INSERT INTO users (role_id, full_name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)'
  );

  const seed = db.transaction(() => {
    // --- academic year -----------------------------------------------------
    const yearId = Number(
      db
        .prepare('INSERT INTO academic_years (name, starts_on, ends_on, is_current) VALUES (?, ?, ?, 1)')
        .run('2026/2027', '2026-09-01', '2027-06-30').lastInsertRowid
    );

    // --- admin -------------------------------------------------------------
    const adminUserId = Number(
      insertUser.run(roleId('admin'), 'Nour Abdelrahman', 'admin@gadallah.school', '+201000000001', passwordHash)
        .lastInsertRowid
    );

    // --- teachers ----------------------------------------------------------
    const teacherSpecs = [
      ['Sara Mansour', 'sara.mansour@gadallah.school', 'T-001', 'Mathematics', '2021-09-01'],
      ['Karim Fouad', 'karim.fouad@gadallah.school', 'T-002', 'Physics', '2019-09-01'],
      ['Hoda Salem', 'hoda.salem@gadallah.school', 'T-003', 'Arabic', '2022-02-15'],
      ['Youssef Amin', 'youssef.amin@gadallah.school', 'T-004', 'English', '2020-09-01'],
      ['Mona Khalil', 'mona.khalil@gadallah.school', 'T-005', 'Computer Science', '2023-09-01']
    ];
    const teacherIds = teacherSpecs.map(([name, email, code, specialization, hiredOn], index) => {
      const userId = Number(
        insertUser.run(roleId('teacher'), name, email, `+2010000001${String(index + 10)}`, passwordHash).lastInsertRowid
      );
      return Number(
        db
          .prepare('INSERT INTO teachers (user_id, employee_code, specialization, hired_on) VALUES (?, ?, ?, ?)')
          .run(userId, code, specialization, hiredOn).lastInsertRowid
      );
    });

    // --- subjects ----------------------------------------------------------
    const subjectSpecs = [
      ['Mathematics', 'MATH101', 'Algebra, geometry and calculus for grades 10-11.'],
      ['Physics', 'PHY101', 'Mechanics, waves and electricity.'],
      ['Arabic', 'ARB101', 'Language, literature and writing.'],
      ['English', 'ENG101', 'Reading, writing and conversation.'],
      ['Computer Science', 'CS101', 'Programming basics with Python and web fundamentals.']
    ];
    const subjectIds = subjectSpecs.map(([name, code, description]) =>
      Number(
        db.prepare('INSERT INTO subjects (name, code, description) VALUES (?, ?, ?)').run(name, code, description)
          .lastInsertRowid
      )
    );

    // --- classes -----------------------------------------------------------
    const classSpecs = [
      ['Grade 10 - A', 10, 'B12', teacherIds[0], 30],
      ['Grade 10 - B', 10, 'B14', teacherIds[2], 28],
      ['Grade 11 - A', 11, 'C21', teacherIds[1], 26]
    ];
    const classIds = classSpecs.map(([name, grade, room, homeroom, capacity]) =>
      Number(
        db
          .prepare(
            'INSERT INTO classes (academic_year_id, name, grade_level, room, homeroom_teacher_id, capacity) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .run(yearId, name, grade, room, homeroom, capacity).lastInsertRowid
      )
    );

    const assignSubject = db.prepare(
      'INSERT INTO class_subjects (class_id, subject_id, teacher_id, periods_per_week) VALUES (?, ?, ?, ?)'
    );
    // Grade 10 - A takes all five subjects.
    assignSubject.run(classIds[0], subjectIds[0], teacherIds[0], 5);
    assignSubject.run(classIds[0], subjectIds[1], teacherIds[1], 4);
    assignSubject.run(classIds[0], subjectIds[2], teacherIds[2], 4);
    assignSubject.run(classIds[0], subjectIds[3], teacherIds[3], 4);
    assignSubject.run(classIds[0], subjectIds[4], teacherIds[4], 3);
    // Grade 10 - B takes four.
    assignSubject.run(classIds[1], subjectIds[0], teacherIds[0], 5);
    assignSubject.run(classIds[1], subjectIds[1], teacherIds[1], 4);
    assignSubject.run(classIds[1], subjectIds[2], teacherIds[2], 4);
    assignSubject.run(classIds[1], subjectIds[3], teacherIds[3], 4);
    // Grade 11 - A takes three.
    assignSubject.run(classIds[2], subjectIds[0], teacherIds[0], 6);
    assignSubject.run(classIds[2], subjectIds[1], teacherIds[1], 5);
    assignSubject.run(classIds[2], subjectIds[4], teacherIds[4], 4);

    // --- students ----------------------------------------------------------
    const studentSpecs = [
      ['Adam Hany', 'GS-2026-001', '2010-03-14', 10, 0],
      ['Malak Sherif', 'GS-2026-002', '2010-07-22', 10, 0],
      ['Omar Tarek', 'GS-2026-003', '2010-11-02', 10, 0],
      ['Jana Hesham', 'GS-2026-004', '2010-01-30', 10, 1],
      ['Ali Nabil', 'GS-2026-005', '2009-05-18', 11, 2],
      ['Salma Adel', 'GS-2026-006', '2009-09-09', 11, 2],
      ['Ziad Fathy', 'GS-2026-007', '2009-12-21', 11, 2],
      ['Nour Ibrahim', 'GS-2026-008', '2009-04-07', 11, 2]
    ];
    const enroll = db.prepare(
      "INSERT INTO enrollments (student_id, class_id, academic_year_id, status, enrolled_on) VALUES (?, ?, ?, 'active', ?)"
    );
    const studentIds = studentSpecs.map(([name, code, dob, grade, classIndex], index) => {
      const email = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@student.gadallah.school`;
      const userId = Number(
        insertUser.run(roleId('student'), name, email, `+2010000002${String(index + 10)}`, passwordHash).lastInsertRowid
      );
      const studentId = Number(
        db
          .prepare('INSERT INTO students (user_id, student_code, date_of_birth, grade_level) VALUES (?, ?, ?, ?)')
          .run(userId, code, dob, grade).lastInsertRowid
      );
      enroll.run(studentId, classIds[classIndex], yearId, '2026-09-01');
      return studentId;
    });

    // --- parents -----------------------------------------------------------
    const parentSpecs = [
      ['Hany Mostafa', 'hany.mostafa@example.com', 'Accountant', [[0, 'father', 1]]],
      ['Sherif Kamal', 'sherif.kamal@example.com', 'Civil engineer', [[1, 'father', 1]]],
      ['Tarek Sami', 'tarek.sami@example.com', 'Pharmacist', [[2, 'father', 1]]],
      ['Adel Fathy', 'adel.fathy@example.com', 'Teacher', [[6, 'father', 1]]]
    ];
    parentSpecs.forEach(([name, email, occupation, children], index) => {
      const userId = Number(
        insertUser.run(roleId('parent'), name, email, `+2010000003${String(index + 10)}`, passwordHash).lastInsertRowid
      );
      const parentId = Number(
        db.prepare('INSERT INTO parents (user_id, occupation) VALUES (?, ?)').run(userId, occupation).lastInsertRowid
      );
      for (const [studentIndex, relationship, primary] of children) {
        db.prepare(
          'INSERT INTO parent_students (parent_id, student_id, relationship, is_primary_contact) VALUES (?, ?, ?, ?)'
        ).run(parentId, studentIds[studentIndex], relationship, primary);
      }
    });

    // --- attendance sessions ----------------------------------------------
    // Yesterday: closed, with records. Today: still open for the morning.
    const insertSession = db.prepare(
      `INSERT INTO attendance_sessions
        (teacher_id, session_date, opens_at, closes_at, label, latitude, longitude, radius_meters, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertAttendance = db.prepare(
      `INSERT INTO teacher_attendance
        (session_id, teacher_id, check_in_at, check_in_latitude, check_in_longitude, check_in_distance_m,
         check_out_at, check_out_latitude, check_out_longitude, check_out_distance_m, status, minutes_late)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    teacherIds.forEach((teacherId, index) => {
      const yesterday = Number(
        insertSession.run(
          teacherId,
          dayOnly(-1),
          iso(at(-1, 5, 30)),
          iso(at(-1, 12, 0)),
          'School day',
          SCHOOL.latitude,
          SCHOOL.longitude,
          SCHOOL.radius_meters,
          adminUserId
        ).lastInsertRowid
      );
      const late = index === 2;
      const checkIn = late ? at(-1, 6, 5) : at(-1, 5, 25);
      insertAttendance.run(
        yesterday,
        teacherId,
        iso(checkIn),
        SCHOOL.latitude,
        SCHOOL.longitude,
        42,
        iso(at(-1, 11, 55)),
        SCHOOL.latitude,
        SCHOOL.longitude,
        51,
        'checked_out',
        late ? 35 : 0
      );

      insertSession.run(
        teacherId,
        dayOnly(0),
        iso(at(0, 5, 30)),
        iso(at(0, 12, 0)),
        'School day',
        SCHOOL.latitude,
        SCHOOL.longitude,
        SCHOOL.radius_meters,
        adminUserId
      );
    });

    // --- content library ---------------------------------------------------
    const insertContent = db.prepare(
      `INSERT INTO content_items (title, description, type, url, provider, class_id, subject_id, created_by, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const media = 'https://media.example.com/gadallah';
    insertContent.run(
      'Limits: an introduction',
      'First lesson of the calculus unit. Watch before Sunday.',
      'video',
      `${media}/math/grade-10/limits-intro.mp4`,
      'school-storage',
      classIds[0],
      subjectIds[0],
      adminUserId,
      1
    );
    insertContent.run(
      'Limits worksheet 1',
      'Twenty practice questions with answers on the last page.',
      'document',
      `${media}/math/grade-10/limits-worksheet-1.pdf`,
      'school-storage',
      classIds[0],
      subjectIds[0],
      adminUserId,
      1
    );
    insertContent.run(
      'Newton laws explained',
      'Recorded lesson for the mechanics unit.',
      'video',
      `${media}/physics/grade-10/newton-laws.mp4`,
      'school-storage',
      classIds[0],
      subjectIds[1],
      adminUserId,
      1
    );
    insertContent.run(
      'Python loops assignment',
      'Submit a script that prints the multiplication table for any number.',
      'assignment',
      'https://classroom.example.com/gadallah/cs/loops',
      'classroom',
      classIds[2],
      subjectIds[4],
      adminUserId,
      1
    );
    insertContent.run(
      'Arabic reading list - term 1',
      'The five short stories we cover this term.',
      'link',
      'https://library.example.com/gadallah/arabic/term-1',
      'library',
      classIds[1],
      subjectIds[2],
      adminUserId,
      1
    );

    // --- fees --------------------------------------------------------------
    const insertInvoice = db.prepare(
      `INSERT INTO invoices (student_id, academic_year_id, title, amount_cents, currency, due_date, status, created_by)
       VALUES (?, ?, ?, ?, 'EGP', ?, 'unpaid', ?)`
    );
    const insertPayment = db.prepare(
      'INSERT INTO payments (invoice_id, amount_cents, method, paid_at, reference, recorded_by) VALUES (?, ?, ?, ?, ?, ?)'
    );

    studentIds.forEach((studentId, index) => {
      const tuition = Number(
        insertInvoice.run(studentId, yearId, 'Term 1 tuition', 650000, '2026-12-15', adminUserId).lastInsertRowid
      );
      if (index < 2) {
        insertPayment.run(tuition, 650000, 'bank_transfer', iso(at(-5, 9, 0)), `TRX-100${index}`, adminUserId);
        db.prepare("UPDATE invoices SET status = 'paid' WHERE id = ?").run(tuition);
      } else if (index === 2) {
        insertPayment.run(tuition, 300000, 'cash', iso(at(-3, 10, 30)), 'REC-2001', adminUserId);
        db.prepare("UPDATE invoices SET status = 'partial' WHERE id = ?").run(tuition);
      }
    });

    insertInvoice.run(studentIds[0], yearId, 'School bus - term 1', 120000, '2026-12-20', adminUserId);
    insertInvoice.run(studentIds[4], yearId, 'School bus - term 1', 120000, '2026-12-20', adminUserId);

    return { adminUserId };
  });

  seed();

  console.log('Seeded demo data.');
  console.log(`  Academic year : 2026/2027 (current)`);
  console.log(`  Accounts      : 1 admin, 5 teachers, 8 students, 4 parents`);
  console.log(`  Classes       : Grade 10 - A, Grade 10 - B, Grade 11 - A`);
  console.log(`  Every account signs in with the password from SEED_DEFAULT_PASSWORD (${PASSWORD}).`);
  console.log('  admin@gadallah.school, sara.mansour@gadallah.school, adam.hany@student.gadallah.school,');
  console.log('  hany.mostafa@example.com');
  db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
