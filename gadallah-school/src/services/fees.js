'use strict';

// A fee is the rule; the invoice is the bill. A fee says who it lands on
// (a grade, the bus roster, or a named list) and how much. Generating it
// creates one invoice per student in that set, once: the unique index on
// (fee_id, student_id) makes a second run a no-op.
//
// A per-student adjustment (a sibling discount, anything like it) changes what
// that one student is billed without touching the fee or the original price,
// which stays on the invoice as base_amount_cents.

const db = require('../db/connection');
const access = require('./access');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const audit = require('../utils/audit');

const TARGETS = ['grade', 'bus', 'list'];
const ADJUSTMENTS = ['amount', 'percent'];

const feeSelect = `
  SELECT f.id, f.academic_year_id, f.title, f.amount_cents, f.currency, f.due_date,
         f.target_kind, f.target_grade, f.is_active, f.created_at,
         (SELECT COUNT(*) FROM invoices i WHERE i.fee_id = f.id) AS invoice_count,
         (SELECT COUNT(*) FROM invoices i WHERE i.fee_id = f.id AND i.status IN ('unpaid', 'partial')) AS unpaid_count,
         (SELECT COUNT(*) FROM invoices i WHERE i.fee_id = f.id AND i.status = 'paid') AS paid_count
  FROM fees f
`;

function getFee(actor, id) {
  const fee = db.prepare(`${feeSelect} WHERE f.id = ?`).get(validate.id(id, 'id'));
  if (!fee) throw HttpError.notFound('مفيش رسم بالرقم ده');
  // The bus supervisor reads the bus fee; the school's other fees are not theirs
  // to read, even though invoices.read is what let them in the door.
  if (access.readsBusOnly(actor) && fee.target_kind !== 'bus') {
    throw HttpError.forbidden('الرسوم دي مش بتاعة الباص');
  }
  return fee;
}

function listFees(actor, query) {
  const clauses = [];
  const params = [];
  if (access.readsBusOnly(actor)) clauses.push("f.target_kind = 'bus'");
  if (query && query.year_id) {
    clauses.push('f.academic_year_id = ?');
    params.push(validate.id(query.year_id, 'year_id'));
  }
  if (query && query.target_kind) {
    clauses.push('f.target_kind = ?');
    params.push(validate.oneOf(query.target_kind, TARGETS, 'target_kind'));
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`${feeSelect} ${where} ORDER BY f.target_kind, f.title`).all(...params);
}

