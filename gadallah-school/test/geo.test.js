'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { haversineMeters } = require('../src/utils/geo');

test('a point is zero metres from itself', () => {
  assert.equal(haversineMeters(30.0444, 31.2357, 30.0444, 31.2357), 0);
});

test('Cairo to Alexandria is about 180 km', () => {
  const metres = haversineMeters(30.0444, 31.2357, 31.2001, 29.9187);
  assert.ok(metres > 175000 && metres < 185000, `got ${metres}`);
});

test('the distance does not depend on the direction', () => {
  const there = haversineMeters(30.0444, 31.2357, 31.2001, 29.9187);
  const back = haversineMeters(31.2001, 29.9187, 30.0444, 31.2357);
  assert.equal(there, back);
});

test('a hundred metres up the road reads as about a hundred metres', () => {
  // 0.0009 degrees of latitude is roughly 100 m.
  const metres = haversineMeters(30.0, 31.0, 30.0009, 31.0);
  assert.ok(metres > 95 && metres < 105, `got ${metres}`);
});
