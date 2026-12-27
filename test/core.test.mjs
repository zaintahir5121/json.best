import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { check, format, minify, repair, bigNumbers, duplicates, table, csv, diff, stats, series, places, xlsx, where } from '../public/assets/core.js';
const fixed = s => { const r = repair(s); assert.ok(r.ok, s); return JSON.parse(r.text); };
test('check agrees with JSON.parse on valid and invalid text', () => {
  const good = ['{}', '[]', ' {"a":[1,-0.5,2e10,true,false,null,"x\\u00e9\\n"]} ', '"a"', '12', 'null', '{"a":{"b":[{}]}}', '\n[1 , 2]\n'];
  const bad = ['', '{', '[1,]', '{"a":1,}', "{'a':1}", '{a:1}', '{"a" 1}', '{"a":1 "b":2}', '[1 2]', '01', '1.', '.5', '+1', 'True', 'NaN', '"a', '"\t"', '"\\x"', '{"a":1}}', '[1}', '{"a":}', '// x\n{}', '[,1]', '"\\u12"', '-', '{"a":undefined}', '[1', 'tru', '\u00a0{}'];
  for (const s of good) { assert.doesNotThrow(() => JSON.parse(s)); assert.equal(check(s).ok, true, s); }
  for (const s of bad) { assert.throws(() => JSON.parse(s), undefined, s); const r = check(s); assert.equal(r.ok, false, s); assert.ok(r.message.length > 5); }
});
test('random JSON survives check, format, minify and repair', () => {
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const make = d => { const r = rnd(); if (d > 4 || r < .2) return ['a"b', 'x\\y', 'l1\nl2', 'é😀', "it's", 'http://a.b/c?d=1,2', '{not}', ': ,', ''][Math.floor(rnd() * 9)]; if (r < .4) return Math.round(rnd() * 1e6) / 100; if (r < .5) return rnd() < .5; if (r < .55) return null; const n = Math.floor(rnd() * 5); return r < .78 ? Array.from({ length: n }, () => make(d + 1)) : Object.fromEntries(Array.from({ length: n }, (_, i) => ['k ' + i + (rnd() < .2 ? '"' : ''), make(d + 1)])); };
  for (let i = 0; i < 1500; i++) { const v = make(0), s = JSON.stringify(v), p = JSON.stringify(v, null, 2); assert.equal(check(s).ok, true); assert.equal(format(s), p); assert.equal(minify(p), s); assert.deepEqual(fixed(p), v, p); }
});
test('error position', () => { const r = check('{\n  "a": 1,\n  "b": 2,\n}'); assert.deepEqual([r.line, r.column], [3, 9]); assert.match(r.message, /comma/); assert.deepEqual(where('ab\ncd', 4), { line: 2, column: 2 }); });
test('numbers keep every digit', () => { const s = '{"id":12345678901234567890,"p":1.10}'; assert.equal(minify(format(s)), s); assert.deepEqual(bigNumbers(s), ['12345678901234567890']); assert.deepEqual(bigNumbers('[9007199254740991]'), []); });
test('duplicates', () => { assert.deepEqual(duplicates('{"a":1,"b":{"a":2},"a":3}'), ['a']); assert.deepEqual(duplicates('[{"a":1},{"a":2}]'), []); });
test('repair', () => {
  assert.deepEqual(fixed("{'a': 'it\\'s', b: 2, }"), { a: "it's", b: 2 });
  assert.deepEqual(fixed('{"url": "https://json.best/a?b=1", "t": "don\'t"}'), { url: 'https://json.best/a?b=1', t: "don't" });
  assert.deepEqual(fixed("{'ok': True, 'no': False, 'x': None, 't': (1, 2)}"), { ok: true, no: false, x: null, t: [1, 2] });
  assert.deepEqual(fixed('Sure! Here is your JSON:\n```json\n{"a": 1, // one\n "b": [1, 2,],}\n```\nHope it helps'), { a: 1, b: [1, 2] });
  assert.deepEqual(fixed('Here it is: {"a":1} Enjoy'), { a: 1 });
  assert.deepEqual(fixed('{"a": [1, 2, {"b": "cut of'), { a: [1, 2, { b: 'cut of' }] });
  assert.deepEqual(fixed('{"a": 1 "b": 2\n"c": 3}'), { a: 1, b: 2, c: 3 });
  assert.deepEqual(fixed('{"a": "he said "hi" to me", "b": 1}'), { a: 'he said "hi" to me', b: 1 });
  assert.deepEqual(fixed('{"a":1}\n{"a":2}\n'), [{ a: 1 }, { a: 2 }]);
  assert.deepEqual(fixed('{\u201ca\u201d: \u201cb\u201d}'), { a: 'b' });
  assert.deepEqual(fixed('{"a": .5, "b": +3, "c": NaN, "zip": 00123}'), { a: .5, b: 3, c: null, zip: '00123' });
  assert.deepEqual(fixed('/* x */ [1, , 2] '), [1, 2]);
});
test('table and csv', () => {
  const d = { meta: 1, items: [{ id: 1, a: { b: 'x,y' }, tags: ['p', 'q'] }, { id: 2, n: 'say "hi"' }] }, t = table(d);
  assert.equal(t.path, 'items'); assert.deepEqual(t.cols, ['id', 'a.b', 'tags', 'n']);
  assert.equal(csv(d), 'id,a.b,tags,n\r\n1,"x,y",p; q,\r\n2,,,"say ""hi"""\r\n');
  assert.equal(csv([{ a: '=1+1', b: -5, c: '-7' }]), "a,b,c\r\n'=1+1,-5,-7\r\n");
  assert.deepEqual(table([1, 'a', null]).rows, [{ value: 1 }, { value: 'a' }, { value: null }]);
});
test('diff', () => { assert.deepEqual(diff({ a: 1, b: [1, 2], 'x y': 0 }, { a: 2, b: [1], c: null, 'x y': 0 }).map(d => d.type + ' ' + d.path), ['changed $.a', 'removed $.b[1]', 'added $.c']); assert.equal(diff({ a: 1, b: 2 }, { b: 2, a: 1 }).length, 0); assert.equal(diff([], {}).length, 1); });
test('stats, series, places', () => {
  const s = stats({ a: [1, null, 'x'] }, '{ "a": [1, null, "x"] }'); assert.deepEqual([s.objects, s.lists, s.depth, s.small], [1, 1, 3, 18]);
  assert.deepEqual(series([{ id: 1, name: 'A', p: 5 }, { id: 2, name: 'B', p: 7 }]), { labels: ['A', 'B'], sets: [{ name: 'p', values: [5, 7] }] }); assert.equal(series({ a: 'x' }), null);
  assert.equal(places([{ lat: 0, lng: 0, name: 'Null Island' }, { latitude: '3.1', longitude: '101.7' }, { lat: 200, lng: 1 }]).length, 2);
});
test('xlsx is written for the Excel check', () => { fs.writeFileSync(new URL('./out.xlsx', import.meta.url), xlsx([{ id: 1, name: 'Zoë & <Co>', ok: true, a: { b: 2.5 } }, { id: 2, name: '=1+1', ok: false }, ...Array.from({ length: 200 }, (_, i) => ({ id: i }))])); });
