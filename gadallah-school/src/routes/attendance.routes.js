'use strict';

const express = require('express');
const validate = require('../utils/validate');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const attendance = require('../services/attendance');
const studentAttendance = require('../services/student-attendance');

const router = express.Router();
router.use(authenticate);

router.get('/sessions', requirePermission('attendance.read'), (req, res) => {
  res.json({ data: attendance.listSessions(req.actor, req.query) });
});

router.post('/sessions', requirePermission('attendance.manage'), (req, res) => {
  res.status(201).json({ data: attendance.createSession(req.actor, req.body) });
});

router.get('/sessions/:id', requirePermission('attendance.read'), (req, res) => {
  res.json({ data: attendance.getSession(req.actor, validate.id(req.params.id)) });
});

router.post('/sessions/:id/check-in', requirePermission('attendance.record'), (req, res) => {
  res.json({ data: attendance.checkIn(req.actor, validate.id(req.params.id), req.body) });
});

router.post('/sessions/:id/check-out', requirePermission('attendance.record'), (req, res) => {
  res.json({ data: attendance.checkOut(req.actor, validate.id(req.params.id), req.body) });
});

// The class roster for one session, with whatever has been recorded so far.
router.get('/sessions/:id/students', requirePermission('attendance.students.read'), (req, res) => {
  res.json({ data: studentAttendance.roster(req.actor, validate.id(req.params.id)) });
});

// The teacher records the whole class in one request; a supervisor or the
// office sends only the rows they are correcting.
router.put('/sessions/:id/students', requirePermission('attendance.record'), (req, res) => {
  res.json({ data: studentAttendance.markMany(req.actor, validate.id(req.params.id), req.body) });
});

router.put('/sessions/:id/students/:studentId', requirePermission('attendance.record'), (req, res) => {
  res.json({
    data: studentAttendance.markOne(
      req.actor,
      validate.id(req.params.id),
      validate.id(req.params.studentId, 'student_id'),
      req.body
    )
  });
});

// A student's own record, or a parent's child.
router.get('/students/:studentId/attendance', requirePermission('attendance.students.read'), (req, res) => {
  res.json({ data: studentAttendance.forStudent(req.actor, req.params.studentId, req.query) });
});

router.get('/me', requirePermission('attendance.read'), (req, res) => {
  res.json({ data: attendance.myAttendance(req.actor, req.query) });
});

router.get('/summary', requirePermission('attendance.read'), (req, res) => {
  res.json({ data: attendance.summary(req.actor, req.query) });
});

module.exports = router;
