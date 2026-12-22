'use strict';

const config = require('../config');
const HttpError = require('../utils/http-error');

function notFound(req, res) {
  res.status(404).json({
    error: { message: `المسار ده مش موجود: ${req.method} ${req.originalUrl}` }
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'حصلت مشكلة';
  let details = err.details;

  // Translate the database's own constraints into client-friendly answers.
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE' || err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
    status = 409;
    message = 'القيمة دي مستخدمة بالفعل';
  } else if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    status = 400;
    message = 'البيانات دي مرتبطة بحاجة تانية أو مش موجودة';
  } else if (err.code === 'SQLITE_CONSTRAINT_CHECK' || err.code === 'SQLITE_CONSTRAINT_NOTNULL') {
    status = 400;
    message = 'البيانات المرسلة مخالفة لقاعدة في قاعدة البيانات';
  }

  if (status >= 500) {
    console.error('[error]', err);
    if (config.isProduction) {
      message = 'حصلت مشكلة في السيرفر';
      details = undefined;
    }
  }

  const payload = { error: { message } };
  if (details !== undefined) payload.error.details = details;
  if (!config.isProduction && status >= 500) payload.error.stack = err.stack;

  res.status(status).json(payload);
}

module.exports = { notFound, errorHandler, HttpError };
