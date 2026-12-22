'use strict';

// The timetable is the source of truth for sessions. One row per weekly slot,
// entered once when the year starts; every session the app shows comes from
// here. Re-running the generator can never duplicate a session, because a slot
// may only have one session per day.

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const audit = require('../utils/audit');
const calendar = require('./school-calendar');

const slotSelect = `
  SELECT ts.id, ts.class_id, c.name AS class_name, ts.subject_id, sub.name AS subject,
         ts.teacher_id, u.full_name AS teacher, ts.weekday, ts.starts_at, ts.ends_at,
         ts.room, ts.is_active
  FROM timetable_slots ts
  JOIN classes c ON c.id = ts.class_id
  JOIN subjects sub ON sub.id = ts.subject_id
  JOIN teachers t ON t.id = ts.teacher_id
  JOIN users u ON u.id = t.user_id
`;

const insertSession = db.prepare(`
  INSERT OR IGNORE INTO attendance_sessions
    (teacher_id, class_id, slot_id, session_date, opens_at, closes_at, label, created_by)
  VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
`);

function pad(value) {
  return value < 10 ? `0${value}` : String(value);
}

function dateOnly(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// A slot's hours are wall-clock hours at the school, so they are built in the
// server's own timezone and stored as an instant.
function atLocal(dateString, hhmm) {
  return new Date(`${dateString}T${hhmm}:00`);
}

function listSlots(actor, query) {
  const clauses = [];
  const params = [];
  if (query && query.class_id) {
    clauses.push('ts.class_id = ?');
    params.push(validate.id(query.class_id, 'class_id'));
  }
  if (query && query.teacher_id) {
    clauses.push('ts.teacher_id = ?');
    params.push(validate.id(query.teacher_id, 'teacher_id'));
  }
  if (actor.scope === 'assigned') {
    clauses.push('ts.class_id IN (SELECT class_id FROM supervisor_assignments WHERE user_id = ?)');
    params.push(actor.userId);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`${slotSelect} ${where} ORDER BY ts.weekday, ts.starts_at, c.name`)
    .all(...params);
}

function createSlot(actor, payload) {
  validate.requireFields(payload, ['class_id', 'subject_id', 'teacher_id', 'weekday', 'starts_at', 'ends_at']);
  const classId = validate.id(payload.class_id, 'class_id');
  const subjectId = validate.id(payload.subject_id, 'subject_id');
  const teacherId = validate.id(payload.teacher_id, 'teacher_id');
  const weekday = validate.integer(payload.weekday, 'weekday', { min: 0, max: 6 });
  const startsAt = validate.text(payload.starts_at, 'starts_at', { max: 5 });
  const endsAt = validate.text(payload.ends_at, 'ends_at', { max: 5 });
  if (endsAt <= startsAt) throw HttpError.badRequest('وقت النهاية لازم يكون بعد وقت البداية');

  const clash = db
    .prepare(
      `SELECT id FROM timetable_slots
       WHERE teacher_id = ? AND weekday = ? AND starts_at < ? AND ends_at > ?`
    )
    .get(teacherId, weekday, endsAt, startsAt);
  if (clash) throw HttpError.conflict('المدرس ده عنده حصة تانية في نفس الوقت في الجدول');

  const info = db
    .prepare(
      `INSERT INTO timetable_slots (class_id, subject_id, teacher_id, weekday, starts_at, ends_at, room)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(classId, subjectId, teacherId, weekday, startsAt, endsAt, validate.text(payload.room, 'room', { max: 20, optional: true }) || null);
  audit.record(actor.userId, 'timetable.create', 'timetable_slots', Number(info.lastInsertRowid), {
    class_id: classId,
    teacher_id: teacherId,
    weekday
  });
  return db.prepare(`${slotSelect} WHERE ts.id = ?`).get(Number(info.lastInsertRowid));
}

// Generates every session a date range needs. Idempotent: a slot that already
// has a session on that day is skipped by the unique index.
function generate(fromDate, toDate) {
  const slots = db
    .prepare(
      `SELECT ts.*, sub.name AS subject FROM timetable_slots ts
       JOIN subjects sub ON sub.id = ts.subject_id
       WHERE ts.is_active = 1`
    )
    .all();
  const from = new Date(`${fromDate}T00:00:00`);
  const to = new Date(`${toDate}T00:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    throw HttpError.badRequest('التاريخ لازم يكون زي 2026-12-05');
  }
  let created = 0;
  const write = db.transaction(() => {
    for (let day = new Date(from); day <= to; day.setDate(day.getDate() + 1)) {
      const dayString = dateOnly(day);
      // Weekends, closed days and days outside the year produce no sessions.
      if (!calendar.isSchoolDay(dayString)) continue;
      const weekday = day.getDay();
      for (const slot of slots) {
        if (slot.weekday !== weekday) continue;
        const opensAt = atLocal(dayString, slot.starts_at);
        const closesAt = atLocal(dayString, slot.ends_at);
        const info = insertSession.run(
          slot.teacher_id,
          slot.class_id,
          slot.id,
          dayString,
          opensAt.toISOString(),
          closesAt.toISOString(),
          slot.subject
        );
        if (info.changes > 0) created += 1;
      }
    }
  });
  write();
  return { created, from: fromDate, to: toDate };
}

// The week that contains the given day, Sunday to Saturday, which is the school
// week here.
function weekBounds(day = new Date()) {
  const start = new Date(day);
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { from: dateOnly(start), to: dateOnly(end) };
}

function generateWeek(actor, payload) {
  const bounds = payload && payload.from ? { from: payload.from, to: payload.to || payload.from } : weekBounds();
  const result = generate(bounds.from, bounds.to);
  if (actor) audit.record(actor.userId, 'timetable.generate', 'attendance_sessions', null, result);
  return result;
}

module.exports = { listSlots, createSlot, generate, generateWeek, weekBounds };
