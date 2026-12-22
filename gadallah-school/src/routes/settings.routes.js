'use strict';

const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const settings = require('../services/settings');

const router = express.Router();
router.use(authenticate);

// Every signed-in account may read where the building is: a teacher needs the
// radius to understand why a check-in was refused.
router.get('/building', (req, res) => {
  res.json({ data: settings.building() });
});

router.put('/building', requirePermission('settings.manage'), (req, res) => {
  res.json({ data: settings.saveBuilding(req.actor, req.body) });
});

module.exports = router;
