// Guards the Arabic plural helper. The shapes are easy to get subtly wrong and
// nobody notices until a screen reads "2 صلاحية".
import assert from 'node:assert/strict';
import { plural, withCount, PERMISSIONS, ACCOUNTS } from '../src/lib/plural.ts';

const permissions = [
  [0, 'صلاحية'],
  [1, 'صلاحية'],
  [2, 'صلاحيتان'],
  [3, 'صلاحيات'],
  [10, 'صلاحيات'],
  [11, 'صلاحية'],
  [16, 'صلاحية'],
  [100, 'صلاحية'],
  [102, 'صلاحية'],
  [103, 'صلاحيات'],
  [111, 'صلاحية']
];

for (const [count, expected] of permissions) {
  assert.equal(plural(count, PERMISSIONS), expected, `permissions for ${count}`);
}

assert.equal(withCount(6, PERMISSIONS), '6 صلاحيات');
assert.equal(withCount(1, ACCOUNTS), '1 حساب');
assert.equal(withCount(2, ACCOUNTS), '2 حسابان');
assert.equal(withCount(5, ACCOUNTS), '5 حسابات');
assert.equal(withCount(13, ACCOUNTS), '13 حساب');

console.log(`plural: ${permissions.length + 5} checks passed`);
