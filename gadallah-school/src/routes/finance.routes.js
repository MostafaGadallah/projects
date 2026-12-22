'use strict';

const express = require('express');
const validate = require('../utils/validate');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const finance = require('../services/finance');

const router = express.Router();
router.use(authenticate);

router.get('/invoices', requirePermission('invoices.read'), (req, res) => {
  res.json({ data: finance.listInvoices(req.actor, req.query) });
});

router.post('/invoices', requirePermission('invoices.manage'), (req, res) => {
  res.status(201).json({ data: finance.createInvoice(req.actor, req.body) });
});

router.get('/invoices/:id', requirePermission('invoices.read'), (req, res) => {
  res.json({ data: finance.getInvoice(req.actor, validate.id(req.params.id)) });
});

router.post('/invoices/:id/payments', requirePermission('invoices.manage'), (req, res) => {
  res.status(201).json({ data: finance.recordPayment(req.actor, validate.id(req.params.id), req.body) });
});

router.post('/invoices/:id/void', requirePermission('invoices.manage'), (req, res) => {
  res.json({ data: finance.voidInvoice(req.actor, validate.id(req.params.id), req.body) });
});

router.get('/summary', requirePermission('invoices.manage'), (req, res) => {
  res.json({ data: finance.summary(req.actor, req.query) });
});

module.exports = router;
