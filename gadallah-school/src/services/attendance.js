'use strict';

const db = require('../db/connection');
const config = require('../config');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const { haversineMeters } = require('../utils/geo');
const audit = require('../utils/audit');

const sessionSelect = `
  SELECT s.id, s.teacher_id, u.full_name AS teacher, t.employee_code, s.session_date,
         s.opens_at, s.closes_at, s.label, s.latitude, s.longitude, s.radius_meters,
         ta.id AS attendance_id, ta.check_in_at, ta.check_out_at, ta.status,
         ta.minutes_late, ta.check_in_distance_m, ta.check_out_distance_m
  FROM attendance_sessions s
  JOIN teachers t ON t.id = s.teacher_id
  JOIN users u ON u.id = t.user_id
  LEFT JOIN teacher_attendance ta ON ta.session_id = s.id
`;

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function listSessions(actor, query) {
  const clauses = [];
  const params = [];

  if (actor.scope === 'all') {
    if (query.teacher_id) {
      clauses.push('s.teacher_id = ?');
      params.push(validate.id(query.teacher_id, 'teacher_id'));
    }
  } else if (actor.teacherId) {
    clauses.push('s.teacher_id = ?');
    params.push(actor.teacherId);
  } else {
    throw HttpError.forbidden('Attendance is visible to teachers and to roles that cover the whole school');
  }

  if (query.date) {
    clauses.push('s.session_date = ?');
    params.push(validate.dateOnly(query.date, 'date'));
  }
  if (query.from) {
    clauses.push('s.session_date >= ?');
    params.push(validate.dateOnly(query.from, 'from'));
  }
  if (query.to) {
    clauses.push('s.session_date <= ?');
    params.push(validate.dateOnly(query.to, 'to'));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`${sessionSelect} ${where} ORDER BY s.session_date DESC, s.opens_at DESC`).all(...params);
}

function getSessionRow(id) {
  const row = db.prepare(`${sessionSelect} WHERE s.id = ?`).get(id);
  if (!row) throw HttpError.notFound('No attendance session with that id');
  return row;
}

function getSession(actor, id) {
  const row = getSessionRow(id);
  const isOwner = Boolean(actor.teacherId) && actor.teacherId === row.teacher_id;
  if (actor.scope !== 'all' && !isOwner) {
    throw HttpError.forbidden('You can only see your own attendance sessions');
  }
  return row;
}

function createSession(actor, payload) {
  validate.requireFields(payload, ['teacher_id', 'session_date', 'opens_at', 'closes_at', 'latitude', 'longitude']);
  const teacherId = validate.id(payload.teacher_id, 'teacher_id');
  if (!db.prepare('SELECT 1 FROM teachers WHERE id = ?').get(teacherId)) {
    throw HttpError.badRequest('teacher_id does not match a teacher');
  }
  const sessionDate = validate.dateOnly(payload.session_date, 'session_date');
  const opensAt = validate.dateTime(payload.opens_at, 'opens_at');
  const closesAt = validate.dateTime(payload.closes_at, 'closes_at');
  if (new Date(closesAt) <= new Date(opensAt)) {
    throw HttpError.badRequest('closes_at must be after opens_at');
  }
  const latitude = validate.decimal(payload.latitude, 'latitude', { min: -90, max: 90 });
  const longitude = validate.decimal(payload.longitude, 'longitude', { min: -180, max: 180 });
  const radius = validate.integer(payload.radius_meters, 'radius_meters', { min: 50, max: 5000, optional: true }) || 150;
  const label = validate.text(payload.label, 'label', { max: 80, optional: true });

  const overlap = db
    .prepare(
      `SELECT id, opens_at, closes_at FROM attendance_sessions
       WHERE teacher_id = ? AND session_date = ? AND opens_at < ? AND closes_at > ?`
    )
    .get(teacherId, sessionDate, closesAt, opensAt);
  if (overlap) {
    throw HttpError.conflict('This teacher already has a session overlapping that window', {
      session_id: overlap.id,
      opens_at: overlap.opens_at,
      closes_at: overlap.closes_at
    });
  }

  const info = db
    .prepare(
      `INSERT INTO attendance_sessions
        (teacher_id, session_date, opens_at, closes_at, label, latitude, longitude, radius_meters, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(teacherId, sessionDate, opensAt, closesAt, label || null, latitude, longitude, radius, actor.userId);
  const id = Number(info.lastInsertRowid);
  audit.record(actor.userId, 'attendance_session.create', 'attendance_sessions', id, { teacher_id: teacherId });
  return getSessionRow(id);
}

// The one place where a check-in is allowed: inside the session's window and
// inside its radius. Both are enforced here, not in the app.
function assertWithinWindow(session, now, phase) {
  const opensAt = new Date(session.opens_at);
  const closesAt = new Date(session.closes_at);
  if (now < opensAt) {
    throw HttpError.badRequest(`${phase} has not opened yet`, { opens_at: session.opens_at });
  }
  if (now > closesAt) {
    throw HttpError.badRequest(`${phase} window has closed`, { closes_at: session.closes_at });
  }
}

function assertWithinRadius(session, latitude, longitude) {
  const distance = haversineMeters(latitude, longitude, session.latitude, session.longitude);
  if (distance > session.radius_meters) {
    throw HttpError.unprocessable('You are outside the area where attendance can be recorded', {
      distance_meters: Math.round(distance),
      radius_meters: session.radius_meters,
      centre: { latitude: session.latitude, longitude: session.longitude }
    });
  }
  return Math.round(distance);
}

function assertOwnSession(actor, session) {
  if (!actor.teacherId || actor.teacherId !== session.teacher_id) {
    throw HttpError.forbidden('Only the teacher assigned to this session can record attendance');
  }
}

function checkIn(actor, sessionId, payload) {
  validate.requireFields(payload, ['latitude', 'longitude']);
  const session = getSessionRow(sessionId);
  assertOwnSession(actor, session);

  const latitude = validate.decimal(payload.latitude, 'latitude', { min: -90, max: 90 });
  const longitude = validate.decimal(payload.longitude, 'longitude', { min: -180, max: 180 });
  const now = payload.at ? new Date(validate.dateTime(payload.at, 'at')) : new Date();

  assertWithinWindow(session, now, 'Check-in');
  const distance = assertWithinRadius(session, latitude, longitude);

  const existing = db.prepare('SELECT * FROM teacher_attendance WHERE session_id = ?').get(sessionId);
  if (existing && existing.check_in_at) {
    throw HttpError.conflict('You already checked in for this session', { check_in_at: existing.check_in_at });
  }

  const minutesSinceOpen = Math.max(0, Math.round((now - new Date(session.opens_at)) / 60000));
  const late = minutesSinceOpen > config.attendanceGraceMinutes;
  const status = late ? 'late' : 'present';

  if (existing) {
    db.prepare(
      `UPDATE teacher_attendance
       SET check_in_at = ?, check_in_latitude = ?, check_in_longitude = ?, check_in_distance_m = ?,
           status = ?, minutes_late = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE session_id = ?`
    ).run(now.toISOString(), latitude, longitude, distance, status, late ? minutesSinceOpen : 0, sessionId);
  } else {
    db.prepare(
      `INSERT INTO teacher_attendance
        (session_id, teacher_id, check_in_at, check_in_latitude, check_in_longitude, check_in_distance_m, status, minutes_late)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sessionId,
      session.teacher_id,
      now.toISOString(),
      latitude,
      longitude,
      distance,
      status,
      late ? minutesSinceOpen : 0
    );
  }

  audit.record(actor.userId, 'attendance.check_in', 'attendance_sessions', sessionId, { distance_m: distance });
  return getSessionRow(sessionId);
}

