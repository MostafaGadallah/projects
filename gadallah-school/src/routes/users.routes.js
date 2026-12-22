'use strict';

const express = require('express');
const validate = require('../utils/validate');
const asyncHandler = require('../utils/async-handler');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const users = require('../services/users');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('users.manage'), (req, res) => {
  res.json({ data: users.listUsers(req.query) });
});

router.post(
  '/',
  requirePermission('users.manage'),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await users.createUser(req.actor, req.body) });
  })
);

router.get('/:id', (req, res) => {
  res.json({ data: users.getUser(req.actor, validate.id(req.params.id)) });
});

router.patch('/:id', requirePermission('users.manage'), (req, res) => {
  res.json({ data: users.updateUser(req.actor, validate.id(req.params.id), req.body) });
});

router.post(
  '/:id/password',
  requirePermission('users.manage'),
  asyncHandler(async (req, res) => {
    res.json({ data: await users.setPassword(req.actor, validate.id(req.params.id), req.body) });
  })
);

// Which classes a floor supervisor follows. Replaces the whole list, because the
// admin office sets it in one go from the account screen.
router.put('/:id/assignments', requirePermission('users.manage'), (req, res) => {
  res.json({ data: users.setAssignments(req.actor, validate.id(req.params.id), req.body) });
});

router.post('/:id/activate', requirePermission('users.manage'), (req, res) => {
  res.json({ data: users.setActive(req.actor, validate.id(req.params.id), true) });
});

router.post('/:id/deactivate', requirePermission('users.manage'), (req, res) => {
  res.json({ data: users.setActive(req.actor, validate.id(req.params.id), false) });
});

module.exports = router;
