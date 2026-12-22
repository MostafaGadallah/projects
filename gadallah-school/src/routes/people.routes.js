'use strict';

const express = require('express');
const validate = require('../utils/validate');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const people = require('../services/people');

const students = express.Router();
students.use(authenticate);
students.get('/', requirePermission('students.read'), (req, res) => {
  res.json({ data: people.listStudents(req.actor, req.query) });
});
students.get('/:id', requirePermission('students.read'), (req, res) => {
  res.json({ data: people.getStudent(req.actor, validate.id(req.params.id)) });
});

const teachers = express.Router();
teachers.use(authenticate);
teachers.get('/', requirePermission('students.read'), (req, res) => {
  res.json({ data: people.listTeachers(req.actor) });
});
teachers.get('/:id', (req, res) => {
  res.json({ data: people.getTeacher(req.actor, validate.id(req.params.id)) });
});

const parents = express.Router();
parents.use(authenticate);
parents.get('/:id', (req, res) => {
  res.json({ data: people.getParent(req.actor, validate.id(req.params.id)) });
});

const me = express.Router();
me.use(authenticate);
me.get('/children', requirePermission('children.read'), (req, res) => {
  res.json({ data: people.myChildren(req.actor) });
});
me.get('/classes', requirePermission('classes.read'), (req, res) => {
  res.json({ data: people.myClasses(req.actor) });
});

module.exports = { students, teachers, parents, me };
