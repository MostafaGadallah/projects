'use strict';

// The helpers that guard every route body, tested on their own so a broken rule
// shows up in a second instead of somewhere in the smoke suite.

const test = require('node:test');
const assert = require('node:assert/strict');

const validate = require('../src/utils/validate');
const HttpError = require('../src/utils/http-error');

const refuses = (fn, code = 400) => {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof HttpError, `expected an HttpError, got ${error}`);
    assert.equal(error.status, code);
    return error;
  }
  assert.fail('expected the call to be refused');
};

test('requireFields names the fields that are missing', () => {
  assert.deepEqual(validate.requireFields({ a: 1, b: 'x' }, ['a', 'b']), { a: 1, b: 'x' });

  const error = refuses(() => validate.requireFields({ a: 1 }, ['a', 'b', 'c']));
  assert.deepEqual(error.details.missing, ['b', 'c']);

  // An empty string counts as missing; zero and false do not.
  refuses(() => validate.requireFields({ a: '' }, ['a']));
  assert.deepEqual(validate.requireFields({ a: 0 }, ['a']), { a: 0 });
});

test('a body has to be an object', () => {
  refuses(() => validate.body(null));
  refuses(() => validate.body([]));
  assert.deepEqual(validate.body({ ok: true }), { ok: true });
});

test('text trims, checks the length and can be optional', () => {
  assert.equal(validate.text('  Nour  ', 'name'), 'Nour');
  refuses(() => validate.text('   ', 'name'));
  refuses(() => validate.text('x'.repeat(501), 'name'));
  refuses(() => validate.text(42, 'name'));
  assert.equal(validate.text(undefined, 'name', { optional: true }), undefined);
  // Optional covers an absent value, not a blank one: spaces are a value that
  // trims to nothing, and the length rule refuses it.
  refuses(() => validate.text('  ', 'name', { optional: true }));
});

test('email is trimmed and lower-cased, and a malformed one is refused', () => {
  assert.equal(validate.email('  NOUR@Example.EDU '), 'nour@example.edu');
  refuses(() => validate.email('nour.example.edu'));
  refuses(() => validate.email('nour@example'));
});

test('integer reads a numeric string and enforces the range', () => {
  assert.equal(validate.integer('7', 'count'), 7);
  assert.equal(validate.integer(7, 'count', { min: 5, max: 10 }), 7);
  refuses(() => validate.integer('7.5', 'count'));
  refuses(() => validate.integer(4, 'count', { min: 5 }));
  refuses(() => validate.integer(11, 'count', { max: 10 }));
  assert.equal(validate.integer(undefined, 'count', { optional: true }), undefined);
});

test('decimal accepts fractions and refuses text and infinity', () => {
  assert.equal(validate.decimal('12.5', 'amount'), 12.5);
  refuses(() => validate.decimal('abc', 'amount'));
  refuses(() => validate.decimal(Infinity, 'amount'));
  refuses(() => validate.decimal(-1, 'amount', { min: 0 }));
});

test('oneOf lists what it accepts', () => {
  assert.equal(validate.oneOf('b', ['a', 'b'], 'kind'), 'b');
  refuses(() => validate.oneOf('c', ['a', 'b'], 'kind'));
});

test('dateOnly takes a real calendar day', () => {
  assert.equal(validate.dateOnly('2026-12-31', 'due_date'), '2026-12-31');
  assert.equal(validate.dateOnly('2024-02-29', 'due_date'), '2024-02-29');

  // Date.parse rolls these over instead of refusing them, which is why the
  // helper compares the date it builds with the date it was given.
  refuses(() => validate.dateOnly('2026-02-31', 'due_date'));
  refuses(() => validate.dateOnly('2025-02-29', 'due_date'));
  refuses(() => validate.dateOnly('2026-13-01', 'due_date'));
  refuses(() => validate.dateOnly('31-12-2026', 'due_date'));
});

test('paging defaults, caps and floors', () => {
  assert.deepEqual(validate.paging({}), { limit: 20, offset: 0 });
  assert.deepEqual(validate.paging({ limit: '50', offset: '10' }), { limit: 50, offset: 10 });
  // An oversized page size is refused rather than quietly capped.
  refuses(() => validate.paging({ limit: '500' }));
  refuses(() => validate.paging({ limit: '0' }));
  refuses(() => validate.paging({ offset: '-1' }));
});
