'use strict';

const HttpError = require('./http-error');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function body(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw HttpError.badRequest('البيانات المرسلة ناقصة أو مش مظبوطة');
  }
  return value;
}

function requireFields(payload, fields) {
  body(payload);
  const missing = fields.filter(
    (field) => payload[field] === undefined || payload[field] === null || payload[field] === ''
  );
  if (missing.length) {
    throw HttpError.badRequest(`ناقص حقول مطلوبة: ${missing.join(', ')}`, { missing });
  }
  return payload;
}

function text(value, field, { min = 1, max = 500, optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return undefined;
    throw HttpError.badRequest(`الحقل ${field} مطلوب`);
  }
  if (typeof value !== 'string') throw HttpError.badRequest(`الحقل ${field} لازم يكون نص`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw HttpError.badRequest(`الحقل ${field} لازم يكون ${min} حرف على الأقل`);
  if (trimmed.length > max) throw HttpError.badRequest(`الحقل ${field} لازم يكون ${max} حرف على الأكثر`);
  return trimmed;
}

function email(value, field = 'email') {
  const value2 = text(value, field, { max: 254 }).toLowerCase();
  if (!EMAIL_RE.test(value2)) throw HttpError.badRequest(`الحقل ${field} لازم يكون إيميل صح`);
  return value2;
}

function integer(value, field, { min = 0, max = Number.MAX_SAFE_INTEGER, optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return undefined;
    throw HttpError.badRequest(`الحقل ${field} مطلوب`);
  }
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isInteger(parsed)) {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون رقم صحيح`);
  }
  if (parsed < min || parsed > max) {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون بين ${min} و ${max}`);
  }
  return parsed;
}

function decimal(value, field, { min = -Infinity, max = Infinity, optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return undefined;
    throw HttpError.badRequest(`الحقل ${field} مطلوب`);
  }
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون رقم`);
  }
  if (parsed < min || parsed > max) {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون بين ${min} و ${max}`);
  }
  return parsed;
}

function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون واحد من: ${allowed.join(', ')}`);
  }
  return value;
}

function dateOnly(value, field) {
  const value2 = text(value, field, { max: 10 });
  if (!DATE_RE.test(value2)) {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون تاريخ بصيغة YYYY-MM-DD`);
  }
  // Date.parse rolls an impossible day over instead of refusing it:
  // '2026-02-31' becomes 3 March, so the check is that the date it builds is
  // the date that was written.
  const [year, month, day] = value2.split('-').map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw HttpError.badRequest(`الحقل ${field} مش تاريخ حقيقي`);
  }
  return value2;
}

function dateTime(value, field) {
  const value2 = text(value, field, { max: 40 });
  const parsed = new Date(value2);
  if (Number.isNaN(parsed.getTime())) {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون تاريخ ووقت صح، مثال 2026-12-05T07:30:00Z`);
  }
  return parsed.toISOString();
}

function url(value, field = 'url') {
  const value2 = text(value, field, { max: 2000 });
  let parsed;
  try {
    parsed = new URL(value2);
  } catch {
    throw HttpError.badRequest(`الحقل ${field} لازم يكون رابط صح`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw HttpError.badRequest('الرابط لازم يبدأ بـ http:// أو https://');
  }
  return value2;
}

function id(value, field = 'id') {
  return integer(value, field, { min: 1 });
}

function bool(value, field, { optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return undefined;
    throw HttpError.badRequest(`الحقل ${field} مطلوب`);
  }
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  throw HttpError.badRequest(`الحقل ${field} لازم يكون صح أو غلط`);
}

function paging(query) {
  const limit = integer(query.limit, 'limit', { min: 1, max: 100, optional: true }) || 20;
  const offset = integer(query.offset, 'offset', { min: 0, optional: true }) || 0;
  return { limit, offset };
}

module.exports = {
  body,
  requireFields,
  text,
  email,
  integer,
  decimal,
  oneOf,
  dateOnly,
  dateTime,
  url,
  id,
  bool,
  paging
};
