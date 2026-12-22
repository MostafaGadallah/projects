'use strict';

const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const timetable = require('../services/timetable');

const router = express.Router();
router.use(authenticate);

router.get('/', requirePermission('classes.read'), (req, res) => {
  res.json({ data: timetable.listSlots(req.actor, req.query) });
});

router.post('/', requirePermission('academic.manage'), (req, res) => {
  res.status(201).json({ data: timetable.createSlot(req.actor, req.body) });
});

// Sessions are never typed by hand: this fills a range from the timetable and
// skips anything that already exists.
router.post('/generate', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: timetable.generateWeek(req.actor, req.body) });
});

module.exports = router;
