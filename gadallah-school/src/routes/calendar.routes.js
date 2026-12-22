'use strict';

const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const calendar = require('../services/school-calendar');

const router = express.Router();
router.use(authenticate);

router.get('/', requirePermission('classes.read'), (req, res) => {
  res.json({ data: calendar.list(req.actor, req.query) });
});

// A single day the office closes (or re-opens).
router.put('/days/:day', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: calendar.setDay(req.actor, req.params.day, req.body) });
});

router.delete('/days/:day', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: calendar.clearDay(req.actor, req.params.day) });
});

module.exports = router;
