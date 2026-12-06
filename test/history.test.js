const test = require('node:test');
const assert = require('node:assert');
const core = require('../src/core.js');

test('history: an entry counts notices, loads and domains', () => {
  const results = new Map([
    ['1', { works: [{ description: 'a', domains: [{ domain: 'a.example', count: 2 }, { domain: 'b.example', count: 1 }] }] }],
    ['2', { works: [], unavailable: true }],
  ]);
  const entry = core.buildHistoryEntry('test query', ['1', '2'], results, new Set(['2']), new Map(), 1000);
  assert.deepStrictEqual(entry, { q: 'test query', t: 1000, notices: 2, loaded: 1, unavailable: 1, failed: 0, domains: 2 });
});

test('history: the same query updates in place', () => {
  let list = core.appendHistory([], { q: 'a', t: 1000 }, 1000);
  list = core.appendHistory(list, { q: 'b', t: 1001 }, 1001);
  list = core.appendHistory(list, { q: 'a', t: 1002 }, 1002);
  assert.deepStrictEqual(list.map((e) => e.q), ['a', 'b']);
  assert.strictEqual(list[0].t, 1002);
});

test('history: expired entries are dropped and the list is capped', () => {
  const ttl = 90 * 24 * 60 * 60 * 1000;
  const kept = core.appendHistory([{ q: 'old', t: 0 }, { q: 'fresh', t: ttl - 10 }], { q: 'new', t: ttl + 1 }, ttl + 1);
  assert.deepStrictEqual(kept.map((e) => e.q), ['fresh', 'new']);
  let list = [];
  for (let i = 0; i < core.HISTORY_LIMIT + 20; i++) list = core.appendHistory(list, { q: 'q' + i, t: 1000 }, 1000);
  assert.strictEqual(list.length, core.HISTORY_LIMIT);
  assert.strictEqual(list[list.length - 1].q, 'q' + (core.HISTORY_LIMIT + 19));
  assert.deepStrictEqual(core.appendHistory('garbage', { q: 'a', t: 1 }, 1), [{ q: 'a', t: 1 }]);
});

test('versions: a newer release is detected, garbage and equal versions are not', () => {
  assert.strictEqual(core.isNewerVersion('2.6.0', '2.5.0'), true);
  assert.strictEqual(core.isNewerVersion('v2.5.1', '2.5.0'), true);
  assert.strictEqual(core.isNewerVersion('2.6', '2.5.9'), true);
  assert.strictEqual(core.isNewerVersion('2.5.0', '2.5.0'), false);
  assert.strictEqual(core.isNewerVersion('2.4.9', '2.5.0'), false);
  assert.strictEqual(core.isNewerVersion('2.5', '2.5.0'), false);
  assert.strictEqual(core.isNewerVersion('', '2.5.0'), false);
  assert.strictEqual(core.isNewerVersion('2.6.0', ''), false);
  assert.strictEqual(core.isNewerVersion('beta', '2.5.0'), false);
});
