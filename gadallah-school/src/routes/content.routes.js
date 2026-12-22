'use strict';

const express = require('express');
const validate = require('../utils/validate');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const content = require('../services/content');

const router = express.Router();
router.use(authenticate);

router.get('/', requirePermission('content.read'), (req, res) => {
  res.json({ data: content.listContent(req.actor, req.query) });
});

router.post('/', requirePermission('content.manage'), (req, res) => {
  res.status(201).json({ data: content.createContent(req.actor, req.body) });
});

router.get('/:id', requirePermission('content.read'), (req, res) => {
  res.json({ data: content.getContent(req.actor, validate.id(req.params.id)) });
});

router.patch('/:id', requirePermission('content.manage'), (req, res) => {
  res.json({ data: content.updateContent(req.actor, validate.id(req.params.id), req.body) });
});

router.delete('/:id', requirePermission('content.manage'), (req, res) => {
  res.json({ data: content.deleteContent(req.actor, validate.id(req.params.id)) });
});

module.exports = router;
