'use strict';

const express = require('express');
const validate = require('../utils/validate');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const roles = require('../services/roles');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('users.manage'), (req, res) => {
  res.json({ data: roles.listRoles() });
});

router.get('/permissions', requirePermission('users.manage'), (req, res) => {
  res.json({ data: roles.listPermissions() });
});

router.post('/', requirePermission('users.manage'), (req, res) => {
  res.status(201).json({ data: roles.createRole(req.actor, req.body) });
});

router.get('/:id', requirePermission('users.manage'), (req, res) => {
  res.json({ data: roles.getRole(validate.id(req.params.id)) });
});

router.put('/:id/permissions', requirePermission('users.manage'), (req, res) => {
  res.json({ data: roles.setRolePermissions(req.actor, validate.id(req.params.id), req.body) });
});

module.exports = router;
