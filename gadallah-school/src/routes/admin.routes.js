'use strict';

const express = require('express');
const db = require('../db/connection');
const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const audit = require('../services/audit');

const router = express.Router();
router.use(authenticate);

// A single call the admin dashboard can poll instead of fanning out.
router.get('/stats', requirePermission('reports.read'), (req, res) => {
  const count = (sql) => db.prepare(sql).get().n;
  const outstanding = db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN status IN ('unpaid','partial') THEN amount_cents -
         (SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.invoice_id = invoices.id) ELSE 0 END), 0) AS n
       FROM invoices`
    )
    .get().n;

  res.json({
    data: {
      users: db.prepare('SELECT r.key AS role, COUNT(*) AS count FROM users u JOIN roles r ON r.id = u.role_id GROUP BY r.key').all(),
      students: count('SELECT COUNT(*) AS n FROM students'),
      teachers: count('SELECT COUNT(*) AS n FROM teachers'),
      parents: count('SELECT COUNT(*) AS n FROM parents'),
      classes: count('SELECT COUNT(*) AS n FROM classes'),
      subjects: count('SELECT COUNT(*) AS n FROM subjects'),
      content_items: count('SELECT COUNT(*) AS n FROM content_items'),
      attendance_sessions_today: db
        .prepare("SELECT COUNT(*) AS n FROM attendance_sessions WHERE session_date = date('now')")
        .get().n,
      outstanding_fees: outstanding / 100
    }
  });
});

router.get('/audit-logs', requirePermission('audit.read'), (req, res) => {
  res.json({ data: audit.listAuditLogs(req.query) });
});

module.exports = router;
