'use strict';

const db = require('../db/connection');
const access = require('./access');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const audit = require('../utils/audit');

const STATUSES = ['unpaid', 'partial', 'paid', 'void'];
const METHODS = ['cash', 'bank_transfer', 'card', 'other'];

const invoiceSelect = `
  SELECT i.id, i.student_id, u.full_name AS student, s.student_code, i.academic_year_id,
         i.title, i.amount_cents, i.base_amount_cents, i.fee_id, i.currency, i.due_date,
         i.status, i.created_at, i.updated_at,
         COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id), 0) AS paid_cents
  FROM invoices i
  JOIN students s ON s.id = i.student_id
  JOIN users u ON u.id = s.user_id
`;

function decorate(row) {
  return {
    ...row,
    balance_cents: row.amount_cents - row.paid_cents,
    amount: row.amount_cents / 100,
    paid: row.paid_cents / 100,
    balance: (row.amount_cents - row.paid_cents) / 100
  };
}

function isBusInvoice(row) {
  if (!row || !row.fee_id) return false;
  const fee = db.prepare('SELECT target_kind FROM fees WHERE id = ?').get(row.fee_id);
  return Boolean(fee && fee.target_kind === 'bus');
}

function scopeClause(actor) {
  if (actor.scope === 'all') return { sql: '1 = 1', params: [] };
  if (actor.scope === 'children') {
    return {
      sql: `i.student_id IN (SELECT student_id FROM parent_students WHERE parent_id = ?)`,
      params: [actor.parentId]
    };
  }
  throw HttpError.forbidden('المصروفات متاحة للإدارة ولولي أمر الطالب');
}

