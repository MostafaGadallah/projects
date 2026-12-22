'use strict';

const express = require('express');

const academics = require('./academics.routes');
const people = require('./people.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    data: {
      status: 'ok',
      time: new Date().toISOString(),
      uptime_seconds: Math.round(process.uptime())
    }
  });
});

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./users.routes'));
router.use('/roles', require('./roles.routes'));
router.use('/academic-years', academics.years);
router.use('/subjects', academics.subjects);
router.use('/classes', academics.classes);
router.use('/enrollments', academics.enrollments);
router.use('/students', people.students);
router.use('/teachers', people.teachers);
router.use('/parents', people.parents);
router.use('/me', people.me);
router.use('/timetable', require('./timetable.routes'));
router.use('/calendar', require('./calendar.routes'));
router.use('/fees', require('./fees.routes'));
router.use('/bus', require('./bus.routes'));
router.use('/attendance', require('./attendance.routes'));
router.use('/content', require('./content.routes'));
router.use('/finance', require('./finance.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/settings', require('./settings.routes'));

module.exports = router;
