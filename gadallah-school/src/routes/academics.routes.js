'use strict';

const express = require('express');
const validate = require('../utils/validate');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const academics = require('../services/academics');

// Each family is its own router so that an unknown path under /api reaches the
// 404 handler instead of being caught by a blanket authenticate().

const years = express.Router();
years.use(authenticate);
years.get('/', requirePermission('classes.read'), (req, res) => {
  res.json({ data: academics.listAcademicYears() });
});
years.post('/', requirePermission('academic.manage'), (req, res) => {
  res.status(201).json({ data: academics.createAcademicYear(req.actor, req.body) });
});
years.patch('/:id', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: academics.updateAcademicYear(req.actor, req.params.id, req.body) });
});
years.post('/:id/current', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: academics.setCurrentAcademicYear(req.actor, validate.id(req.params.id)) });
});

const subjects = express.Router();
subjects.use(authenticate);
subjects.get('/', requirePermission('classes.read'), (req, res) => {
  res.json({ data: academics.listSubjects() });
});
subjects.post('/', requirePermission('academic.manage'), (req, res) => {
  res.status(201).json({ data: academics.createSubject(req.actor, req.body) });
});
subjects.patch('/:id', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: academics.updateSubject(req.actor, validate.id(req.params.id), req.body) });
});
subjects.delete('/:id', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: academics.deleteSubject(req.actor, validate.id(req.params.id)) });
});

const classes = express.Router();
classes.use(authenticate);
classes.get('/', requirePermission('classes.read'), (req, res) => {
  res.json({ data: academics.listClasses(req.actor, req.query) });
});
classes.post('/', requirePermission('academic.manage'), (req, res) => {
  res.status(201).json({ data: academics.createClass(req.actor, req.body) });
});
classes.get('/:id', requirePermission('classes.read'), (req, res) => {
  res.json({ data: academics.getClass(req.actor, validate.id(req.params.id)) });
});
classes.patch('/:id', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: academics.updateClass(req.actor, validate.id(req.params.id), req.body) });
});
classes.get('/:id/students', requirePermission('students.read'), (req, res) => {
  res.json({ data: academics.listClassStudents(req.actor, validate.id(req.params.id)) });
});
classes.post('/:id/subjects', requirePermission('academic.manage'), (req, res) => {
  res.status(201).json({ data: academics.assignSubject(req.actor, validate.id(req.params.id), req.body) });
});
classes.delete('/:id/subjects/:subjectId', requirePermission('academic.manage'), (req, res) => {
  res.json({
    data: academics.removeSubject(req.actor, validate.id(req.params.id), validate.id(req.params.subjectId, 'subjectId'))
  });
});
classes.post('/:id/enrollments', requirePermission('academic.manage'), (req, res) => {
  res.status(201).json({ data: academics.enrollStudent(req.actor, validate.id(req.params.id), req.body) });
});

const enrollments = express.Router();
enrollments.use(authenticate);
enrollments.post('/:id/withdraw', requirePermission('academic.manage'), (req, res) => {
  res.json({ data: academics.withdrawEnrollment(req.actor, validate.id(req.params.id)) });
});

module.exports = { years, subjects, classes, enrollments };
