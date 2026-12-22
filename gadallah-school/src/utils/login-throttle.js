'use strict';

// Small in-memory guard against password guessing: 10 failed logins per key
// (email + IP) inside 15 minutes locks further attempts until the window slides.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

const attempts = new Map();

function key(email, ip) {
  return `${String(email).toLowerCase()}|${ip || 'unknown'}`;
}

function isBlocked(email, ip) {
  const entry = attempts.get(key(email, ip));
  if (!entry) return false;
  if (Date.now() - entry.firstAt > WINDOW_MS) {
    attempts.delete(key(email, ip));
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(email, ip) {
  const k = key(email, ip);
  const entry = attempts.get(k);
  if (!entry || Date.now() - entry.firstAt > WINDOW_MS) {
    attempts.set(k, { count: 1, firstAt: Date.now() });
    return;
  }
  entry.count += 1;
}

function reset(email, ip) {
  attempts.delete(key(email, ip));
}

module.exports = { isBlocked, recordFailure, reset };
