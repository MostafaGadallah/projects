'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const throttle = require('../src/utils/login-throttle');

test('ten wrong passwords lock that email and address', () => {
  throttle.reset('nour@example.edu', '10.0.0.1');
  for (let i = 0; i < 9; i += 1) {
    throttle.recordFailure('nour@example.edu', '10.0.0.1');
  }
  assert.equal(throttle.isBlocked('nour@example.edu', '10.0.0.1'), false);

  throttle.recordFailure('nour@example.edu', '10.0.0.1');
  assert.equal(throttle.isBlocked('nour@example.edu', '10.0.0.1'), true);
});

test('the lock is per email and per address', () => {
  throttle.reset('omar@example.edu', '10.0.0.2');
  for (let i = 0; i < 10; i += 1) {
    throttle.recordFailure('omar@example.edu', '10.0.0.2');
  }
  assert.equal(throttle.isBlocked('omar@example.edu', '10.0.0.2'), true);
  assert.equal(throttle.isBlocked('omar@example.edu', '10.0.0.3'), false);
  assert.equal(throttle.isBlocked('salma@example.edu', '10.0.0.2'), false);
});

test('a good password clears the count', () => {
  throttle.reset('hala@example.edu', '10.0.0.4');
  for (let i = 0; i < 9; i += 1) {
    throttle.recordFailure('hala@example.edu', '10.0.0.4');
  }
  throttle.reset('hala@example.edu', '10.0.0.4');
  for (let i = 0; i < 9; i += 1) {
    throttle.recordFailure('hala@example.edu', '10.0.0.4');
  }
  assert.equal(throttle.isBlocked('hala@example.edu', '10.0.0.4'), false);
});

test('the email is matched case-insensitively', () => {
  throttle.reset('Case@Example.edu', '10.0.0.5');
  for (let i = 0; i < 10; i += 1) {
    throttle.recordFailure('CASE@example.EDU', '10.0.0.5');
  }
  assert.equal(throttle.isBlocked('case@example.edu', '10.0.0.5'), true);
});
