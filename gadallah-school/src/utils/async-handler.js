'use strict';

// Route handlers are mostly synchronous (better-sqlite3 is sync) but wrapping
// them keeps async handlers honest: every rejection reaches the error handler.
module.exports = function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
