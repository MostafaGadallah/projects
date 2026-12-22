'use strict';

const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const fees = require('../services/fees');

const router = express.Router();
router.use(authenticate);

router.get('/', requirePermission('invoices.read'), (req, res) => {
  res.json({ data: fees.listFees(req.actor, req.query) });
});

router.get('/:id', requirePermission('invoices.read'), (req, res) => {
  res.json({ data: fees.getFee(req.actor, req.params.id) });
});

router.post('/', requirePermission('invoices.read'), (req, res) => {
  res.status(201).json({ data: fees.createFee(req.actor, req.body) });
});

// Creating the invoices from a fee. Running it twice bills nobody twice.
router.post('/:id/generate', requirePermission('invoices.read'), (req, res) => {
  res.json({ data: fees.generate(req.actor, req.params.id) });
});

router.get('/:id/adjustments', requirePermission('invoices.read'), (req, res) => {
  res.json({ data: fees.listAdjustments(req.actor, req.params.id) });
});

router.post('/:id/adjustments', requirePermission('invoices.manage'), (req, res) => {
  res.status(201).json({ data: fees.addAdjustment(req.actor, req.params.id, req.body) });
});

module.exports = router;
