'use strict';

const express = require('express');
const validate = require('../utils/validate');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const attendance = require('../services/attendance');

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

router.get('/me', requirePermission('attendance.read'), (req, res) => {
  res.json({ data: attendance.myAttendance(req.actor, req.query) });
});

router.get('/summary', requirePermission('attendance.read'), (req, res) => {
  res.json({ data: attendance.summary(req.actor, req.query) });
});

module.exports = router;
