'use strict';

const config = require('../config');
const HttpError = require('../utils/http-error');

function notFound(req, res) {
  res.status(404).json({
    error: { message: `No route matches ${req.method} ${req.originalUrl}` }
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  // Translate the database's own constraints into client-friendly answers.
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE' || err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
    status = 409;
    message = 'That value is already taken';
  } else if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    status = 400;
    message = 'That record is referenced by other data or does not exist';
  } else if (err.code === 'SQLITE_CONSTRAINT_CHECK' || err.code === 'SQLITE_CONSTRAINT_NOTNULL') {
    status = 400;
    message = 'The submitted values break a database rule';
  }

  if (status >= 500) {
    console.error('[error]', err);
    if (config.isProduction) {
      message = 'Internal server error';
      details = undefined;
    }
  }

  const payload = { error: { message } };
  if (details !== undefined) payload.error.details = details;
  if (!config.isProduction && status >= 500) payload.error.stack = err.stack;

  res.status(status).json(payload);
}

module.exports = { notFound, errorHandler, HttpError };
