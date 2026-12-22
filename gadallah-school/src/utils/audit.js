'use strict';

const db = require('../db/connection');

const insert = db.prepare(
  'INSERT INTO audit_logs (actor_user_id, action, entity, entity_id, metadata) VALUES (?, ?, ?, ?, ?)'
);

// Records who changed what. Failures here must never break the request that
// caused them, so callers get a best-effort write.
function record(actorUserId, action, entity, entityId, metadata) {
  try {
    insert.run(
      actorUserId || null,
      action,
      entity || null,
      entityId || null,
      metadata ? JSON.stringify(metadata) : null
    );
  } catch (err) {
    console.error('[audit] failed to record', action, err.message);
  }
}

module.exports = { record };
