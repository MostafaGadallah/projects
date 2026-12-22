'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const access = require('./access');
const audit = require('../utils/audit');

const TYPES = ['video', 'document', 'link', 'assignment'];

const contentSelect = `
  SELECT ci.id, ci.title, ci.description, ci.type, ci.url, ci.provider, ci.class_id,
         c.name AS class, ci.subject_id, s.name AS subject, ci.created_by,
         u.full_name AS created_by_name, ci.is_published, ci.created_at, ci.updated_at
  FROM content_items ci
  JOIN classes c ON c.id = ci.class_id
  LEFT JOIN subjects s ON s.id = ci.subject_id
  LEFT JOIN users u ON u.id = ci.created_by
`;

// Everything a person may read, expressed as SQL so the rule cannot drift
// between endpoints: teachers see their classes, students see their own class,
// parents see their children's classes, and only admins see everything.
function visibilityClause(actor) {
  if (actor.scope === 'all') return { sql: '1 = 1', params: [] };
  if (actor.scope === 'classes') {
    return {
      sql: `(c.homeroom_teacher_id = ? OR EXISTS (
               SELECT 1 FROM class_subjects cs WHERE cs.class_id = c.id AND cs.teacher_id = ?))`,
      params: [actor.teacherId, actor.teacherId]
    };
  }
  if (actor.scope === 'self') {
    return {
      sql: `ci.is_published = 1 AND ci.class_id IN (
               SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active')`,
      params: [actor.studentId]
    };
  }
  if (actor.scope === 'children') {
    return {
      sql: `ci.is_published = 1 AND ci.class_id IN (
               SELECT e.class_id FROM enrollments e
               JOIN parent_students ps ON ps.student_id = e.student_id
               WHERE ps.parent_id = ? AND e.status = 'active')`,
      params: [actor.parentId]
    };
  }
  // A floor supervisor reads the classes assigned to them, drafts included.
  if (actor.scope === 'assigned') {
    return {
      sql: `ci.class_id IN (SELECT class_id FROM supervisor_assignments WHERE user_id = ?)`,
      params: [actor.userId]
    };
  }
  return { sql: '0 = 1', params: [] };
}

function listContent(actor, query) {
  const { limit, offset } = validate.paging(query);
  const visibility = visibilityClause(actor);
  const clauses = [visibility.sql];
  const params = [...visibility.params];

  if (query.class_id) {
    clauses.push('ci.class_id = ?');
    params.push(validate.id(query.class_id, 'class_id'));
  }
  if (query.subject_id) {
    clauses.push('ci.subject_id = ?');
    params.push(validate.id(query.subject_id, 'subject_id'));
  }
  if (query.type) {
    clauses.push('ci.type = ?');
    params.push(validate.oneOf(query.type, TYPES, 'type'));
  }
  if (query.search) {
    clauses.push('(ci.title LIKE ? OR ci.description LIKE ?)');
    const term = `%${query.search}%`;
    params.push(term, term);
  }

  const where = `WHERE ${clauses.join(' AND ')}`;
  const rows = db
    .prepare(`${contentSelect} ${where} ORDER BY ci.created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  const total = db
    .prepare(`SELECT COUNT(*) AS n FROM content_items ci JOIN classes c ON c.id = ci.class_id ${where}`)
    .get(...params).n;

  return { items: rows.map((row) => ({ ...row, is_published: Boolean(row.is_published) })), total, limit, offset };
}

function getContent(actor, id) {
  const row = db.prepare(`${contentSelect} WHERE ci.id = ?`).get(id);
  if (!row) throw HttpError.notFound('مفيش مادة بالرقم ده');
  access.assertClassAccess(actor, row.class_id);
  if (!['all', 'classes', 'assigned'].includes(actor.scope) && !row.is_published) {
    throw HttpError.notFound('مفيش مادة بالرقم ده');
  }
  return { ...row, is_published: Boolean(row.is_published) };
}

function createContent(actor, payload) {
  validate.requireFields(payload, ['title', 'type', 'url', 'class_id']);
  const title = validate.text(payload.title, 'title', { max: 160 });
  const type = validate.oneOf(payload.type, TYPES, 'type');
  const url = validate.url(payload.url, 'url');
  const classId = validate.id(payload.class_id, 'class_id');
  const description = validate.text(payload.description, 'description', { max: 2000, optional: true });
  const provider = validate.text(payload.provider, 'provider', { max: 60, optional: true });

  const klass = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId);
  if (!klass) throw HttpError.badRequest('الفصل ده مش موجود');
  access.assertCanManageClass(actor, classId);

  let subjectId = null;
  if (payload.subject_id) {
    subjectId = validate.id(payload.subject_id, 'subject_id');
    const linked = db
      .prepare('SELECT 1 FROM class_subjects WHERE class_id = ? AND subject_id = ?')
      .get(classId, subjectId);
    if (!linked) throw HttpError.badRequest('المادة دي مش بتتدرس في الفصل ده');
  }

  const published = payload.is_published === undefined ? true : validate.bool(payload.is_published, 'is_published');

  const info = db
    .prepare(
      `INSERT INTO content_items (title, description, type, url, provider, class_id, subject_id, created_by, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(title, description || null, type, url, provider || null, classId, subjectId, actor.userId, published ? 1 : 0);
  const id = Number(info.lastInsertRowid);
  audit.record(actor.userId, 'content.create', 'content_items', id, { class_id: classId, type });
  return getContent(actor, id);
}

function assertCanEdit(actor, row) {
  if (actor.scope === 'all') return;
  if (row.created_by === actor.userId && access.canAccessClass(actor, row.class_id)) return;
  throw HttpError.forbidden('الإدارة أو المدرس اللي ضاف المادة هو اللي يقدر يعدلها');
}

function updateContent(actor, id, payload) {
  const row = db.prepare('SELECT * FROM content_items WHERE id = ?').get(id);
  if (!row) throw HttpError.notFound('مفيش مادة بالرقم ده');
  access.assertClassAccess(actor, row.class_id);
  assertCanEdit(actor, row);

  const title = payload.title !== undefined ? validate.text(payload.title, 'title', { max: 160 }) : row.title;
  const description =
    payload.description !== undefined
      ? validate.text(payload.description, 'description', { max: 2000, optional: true }) || null
      : row.description;
  const url = payload.url !== undefined ? validate.url(payload.url, 'url') : row.url;
  const type = payload.type !== undefined ? validate.oneOf(payload.type, TYPES, 'type') : row.type;
  const published =
    payload.is_published !== undefined ? validate.bool(payload.is_published, 'is_published') : Boolean(row.is_published);

  db.prepare(
    `UPDATE content_items SET title = ?, description = ?, url = ?, type = ?, is_published = ?,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
  ).run(title, description, url, type, published ? 1 : 0, id);
  audit.record(actor.userId, 'content.update', 'content_items', id, null);
  return getContent(actor, id);
}

function deleteContent(actor, id) {
  const row = db.prepare('SELECT * FROM content_items WHERE id = ?').get(id);
  if (!row) throw HttpError.notFound('مفيش مادة بالرقم ده');
  access.assertClassAccess(actor, row.class_id);
  assertCanEdit(actor, row);
  db.prepare('DELETE FROM content_items WHERE id = ?').run(id);
  audit.record(actor.userId, 'content.delete', 'content_items', id, { title: row.title });
  return { id, deleted: true };
}

module.exports = { TYPES, listContent, getContent, createContent, updateContent, deleteContent };