function createFee(actor, payload) {
  validate.requireFields(payload, ['title', 'amount_cents', 'due_date', 'target_kind']);
  const targetKind = validate.oneOf(payload.target_kind, TARGETS, 'target_kind');
  // The bus supervisor owns the bus fee only; everything else is the office's.
  if (targetKind === 'bus') {
    if (!actor.can('bus.manage') && !actor.can('fees.manage')) {
      throw HttpError.forbidden('إدارة رسوم الباص محتاجة صلاحية مسؤول الباص');
    }
  } else if (!actor.can('fees.manage')) {
    throw HttpError.forbidden('ضبط الرسوم الدراسية متاح لشؤون الطلبة والإدارة بس');
  }

  const year =
    payload.academic_year_id
      ? validate.id(payload.academic_year_id, 'academic_year_id')
      : (db.prepare('SELECT id FROM academic_years WHERE is_current = 1').get() || {}).id;
  if (!year) throw HttpError.badRequest('مفيش سنة دراسية حالية، اعمل واحدة الأول');

  const targetGrade =
    targetKind === 'grade' ? validate.integer(payload.target_grade, 'target_grade', { min: 1, max: 12 }) : null;
  const amountCents = validate.integer(payload.amount_cents, 'amount_cents', { min: 1, max: 100000000 });
  const dueDate = validate.dateOnly(payload.due_date, 'due_date');
  const title = validate.text(payload.title, 'title', { max: 160 });

  const info = db
    .prepare(
      `INSERT INTO fees (academic_year_id, title, amount_cents, currency, due_date, target_kind, target_grade, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(year, title, amountCents, 'EGP', dueDate, targetKind, targetGrade, actor.userId);
  const id = Number(info.lastInsertRowid);
  if (targetKind === 'list' && Array.isArray(payload.student_ids)) {
    const insert = db.prepare('INSERT OR IGNORE INTO fee_students (fee_id, student_id) VALUES (?, ?)');
    for (const studentId of payload.student_ids) insert.run(id, validate.id(studentId, 'student_id'));
  }
  audit.record(actor.userId, 'fee.create', 'fees', id, { target_kind: targetKind, amount_cents: amountCents });
  return getFee(actor, id);
}

// Who a fee lands on.
function targetStudents(fee) {
  if (fee.target_kind === 'grade') {
    return db
      .prepare('SELECT id AS student_id, grade_level FROM students WHERE grade_level = ?')
      .all(fee.target_grade);
  }
  if (fee.target_kind === 'bus') {
    return db
      .prepare(
        `SELECT bs.student_id, bs.amount_cents FROM bus_subscriptions bs
         WHERE bs.is_active = 1`
      )
      .all();
  }
  return db.prepare('SELECT student_id FROM fee_students WHERE fee_id = ?').all(fee.id);
}

function adjustmentsFor(studentId, feeId) {
  return db
    .prepare('SELECT * FROM student_adjustments WHERE student_id = ? AND fee_id = ? AND is_active = 1')
    .all(studentId, feeId);
}

// The price for one student: the fee (or that student's bus subscription),
// less every active adjustment.
function amountFor(studentId, fee, subscriptionCents) {
  const base = subscriptionCents || fee.amount_cents;
  let amount = base;
  for (const adjustment of adjustmentsFor(studentId, fee.id)) {
    if (adjustment.kind === 'amount') amount -= adjustment.value;
    else amount -= Math.round((base * adjustment.value) / 100);
  }
  return { base, amount: Math.max(0, amount) };
}

function generate(actor, feeId) {
  const fee = getFee(actor, feeId);
  if (fee.target_kind === 'bus' && !actor.can('bus.manage') && !actor.can('fees.manage')) {
    throw HttpError.forbidden('إدارة رسوم الباص محتاجة صلاحية مسؤول الباص');
  }
  if (!actor.can('fees.manage') && !actor.can('bus.manage')) {
    throw HttpError.forbidden('إنشاء الفواتير من الرسوم متاح لشؤون الطلبة والإدارة بس');
  }
  const students = targetStudents(fee);
  const insert = db.prepare(
    `INSERT OR IGNORE INTO invoices
       (student_id, academic_year_id, title, amount_cents, base_amount_cents, currency, due_date, status, created_by, fee_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?)`
  );
  let created = 0;
  let skipped = 0;
  const run = db.transaction(() => {
    for (const student of students) {
      const { base, amount } = amountFor(student.student_id, fee, student.amount_cents);
      if (amount <= 0) {
        skipped += 1;
        continue;
      }
      const info = insert.run(
        student.student_id,
        fee.academic_year_id,
        fee.title,
        amount,
        base,
        fee.currency,
        fee.due_date,
        actor.userId,
        fee.id
      );
      if (info.changes > 0) created += 1;
      else skipped += 1;
    }
  });
  run();
  audit.record(actor.userId, 'fee.generate', 'fees', fee.id, { created, skipped });
  return { fee_id: fee.id, created, skipped, students: students.length };
}

function addAdjustment(actor, feeId, payload) {
  const fee = getFee(actor, feeId);
  validate.requireFields(payload, ['student_id', 'kind', 'value']);
  const kind = validate.oneOf(payload.kind, ADJUSTMENTS, 'kind');
  const value = validate.integer(payload.value, 'value', { min: 1, max: 100000000 });
  if (kind === 'percent' && value > 100) throw HttpError.badRequest('النسبة لازم تكون من 1 لـ 100');
  const studentId = validate.id(payload.student_id, 'student_id');
  if (!db.prepare('SELECT 1 FROM students WHERE id = ?').get(studentId)) {
    throw HttpError.badRequest('الطالب ده مش موجود');
  }
  const info = db
    .prepare(
      `INSERT INTO student_adjustments (student_id, fee_id, kind, value, reason, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(studentId, fee.id, kind, value, validate.text(payload.reason, 'reason', { max: 160, optional: true }) || null, actor.userId);
  // If this student already has the invoice, the new price lands on it now
  // instead of waiting for the next generation. The original price stays.
  const existing = db
    .prepare('SELECT id FROM invoices WHERE fee_id = ? AND student_id = ?')
    .get(fee.id, studentId);
  if (existing) {
    const subscription =
      fee.target_kind === 'bus'
        ? db.prepare('SELECT amount_cents FROM bus_subscriptions WHERE student_id = ?').get(studentId)
        : null;
    const { base, amount } = amountFor(studentId, fee, subscription && subscription.amount_cents);
    if (amount > 0) {
      db.prepare(
        `UPDATE invoices SET amount_cents = ?, base_amount_cents = COALESCE(base_amount_cents, ?),
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
      ).run(amount, base, existing.id);
    }
  }
  audit.record(actor.userId, 'fee.adjustment', 'student_adjustments', Number(info.lastInsertRowid), {
    fee_id: fee.id,
    student_id: studentId
  });
  return { id: Number(info.lastInsertRowid), student_id: studentId, fee_id: fee.id, kind, value };
}

function listAdjustments(actor, feeId) {
  const fee = getFee(actor, feeId);
  return db
    .prepare(
      `SELECT a.id, a.student_id, u.full_name AS student, a.kind, a.value, a.reason, a.created_at
       FROM student_adjustments a
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       WHERE a.fee_id = ? AND a.is_active = 1
       ORDER BY u.full_name`
    )
    .all(fee.id);
}

// --- the bus roster --------------------------------------------------------

function listBus(actor) {
  return db
    .prepare(
      `SELECT bs.id, bs.student_id, u.full_name AS student, s.student_code, c.name AS class_name,
              bs.amount_cents, bs.starts_on, bs.is_active
       FROM bus_subscriptions bs
       JOIN students s ON s.id = bs.student_id
       JOIN users u ON u.id = s.user_id
       LEFT JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
       LEFT JOIN classes c ON c.id = e.class_id
       ORDER BY u.full_name`
    )
    .all();
}

function upsertBus(actor, payload) {
  validate.requireFields(payload, ['student_id', 'amount_cents', 'starts_on']);
  const studentId = validate.id(payload.student_id, 'student_id');
  if (!db.prepare('SELECT 1 FROM students WHERE id = ?').get(studentId)) {
    throw HttpError.badRequest('الطالب ده مش موجود');
  }
  const amountCents = validate.integer(payload.amount_cents, 'amount_cents', { min: 1, max: 100000000 });
  const startsOn = validate.dateOnly(payload.starts_on, 'starts_on');
  db.prepare(
    `INSERT INTO bus_subscriptions (student_id, amount_cents, starts_on, created_by) VALUES (?, ?, ?, ?)
     ON CONFLICT(student_id) DO UPDATE SET amount_cents = excluded.amount_cents, starts_on = excluded.starts_on, is_active = 1`
  ).run(studentId, amountCents, startsOn, actor.userId);
  audit.record(actor.userId, 'bus.upsert', 'bus_subscriptions', null, { student_id: studentId, amount_cents: amountCents });
  return db.prepare('SELECT * FROM bus_subscriptions WHERE student_id = ?').get(studentId);
}

function removeBus(actor, studentId) {
  const id = validate.id(studentId, 'student_id');
  const info = db.prepare('UPDATE bus_subscriptions SET is_active = 0 WHERE student_id = ?').run(id);
  if (info.changes === 0) throw HttpError.notFound('الطالب ده مش مشترك في الباص');
  audit.record(actor.userId, 'bus.remove', 'bus_subscriptions', null, { student_id: id });
  return { student_id: id, is_active: 0 };
}

module.exports = {
  TARGETS,
  listFees,
  getFee,
  createFee,
  generate,
  addAdjustment,
  listAdjustments,
  targetStudents,
  amountFor,
  listBus,
  upsertBus,
  removeBus
};
