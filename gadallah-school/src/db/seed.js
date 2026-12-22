'use strict';

const config = require('../config');
const db = require('./connection');
const { hashPassword } = require('../utils/password');

// Demo data for the Gadallah School. Safe to re-run only after a reset:
//   npm run reset
// It refuses to touch a database that already holds accounts.
// The people, classes and material are Arabic because the app is Arabic-first.

const PASSWORD = config.seedDefaultPassword;
const BUILDING = { name: 'مبنى المدرسة', latitude: 30.0131, longitude: 31.2089, radius_meters: 200 };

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
    // --- building location ------------------------------------------------
    // Set once: every check-in is measured against this one point.
    const putSetting = db.prepare(
      `INSERT INTO school_settings (key, value, updated_at, updated_by) VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), NULL)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    );
    putSetting.run('building.name', BUILDING.name);
    putSetting.run('building.latitude', String(BUILDING.latitude));
    putSetting.run('building.longitude', String(BUILDING.longitude));
    putSetting.run('building.radius_meters', String(BUILDING.radius_meters));

    // --- academic year -----------------------------------------------------
    const yearId = Number(
      db
        .prepare('INSERT INTO academic_years (name, starts_on, ends_on, is_current) VALUES (?, ?, ?, 1)')
        .run('2026/2027', '2026-09-01', '2027-06-30').lastInsertRowid
    );

    // --- admin -------------------------------------------------------------
    const adminUserId = Number(
      insertUser.run(roleId('admin'), 'نور عبد الرحمن', 'admin@gadallah.school', '+201000000001', passwordHash)
        .lastInsertRowid
    );

    // --- teachers ----------------------------------------------------------
    const teacherSpecs = [
      ['سارة منصور', 'sara.mansour@gadallah.school', 'T-001', 'رياضيات', '2021-09-01'],
      ['كريم فؤاد', 'karim.fouad@gadallah.school', 'T-002', 'فيزياء', '2019-09-01'],
      ['هدى سالم', 'hoda.salem@gadallah.school', 'T-003', 'لغة عربية', '2022-02-15'],
      ['يوسف أمين', 'youssef.amin@gadallah.school', 'T-004', 'لغة إنجليزية', '2020-09-01'],
      ['منى خليل', 'mona.khalil@gadallah.school', 'T-005', 'حاسب آلي', '2023-09-01']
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
      ['الرياضيات', 'MATH101', 'جبر وهندسة وحساب مثلثات للصفين العاشر والحادي عشر.'],
      ['الفيزياء', 'PHY101', 'الحركة والموجات والكهرباء.'],
      ['اللغة العربية', 'ARB101', 'النصوص والقواعد والكتابة.'],
      ['اللغة الإنجليزية', 'ENG101', 'قراءة وكتابة ومحادثة.'],
      ['الحاسب الآلي', 'CS101', 'أساسيات البرمجة وأساسيات الويب.']
    ];
    const subjectIds = subjectSpecs.map(([name, code, description]) =>
      Number(
        db.prepare('INSERT INTO subjects (name, code, description) VALUES (?, ?, ?)').run(name, code, description)
          .lastInsertRowid
      )
    );

    // --- classes -----------------------------------------------------------
    const classSpecs = [
      ['الصف العاشر - أ', 10, 'B12', teacherIds[0], 30],
      ['الصف العاشر - ب', 10, 'B14', teacherIds[2], 28],
      ['الصف الحادي عشر - أ', 11, 'C21', teacherIds[1], 26]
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
    // الصف العاشر - أ takes all five subjects.
    assignSubject.run(classIds[0], subjectIds[0], teacherIds[0], 5);
    assignSubject.run(classIds[0], subjectIds[1], teacherIds[1], 4);
    assignSubject.run(classIds[0], subjectIds[2], teacherIds[2], 4);
    assignSubject.run(classIds[0], subjectIds[3], teacherIds[3], 4);
    assignSubject.run(classIds[0], subjectIds[4], teacherIds[4], 3);
    // الصف العاشر - ب takes four.
    assignSubject.run(classIds[1], subjectIds[0], teacherIds[0], 5);
    assignSubject.run(classIds[1], subjectIds[1], teacherIds[1], 4);
    assignSubject.run(classIds[1], subjectIds[2], teacherIds[2], 4);
    assignSubject.run(classIds[1], subjectIds[3], teacherIds[3], 4);
    // الصف الحادي عشر - أ takes three.
    assignSubject.run(classIds[2], subjectIds[0], teacherIds[0], 6);
    assignSubject.run(classIds[2], subjectIds[1], teacherIds[1], 5);
    assignSubject.run(classIds[2], subjectIds[4], teacherIds[4], 4);

    // --- students ----------------------------------------------------------
    const studentSpecs = [
      ['آدم هاني', 'adam.hany@student.gadallah.school', 'GS-2026-001', '2010-03-14', 10, 0],
      ['ملك شريف', 'malak.sherif@student.gadallah.school', 'GS-2026-002', '2010-07-22', 10, 0],
      ['عمر طارق', 'omar.tarek@student.gadallah.school', 'GS-2026-003', '2010-11-02', 10, 0],
      ['جنى هشام', 'jana.hesham@student.gadallah.school', 'GS-2026-004', '2010-01-30', 10, 1],
      ['علي نبيل', 'ali.nabil@student.gadallah.school', 'GS-2026-005', '2009-05-18', 11, 2],
      ['سلمى عادل', 'salma.adel@student.gadallah.school', 'GS-2026-006', '2009-09-09', 11, 2],
      ['زياد فتحي', 'ziad.fathy@student.gadallah.school', 'GS-2026-007', '2009-12-21', 11, 2],
      ['نور إبراهيم', 'nour.ibrahim@student.gadallah.school', 'GS-2026-008', '2009-04-07', 11, 2]
    ];
    const enroll = db.prepare(
      "INSERT INTO enrollments (student_id, class_id, academic_year_id, status, enrolled_on) VALUES (?, ?, ?, 'active', ?)"
    );
    const studentIds = studentSpecs.map(([name, email, code, dob, grade, classIndex], index) => {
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
      ['هاني مصطفى', 'hany.mostafa@example.com', 'محاسب', [[0, 'الأب', 1]]],
      ['شريف كمال', 'sherif.kamal@example.com', 'مهندس مدني', [[1, 'الأب', 1]]],
      ['طارق سامي', 'tarek.sami@example.com', 'صيدلي', [[2, 'الأب', 1]]],
      ['عادل فتحي', 'adel.fathy@example.com', 'مدرس', [[6, 'الأب', 1]]]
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

    // --- supervisors -------------------------------------------------------
    // One floor supervisor following two classes, and one general supervisor
    // above them who sees the whole school.
    const floorUserId = Number(
      insertUser.run(roleId('floor_supervisor'), 'سماح فؤاد', 'samah.fouad@gadallah.school', '+201000000401', passwordHash)
        .lastInsertRowid
    );
    db.prepare('INSERT INTO supervisor_assignments (user_id, class_id) VALUES (?, ?)').run(floorUserId, classIds[0]);
    db.prepare('INSERT INTO supervisor_assignments (user_id, class_id) VALUES (?, ?)').run(floorUserId, classIds[1]);

    insertUser.run(
      roleId('general_supervisor'),
      'محمود عزت',
      'mahmoud.ezzat@gadallah.school',
      '+201000000402',
      passwordHash
    );

    // --- attendance sessions ----------------------------------------------
    // Yesterday: closed, with records. Today: still open for the morning.
    const insertSession = db.prepare(
      `INSERT INTO attendance_sessions (teacher_id, class_id, session_date, opens_at, closes_at, label, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const classOfTeacher = db.prepare(
      'SELECT class_id FROM class_subjects WHERE teacher_id = ? ORDER BY class_id LIMIT 1'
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
          (classOfTeacher.get(teacherId) || {}).class_id || null,
          dayOnly(-1),
          iso(at(-1, 5, 30)),
          iso(at(-1, 12, 0)),
          'يوم دراسي',
          adminUserId
        ).lastInsertRowid
      );
      const late = index === 2;
      const checkIn = late ? at(-1, 6, 5) : at(-1, 5, 25);
      insertAttendance.run(
        yesterday,
        teacherId,
        iso(checkIn),
        BUILDING.latitude,
        BUILDING.longitude,
        42,
        iso(at(-1, 11, 55)),
        BUILDING.latitude,
        BUILDING.longitude,
        51,
        'checked_out',
        late ? 35 : 0
      );

      insertSession.run(
        teacherId,
        (classOfTeacher.get(teacherId) || {}).class_id || null,
        dayOnly(0),
        iso(at(0, 5, 30)),
        iso(at(0, 12, 0)),
        'يوم دراسي',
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
      'النهايات: مقدمة',
      'أول درس في وحدة التفاضل. اتفرج عليه قبل يوم الأحد.',
      'video',
      `${media}/math/grade-10/limits-intro.mp4`,
      'school-storage',
      classIds[0],
      subjectIds[0],
      adminUserId,
      1
    );
    insertContent.run(
      'ورقة تدريبات النهايات ١',
      'عشرين سؤال تدريب والإجابات في آخر ورقة.',
      'document',
      `${media}/math/grade-10/limits-worksheet-1.pdf`,
      'school-storage',
      classIds[0],
      subjectIds[0],
      adminUserId,
      1
    );
    insertContent.run(
      'شرح قوانين نيوتن',
      'درس مسجل لوحدة الحركة.',
      'video',
      `${media}/physics/grade-10/newton-laws.mp4`,
      'school-storage',
      classIds[0],
      subjectIds[1],
      adminUserId,
      1
    );
    insertContent.run(
      'واجب حلقات التكرار',
      'سلّم سكربت بيطبع جدول الضرب لأي رقم.',
      'assignment',
      'https://classroom.example.com/gadallah/cs/loops',
      'classroom',
      classIds[2],
      subjectIds[4],
      adminUserId,
      1
    );
    insertContent.run(
      'قائمة قراءة العربي - الترم الأول',
      'الخمس قصص اللي هنقراها الترم ده.',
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
        insertInvoice.run(studentId, yearId, 'مصروفات الترم الأول', 650000, '2026-12-15', adminUserId).lastInsertRowid
      );
      if (index < 2) {
        insertPayment.run(tuition, 650000, 'bank_transfer', iso(at(-5, 9, 0)), `TRX-100${index}`, adminUserId);
        db.prepare("UPDATE invoices SET status = 'paid' WHERE id = ?").run(tuition);
      } else if (index === 2) {
        insertPayment.run(tuition, 300000, 'cash', iso(at(-3, 10, 30)), 'REC-2001', adminUserId);
        db.prepare("UPDATE invoices SET status = 'partial' WHERE id = ?").run(tuition);
      }
    });

    insertInvoice.run(studentIds[0], yearId, 'اشتراك الأتوبيس - الترم الأول', 120000, '2026-12-20', adminUserId);
    insertInvoice.run(studentIds[4], yearId, 'اشتراك الأتوبيس - الترم الأول', 120000, '2026-12-20', adminUserId);

    return { adminUserId };
  });

  seed();

  console.log('Seeded demo data.');
  console.log('  Academic year : 2026/2027 (current)');
  console.log('  Accounts      : 1 admin, 5 teachers, 8 students, 4 parents, 1 floor supervisor, 1 general supervisor');
  console.log('  Classes       : الصف العاشر - أ, الصف العاشر - ب, الصف الحادي عشر - أ');
  console.log(`  Building      : ${BUILDING.name} at ${BUILDING.latitude}, ${BUILDING.longitude} (${BUILDING.radius_meters} m)`);
  console.log(`  Every account signs in with the password from SEED_DEFAULT_PASSWORD (${PASSWORD}).`);
  console.log('  admin@gadallah.school, sara.mansour@gadallah.school, adam.hany@student.gadallah.school,');
  console.log('  hany.mostafa@example.com, samah.fouad@gadallah.school, mahmoud.ezzat@gadallah.school');
  db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