function listInvoices(actor, query) {
  const { limit, offset } = validate.paging(query);
  const scope = scopeClause(actor);
  const clauses = [scope.sql];
  const params = [...scope.params];

  if (query.student_id) {
    clauses.push('i.student_id = ?');
    params.push(validate.id(query.student_id, 'student_id'));
  }
  if (query.status) {
    clauses.push('i.status = ?');
    params.push(validate.oneOf(query.status, STATUSES, 'status'));
  }
  if (access.readsBusOnly(actor)) {
    // Bus supervisor: the invoices the bus fee created, nothing else the school
    // billed. Manually created invoices carry no fee_id and stay out of it.
    clauses.push("i.fee_id IN (SELECT id FROM fees WHERE target_kind = 'bus')");
  }
  if (query.overdue === 'true') {
    clauses.push("i.status IN ('unpaid', 'partial') AND i.due_date < ?");
    params.push(new Date().toISOString().slice(0, 10));
  }

  const where = `WHERE ${clauses.join(' AND ')}`;
  const rows = db
    .prepare(`${invoiceSelect} ${where} ORDER BY i.due_date DESC, i.id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  const total = db.prepare(`SELECT COUNT(*) AS n FROM invoices i ${where}`).get(...params).n;
  return { invoices: rows.map(decorate), total, limit, offset };
}

function getInvoice(actor, id) {
  const row = db.prepare(`${invoiceSelect} WHERE i.id = ?`).get(id);
  if (!row) throw HttpError.notFound('مفيش فاتورة بالرقم ده');

  if (actor.scope === 'children') {
    const owns = db
      .prepare('SELECT 1 FROM parent_students WHERE parent_id = ? AND student_id = ?')
      .get(actor.parentId, row.student_id);
    if (!owns) throw HttpError.forbidden('الفاتورة دي بتاعة أسرة تانية');
  } else if (actor.scope !== 'all') {
    throw HttpError.forbidden('المصروفات متاحة للإدارة ولولي أمر الطالب');
  }

  if (access.readsBusOnly(actor) && !isBusInvoice(row)) {
    throw HttpError.forbidden('الفاتورة دي مش من رسوم الباص');
  }

  const payments = db
    .prepare(
      `SELECT p.id, p.amount_cents, p.method, p.paid_at, p.reference, u.full_name AS recorded_by
       FROM payments p LEFT JOIN users u ON u.id = p.recorded_by
       WHERE p.invoice_id = ? ORDER BY p.paid_at`
    )
    .all(id)
    .map((payment) => ({ ...payment, amount: payment.amount_cents / 100 }));

  return { ...decorate(row), payments };
}

function createInvoice(actor, payload) {
  validate.requireFields(payload, ['student_id', 'title', 'amount_cents', 'due_date']);
  const studentId = validate.id(payload.student_id, 'student_id');
  const student = db.prepare('SELECT id FROM students WHERE id = ?').get(studentId);
  if (!student) throw HttpError.badRequest('الطالب ده مش موجود');

  const title = validate.text(payload.title, 'title', { max: 160 });
  const amountCents = validate.integer(payload.amount_cents, 'amount_cents', { min: 1, max: 100000000 });
  const dueDate = validate.dateOnly(payload.due_date, 'due_date');
  const currency = payload.currency ? validate.text(payload.currency, 'currency', { max: 3 }).toUpperCase() : 'EGP';

  let academicYearId = payload.academic_year_id ? validate.id(payload.academic_year_id, 'academic_year_id') : null;
  if (!academicYearId) {
    const year = db.prepare('SELECT id FROM academic_years WHERE is_current = 1').get();
    if (!year) throw HttpError.badRequest('مفيش سنة دراسية حالية، اعمل واحدة الأول');
    academicYearId = year.id;
  }

  const info = db
    .prepare(
      `INSERT INTO invoices (student_id, academic_year_id, title, amount_cents, currency, due_date, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'unpaid', ?)`
    )
    .run(studentId, academicYearId, title, amountCents, currency, dueDate, actor.userId);
  const id = Number(info.lastInsertRowid);
  audit.record(actor.userId, 'invoice.create', 'invoices', id, { student_id: studentId, amount_cents: amountCents });
  return getInvoice(actor, id);
}

function recordPayment(actor, invoiceId, payload) {
  validate.requireFields(payload, ['amount_cents', 'method']);
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
  if (!invoice) throw HttpError.notFound('مفيش فاتورة بالرقم ده');
  if (invoice.status === 'void') throw HttpError.conflict('الفاتورة دي ملغية');
  if (invoice.status === 'paid') throw HttpError.conflict('الفاتورة دي متدفوعة بالكامل');

  const amountCents = validate.integer(payload.amount_cents, 'amount_cents', { min: 1, max: 100000000 });
  const method = validate.oneOf(payload.method, METHODS, 'method');
  const paidAt = payload.paid_at ? validate.dateTime(payload.paid_at, 'paid_at') : new Date().toISOString();
  const reference = validate.text(payload.reference, 'reference', { max: 120, optional: true });

  const paidSoFar = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS n FROM payments WHERE invoice_id = ?').get(invoiceId).n;
  const remaining = invoice.amount_cents - paidSoFar;
  if (amountCents > remaining) {
    throw HttpError.badRequest('المبلغ أكبر من الباقي على الفاتورة', {
      remaining_cents: remaining
    });
  }

  const run = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO payments (invoice_id, amount_cents, method, paid_at, reference, recorded_by)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(invoiceId, amountCents, method, paidAt, reference || null, actor.userId);
    const total = paidSoFar + amountCents;
    const status = total >= invoice.amount_cents ? 'paid' : 'partial';
    db.prepare(
      "UPDATE invoices SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
    ).run(status, invoiceId);
    return Number(info.lastInsertRowid);
  });

  const paymentId = run();
  audit.record(actor.userId, 'payment.record', 'invoices', invoiceId, { payment_id: paymentId, amount_cents: amountCents });
  return getInvoice(actor, invoiceId);
}

function voidInvoice(actor, invoiceId, payload) {
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
  if (!invoice) throw HttpError.notFound('مفيش فاتورة بالرقم ده');
  if (invoice.status === 'paid') throw HttpError.conflict('مينفعش تلغي فاتورة مدفوعة');
  // A partly paid invoice is the case that bites: voiding it drops the debt
  // while the money stays recorded, so the office loses the balance it is owed
  // and the cash it took no longer matches a bill. There is no refund path, so
  // the payment has to be dealt with outside the system first.
  const paidSoFar = db
    .prepare('SELECT COALESCE(SUM(amount_cents), 0) AS n FROM payments WHERE invoice_id = ?')
    .get(invoiceId).n;
  if (paidSoFar > 0) {
    throw HttpError.conflict('الفاتورة دي عليها مدفوعات، لازم تتسوى الأول', {
      paid_cents: paidSoFar,
      remaining_cents: invoice.amount_cents - paidSoFar
    });
  }
  const reason = payload && payload.reason ? validate.text(payload.reason, 'reason', { max: 200 }) : null;
  db.prepare("UPDATE invoices SET status = 'void', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(
    invoiceId
  );
  audit.record(actor.userId, 'invoice.void', 'invoices', invoiceId, { reason });
  return getInvoice(actor, invoiceId);
}

function summary(actor, query) {
  const from = query.from ? validate.dateOnly(query.from, 'from') : null;
  const to = query.to ? validate.dateOnly(query.to, 'to') : null;
  const clauses = [];
  const params = [];
  if (from) {
    clauses.push('i.due_date >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('i.due_date <= ?');
    params.push(to);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const totals = db
    .prepare(
      `SELECT
         COUNT(*) AS invoices,
         COALESCE(SUM(i.amount_cents), 0) AS billed_cents,
         COALESCE(SUM((SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.invoice_id = i.id)), 0) AS collected_cents,
         COALESCE(SUM(CASE WHEN i.status IN ('unpaid','partial') THEN i.amount_cents -
            (SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.invoice_id = i.id) ELSE 0 END), 0) AS outstanding_cents
       FROM invoices i ${where}`
    )
    .get(...params);

  const byStatus = db
    .prepare(`SELECT i.status, COUNT(*) AS count FROM invoices i ${where} GROUP BY i.status`)
    .all(...params);

  return {
    invoices: totals.invoices,
    billed: totals.billed_cents / 100,
    collected: totals.collected_cents / 100,
    outstanding: totals.outstanding_cents / 100,
    by_status: byStatus
  };
}

module.exports = { STATUSES, METHODS, listInvoices, getInvoice, createInvoice, recordPayment, voidInvoice, summary };