function checkOut(actor, sessionId, payload) {
  validate.requireFields(payload, ['latitude', 'longitude']);
  const session = getSessionRow(sessionId);
  assertOwnSession(actor, session);

  const latitude = validate.decimal(payload.latitude, 'latitude', { min: -90, max: 90 });
  const longitude = validate.decimal(payload.longitude, 'longitude', { min: -180, max: 180 });
  const now = payload.at ? new Date(validate.dateTime(payload.at, 'at')) : new Date();

  const record = db.prepare('SELECT * FROM teacher_attendance WHERE session_id = ?').get(sessionId);
  if (!record || !record.check_in_at) {
    throw HttpError.badRequest('Check in before you check out');
  }
  if (record.check_out_at) {
    throw HttpError.conflict('You already checked out for this session', { check_out_at: record.check_out_at });
  }

  assertWithinWindow(session, now, 'Check-out');
  const distance = assertWithinRadius(session, latitude, longitude);

  db.prepare(
    `UPDATE teacher_attendance
     SET check_out_at = ?, check_out_latitude = ?, check_out_longitude = ?, check_out_distance_m = ?,
         status = 'checked_out', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE session_id = ?`
  ).run(now.toISOString(), latitude, longitude, distance, sessionId);

  audit.record(actor.userId, 'attendance.check_out', 'attendance_sessions', sessionId, { distance_m: distance });
  return getSessionRow(sessionId);
}

function myAttendance(actor, query) {
  const params = [actor.teacherId];
  let extra = '';
  if (query.from) {
    extra += ' AND s.session_date >= ?';
    params.push(validate.dateOnly(query.from, 'from'));
  }
  if (query.to) {
    extra += ' AND s.session_date <= ?';
    params.push(validate.dateOnly(query.to, 'to'));
  }
  return db
    .prepare(`${sessionSelect} WHERE s.teacher_id = ?${extra} ORDER BY s.session_date DESC, s.opens_at DESC`)
    .all(...params);
}

function summary(actor, query) {
  if (actor.scope !== 'all') {
    throw HttpError.forbidden('School-wide attendance summaries need a role that covers the whole school');
  }
  const from = query.from ? validate.dateOnly(query.from, 'from') : `${todayString().slice(0, 7)}-01`;
  const to = query.to ? validate.dateOnly(query.to, 'to') : todayString();

  return db
    .prepare(
      `SELECT t.id AS teacher_id, u.full_name AS teacher, t.employee_code,
              COUNT(s.id) AS sessions,
              SUM(CASE WHEN ta.check_in_at IS NOT NULL AND ta.minutes_late = 0 THEN 1 ELSE 0 END) AS on_time,
              SUM(CASE WHEN ta.minutes_late > 0 THEN 1 ELSE 0 END) AS late,
              SUM(CASE WHEN ta.check_in_at IS NULL THEN 1 ELSE 0 END) AS missing,
              SUM(CASE WHEN ta.check_out_at IS NOT NULL THEN 1 ELSE 0 END) AS checked_out
       FROM attendance_sessions s
       JOIN teachers t ON t.id = s.teacher_id
       JOIN users u ON u.id = t.user_id
       LEFT JOIN teacher_attendance ta ON ta.session_id = s.id
       WHERE s.session_date BETWEEN ? AND ?
       GROUP BY t.id
       ORDER BY u.full_name`
    )
    .all(from, to)
    .map((row) => ({ ...row, from, to }));
}

module.exports = { listSessions, getSession, createSession, checkIn, checkOut, myAttendance, summary };
