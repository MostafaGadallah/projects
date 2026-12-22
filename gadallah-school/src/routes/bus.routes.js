'use strict';

const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const fees = require('../services/fees');

const router = express.Router();
router.use(authenticate);

router.get('/', requirePermission('bus.manage'), (req, res) => {
  res.json({ data: fees.listBus(req.actor) });
});

router.post('/', requirePermission('bus.manage'), (req, res) => {
  res.status(201).json({ data: fees.upsertBus(req.actor, req.body) });
});

router.delete('/:studentId', requirePermission('bus.manage'), (req, res) => {
  res.json({ data: fees.removeBus(req.actor, req.params.studentId) });
});

module.exports = router;
