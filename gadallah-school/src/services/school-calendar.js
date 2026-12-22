'use strict';

// One place decides whether a date counts as a school day. The generator, the
// absence reads and anything that reports on attendance all ask this module,
// so the weekend rule is never repeated in another file.
//
// The rule: Friday and Saturday are the weekend; the academic year has a start
// and an end; and the office can close any single day. A day counts unless one
// of those says otherwise.

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const audit = require('../utils/audit');

const WEEKEND = [5, 6]; // Friday, Saturday
const KINDS = ['closed', 'open'];

const findException = db.prepare('SELECT * FROM school_calendar_days WHERE day = ?');

function currentYear() {
  return db.prepare('SELECT * FROM academic_years WHERE is_current = 1').get() || null;
}

function dayInfo(day) {
  const date = new Date(`${day}T00:00:00`);
  if (Number.isNaN(date.getTime())) throw HttpError.badRequest('التاريخ لازم يكون زي 2026-12-05');
  const exception = findException.get(day);
  if (exception && exception.kind === 'open') return { day, counts: true, reason: 'open' };
  if (WEEKEND.includes(date.getDay())) return { day, counts: false, reason: 'weekend' };
  if (exception && exception.kind === 'closed') return { day, counts: false, reason: 'closed' };
  const year = currentYear();
  if (year && (day < year.starts_on || day > year.ends_on)) {
    return { day, counts: false, reason: 'outside_year' };
  }
  return { day, counts: true, reason: 'school' };
}

function isSchoolDay(day) {
  return dayInfo(day).counts;
}

function list(actor, query) {
  const year = currentYear();
  const from = query && query.from ? validate.dateOnly(query.from, 'from') : year && year.starts_on;
  const to = query && query.to ? validate.dateOnly(query.to, 'to') : year && year.ends_on;
  const days =
    from && to
      ? db
          .prepare('SELECT day, kind, note FROM school_calendar_days WHERE day BETWEEN ? AND ? ORDER BY day')
          .all(from, to)
      : db.prepare('SELECT day, kind, note FROM school_calendar_days ORDER BY day').all();
  return { year, weekend: WEEKEND, from: from || null, to: to || null, days };
}

function setDay(actor, day, payload) {
  const value = validate.dateOnly(day, 'day');
  const kind = validate.oneOf(payload.kind, KINDS, 'kind');
  const note = validate.text(payload.note, 'note', { max: 200, optional: true }) || null;
  db.prepare(
    `INSERT INTO school_calendar_days (day, kind, note, created_by) VALUES (?, ?, ?, ?)
     ON CONFLICT(day) DO UPDATE SET kind = excluded.kind, note = excluded.note, created_by = excluded.created_by`
  ).run(value, kind, note, actor.userId);
  audit.record(actor.userId, 'calendar.day_set', 'school_calendar_days', null, { day: value, kind });
  return { day: value, kind, note };
}

function clearDay(actor, day) {
  const value = validate.dateOnly(day, 'day');
  db.prepare('DELETE FROM school_calendar_days WHERE day = ?').run(value);
  audit.record(actor.userId, 'calendar.day_cleared', 'school_calendar_days', null, { day: value });
  return { day: value, kind: null, note: null };
}

module.exports = { WEEKEND, KINDS, dayInfo, isSchoolDay, list, setDay, clearDay, currentYear };
