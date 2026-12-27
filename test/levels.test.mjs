import test from 'node:test';
import assert from 'node:assert/strict';
import { brief, childPath, opens } from '../public/assets/levels.js';

test('only cells with something inside can be opened', () => {
  assert.equal(opens({ a: 1 }), true); assert.equal(opens([{ a: 1 }]), true);
  for (const v of [{}, [], null, 5, 'x', ['oat milk', 'sugar']]) assert.equal(opens(v), false);
  assert.equal(opens(Array(50).fill('long word')), true);
});
test('a closed cell says what is inside', () => {
  assert.equal(brief([{ a: 1 }, { a: 2 }]), '2 rows'); assert.equal(brief([{ a: 1 }]), '1 row');
  assert.equal(brief([]), 'empty list'); assert.equal(brief({}), 'empty');
  assert.equal(brief({ x: { y: 1 }, name: 'Daniel' }), 'Daniel'); assert.equal(brief({ x: { y: 1 } }), '1 name');
  assert.equal(brief(['a', null, 2]), 'a, null, 2');
});
test('paths can be used in code', () => {
  assert.equal(childPath('$', 'a'), '$.a'); assert.equal(childPath('$.a', 3), '$.a[3]'); assert.equal(childPath('$', 'two words'), '$["two words"]');
});
