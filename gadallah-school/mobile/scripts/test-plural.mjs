// Guards the Arabic plural helper. The shapes are easy to get subtly wrong and
// nobody notices until a screen reads "2 صلاحية".
import assert from 'node:assert/strict';
import { counted, plural, PERMISSIONS, ACCOUNTS, CHANGES } from '../src/lib/plural.ts';

const permissions = [
  [0, 'صلاحية'],
  [1, 'صلاحية'],
  [2, 'صلاحيتين'],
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

assert.equal(counted(1, PERMISSIONS), '1 صلاحية');
assert.equal(counted(2, PERMISSIONS), 'صلاحيتين');
assert.equal(counted(6, PERMISSIONS), '6 صلاحيات');
assert.equal(counted(16, PERMISSIONS), '16 صلاحية');
assert.equal(counted(2, ACCOUNTS), 'حسابين');
assert.equal(counted(5, ACCOUNTS), '5 حسابات');
assert.equal(counted(13, ACCOUNTS), '13 حساب');
assert.equal(counted(2, CHANGES), 'تغييرين');
assert.equal(counted(3, CHANGES), '3 تغييرات');
assert.equal(counted(11, CHANGES), '11 تغييرًا');

console.log(`plural: ${permissions.length + 10} checks passed`);
