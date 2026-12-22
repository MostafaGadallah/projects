'use strict';

const db = require('../db/connection');
const validate = require('../utils/validate');

function listAuditLogs(query) {
  const { limit, offset } = validate.paging(query);
  const clauses = [];
  const params = [];
  if (query.action) {
    clauses.push('a.action = ?');
    params.push(validate.text(query.action, 'action', { max: 80 }));
  }
  if (query.entity) {
    clauses.push('a.entity = ?');
    params.push(validate.text(query.entity, 'entity', { max: 40 }));
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT a.id, a.actor_user_id, u.full_name AS actor, a.action, a.entity, a.entity_id, a.metadata, a.created_at
       FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
       ${where} ORDER BY a.id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset)
    .map((row) => ({ ...row, metadata: row.metadata ? JSON.parse(row.metadata) : null }));
  return { logs: rows, limit, offset };
}

module.exports = { listAuditLogs };
