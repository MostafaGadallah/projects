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

    // --- the money desk and the bus ---------------------------------------
    // شؤون الطلبة owns fees and invoices; مسؤول الباص owns the bus roster and
    // the bus fee and nothing else in money. One account each, so both can be
    // opened from the phone without making one first.
    insertUser.run(
      roleId('student_affairs'),
      'منى عبد الحميد',
      'mona.abdelhamid@gadallah.school',
      '+201000000501',
      passwordHash
    );
    insertUser.run(
      roleId('bus_supervisor'),
      'سامي عبد العال',
      'samy.abdelal@gadallah.school',
      '+201000000502',
      passwordHash
    );

    // --- a second admin, and two more floor supervisors ---------------------
    // More than one of each, so every role can be exercised by logging in as a
    // different person and seeing different logic.
    insertUser.run(roleId('admin'), 'هالة سمير', 'hala.samir@gadallah.school', '+201000000002', passwordHash);

    const secondFloor = Number(
      insertUser.run(roleId('floor_supervisor'), 'ليلى مراد', 'layla.morad@gadallah.school', '+201000000403', passwordHash)
        .lastInsertRowid
    );
    db.prepare('INSERT INTO supervisor_assignments (user_id, class_id) VALUES (?, ?)').run(secondFloor, classIds[2]);

    const thirdFloor = Number(
      insertUser.run(roleId('floor_supervisor'), 'عمر شادي', 'omar.shady@gadallah.school', '+201000000404', passwordHash)
        .lastInsertRowid
    );
    db.prepare('INSERT INTO supervisor_assignments (user_id, class_id) VALUES (?, ?)').run(thirdFloor, classIds[0]);

    // --- a full student body ------------------------------------------------
    // Twelve students in every class, so a roster is never empty and marking a
    // class is real work rather than a demo of one row.
    const moreNames = [
      'مريم عادل', 'خالد سمير', 'هبة الله منير', 'سيف الدين', 'رنا مجدي', 'أحمد فتحي',
      'دينا رمضان', 'حسن علي', 'مي عبد الله', 'كريم وليد', 'سارة نبيل', 'مصطفى جميل',
      'هند صلاح', 'إياد منير', 'جميلة رشاد', 'فارس عماد', 'نادية صابر', 'باسم رمزي',
      'روان تامر', 'تامر شوقي', 'لمياء حسن', 'عمران سعيد', 'سلمى فوزي', 'أيمن قدري',
      'نهى رضا', 'وائل حاتم', 'رغد سامح', 'محمود أنور'
    ];
    const perClass = [studentIds.length, 0, 0];
    moreNames.forEach((name, index) => {
      const classIndex = index % classIds.length;
      const sequence = 9 + index;
      const code = `GS-2026-${String(sequence).padStart(3, '0')}`;
      const email = `student${String(sequence).padStart(2, '0')}@student.gadallah.school`;
      const userId = Number(
        insertUser.run(roleId('student'), name, email, `+2010000005${String(index + 10)}`, passwordHash).lastInsertRowid
      );
      const grade = classIndex === 2 ? 11 : 10;
      const studentId = Number(
        db
          .prepare('INSERT INTO students (user_id, student_code, date_of_birth, grade_level) VALUES (?, ?, ?, ?)')
          .run(userId, code, `2010-0${(index % 9) + 1}-1${index % 9}`, grade).lastInsertRowid
      );
      enroll.run(studentId, classIds[classIndex], yearId, '2026-09-01');
      studentIds.push(studentId);
    });

    // One parent for every three of the new students.
    for (let index = 0; index < moreNames.length; index += 3) {
      const parentUserId = Number(
        insertUser.run(
          roleId('parent'),
          `ولي أمر ${moreNames[index].split(' ')[0]}`,
          `parent${String(index / 3 + 1).padStart(2, '0')}@example.com`,
          `+2010000006${String(index + 10)}`,
          passwordHash
        ).lastInsertRowid
      );
      const parentId = Number(
        db.prepare('INSERT INTO parents (user_id, occupation) VALUES (?, ?)').run(parentUserId, 'ولي أمر').lastInsertRowid
      );
      for (const childId of studentIds.slice(8 + index, 8 + index + 3)) {
        db.prepare(
          'INSERT INTO parent_students (parent_id, student_id, relationship, is_primary_contact) VALUES (?, ?, ?, 1)'
        ).run(parentId, childId, 'الأب');
      }
    }

    // --- the timetable ------------------------------------------------------
    // Entered once, at the start of the year. Everything the app shows about
    // sessions comes from these rows, not from anything typed by hand.
    const insertSlot = db.prepare(
      `INSERT INTO timetable_slots (class_id, subject_id, teacher_id, weekday, starts_at, ends_at, room)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const periods = [
      ['07:30', '09:00'],
      ['09:00', '10:30'],
      ['10:45', '12:15'],
      ['12:15', '13:45']
    ];
    const classSubjects = db.prepare(
      `SELECT cs.subject_id, cs.teacher_id FROM class_subjects cs WHERE cs.class_id = ? ORDER BY cs.subject_id`
    );
    const teacherBusy = new Set();
    classIds.forEach((classId, classIndex) => {
      const subjects = classSubjects.all(classId);
      // Sunday to Thursday, the school week here.
      for (let weekday = 0; weekday <= 4; weekday += 1) {
        periods.forEach(([startsAt, endsAt], periodIndex) => {
          for (let attempt = 0; attempt < subjects.length; attempt += 1) {
            const pick = subjects[(weekday * periods.length + periodIndex + classIndex + attempt) % subjects.length];
            const key = `${pick.teacher_id}-${weekday}-${startsAt}`;
            if (teacherBusy.has(key)) continue;
            teacherBusy.add(key);
            insertSlot.run(classId, pick.subject_id, pick.teacher_id, weekday, startsAt, endsAt, classSpecs[classIndex][2]);
            break;
          }
        });
      }
    });

    // --- attendance sessions ----------------------------------------------
    // Nothing here is typed by hand: the timetable above produces every session
    // for the week that contains today, including yesterday's.
    const timetable = require('../services/timetable');
    const generated = timetable.generateWeek();
    console.log(`  Generated ${generated.created} sessions from the timetable (${generated.from} to ${generated.to}).`);

    // Yesterday's check-ins, so the app has history to show on a fresh clone.
    const insertAttendance = db.prepare(
      `INSERT INTO teacher_attendance
        (session_id, teacher_id, check_in_at, check_in_latitude, check_in_longitude, check_in_distance_m,
         check_out_at, check_out_latitude, check_out_longitude, check_out_distance_m, status, minutes_late)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const yesterdaySessions = db
      .prepare(
        `SELECT id, teacher_id FROM attendance_sessions WHERE session_date = ? ORDER BY teacher_id, opens_at`
      )
      .all(dayOnly(-1));
    const seenTeachers = new Set();
    for (const session of yesterdaySessions) {
      if (seenTeachers.has(session.teacher_id)) continue;
      seenTeachers.add(session.teacher_id);
      const late = session.teacher_id % 3 === 0;
      insertAttendance.run(
        session.id,
        session.teacher_id,
        iso(at(-1, late ? 6 : 5, late ? 5 : 25)),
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
    }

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

    // --- fees ---------------------------------------------------------------
    // The rule behind the bills: a grade fee and a bus fee, generated once.
    const feesService = require('../services/fees');
    const gradeTenFee = Number(
      db
        .prepare(
          `INSERT INTO fees (academic_year_id, title, amount_cents, currency, due_date, target_kind, target_grade, created_by)
           VALUES (?, 'مصروفات السنة - الصف العاشر', 500000, 'EGP', ?, 'grade', 10, ?)`
        )
        .run(yearId, dayOnly(20), adminUserId).lastInsertRowid
    );
    db.prepare(
      `INSERT INTO fees (academic_year_id, title, amount_cents, currency, due_date, target_kind, target_grade, created_by)
       VALUES (?, 'مصروفات السنة - الصف الحادي عشر', 600000, 'EGP', ?, 'grade', 11, ?)`
    ).run(yearId, dayOnly(20), adminUserId);

    // A sibling discount on one student, so the app has an adjustment to show.
    db.prepare(
      `INSERT INTO student_adjustments (student_id, fee_id, kind, value, reason, created_by)
       VALUES (?, ?, 'percent', 10, 'خصم أخ', ?)`
    ).run(studentIds[1], gradeTenFee, adminUserId);

    // The bus roster and its fee.
    const busRiders = [studentIds[0], studentIds[4]];
    for (const studentId of busRiders) {
      db.prepare(
        'INSERT INTO bus_subscriptions (student_id, amount_cents, starts_on, created_by) VALUES (?, 300000, ?, ?)'
      ).run(studentId, dayOnly(0), adminUserId);
    }
    const busFeeId = Number(
      db
        .prepare(
          `INSERT INTO fees (academic_year_id, title, amount_cents, currency, due_date, target_kind, created_by)
           VALUES (?, 'اشتراك الباص - الترم الأول', 300000, 'EGP', ?, 'bus', ?)`
        )
        .run(yearId, dayOnly(20), adminUserId).lastInsertRowid
    );
    feesService.generate({ userId: adminUserId, can: () => true }, gradeTenFee);
    feesService.generate({ userId: adminUserId, can: () => true }, busFeeId);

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
  console.log(
    '  Accounts      : 2 admins, 5 teachers, 8 students, 4 parents, 3 floor supervisors, 1 general supervisor,'
  );
  console.log('                  student affairs, bus supervisor');
  console.log('  Classes       : الصف العاشر - أ, الصف العاشر - ب, الصف الحادي عشر - أ');
  console.log(`  Building      : ${BUILDING.name} at ${BUILDING.latitude}, ${BUILDING.longitude} (${BUILDING.radius_meters} m)`);
  console.log(`  Every account signs in with the password from SEED_DEFAULT_PASSWORD (${PASSWORD}).`);
  console.log('  admin@gadallah.school, sara.mansour@gadallah.school, adam.hany@student.gadallah.school,');
  console.log('  hany.mostafa@example.com, samah.fouad@gadallah.school, mahmoud.ezzat@gadallah.school,');
  console.log('  mona.abdelhamid@gadallah.school, samy.abdelal@gadallah.school');
  db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
