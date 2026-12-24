import assert from 'node:assert/strict';
import { startCompanionTabs } from '../public/ai-startup.js';
const values = new Map();
const store = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
const calls = [];
const first = {};
const result = startCompanionTabs({ open: (url, target) => { calls.push([url, target]); return calls.length === 2 ? null : first; } }, store);
assert.equal(calls.length, 3);
assert.deepEqual(result.blocked, ['song']);
assert.equal(first.opener, null);
assert.equal(startCompanionTabs({open() { throw Error('should not reopen'); }}, store).attempted, false);
assert.deepEqual(startCompanionTabs({open() { throw Error('blocked'); }}, null).blocked, ['image', 'song', 'video']);
for (const [url, target] of calls) { assert.equal(new URL(url).protocol, 'https:'); assert.equal(target, '_blank'); }
console.log('AI startup checks passed');
