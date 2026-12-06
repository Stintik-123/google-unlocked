const test = require('node:test');
const assert = require('node:assert');

test('sanitizeShare: fenced json, validation, caps', async () => {
  const { sanitizeShare } = await import('../scripts/aggregate-cache.mjs');
  const body = 'Take my cache\n```json\n{"source":"google-unlocked","notices":{"111":{"works":[{"description":"D","infringing_urls":["https://a.com/x","ftp://bad","https://localhost/y"],"domains":[{"domain":"b.com","count":5},{"domain":"nope","count":1}]}]}}}\n```\n';
  const { notices } = sanitizeShare(body);
  const works = notices['111'].works;
  assert.deepStrictEqual(works[0].infringing_urls, ['https://a.com/x']);
  assert.deepStrictEqual(works[0].domains, [{ domain: 'b.com', count: 5 }]);
  assert.deepStrictEqual(sanitizeShare('no json here').notices, {});
  assert.deepStrictEqual(sanitizeShare(null).notices, {});
  const many = Array.from({ length: 60 }, (_, i) => [String(i), { works: [{ domains: [{ domain: 'x.com', count: 1 }] }] }]);
  assert.strictEqual(Object.keys(sanitizeShare({ notices: Object.fromEntries(many) }).notices).length, 50);
});

test('mergeSnapshot: merge, keep oldest added date, cap with pruning', async () => {
  const { mergeSnapshot } = await import('../scripts/aggregate-cache.mjs');
  const existing = { updated: '2026-12-01', notices: { '1': { added: '2026-12-01', works: [{ domains: [{ domain: 'old.com', count: 1 }] }] }, '2': { added: '2026-12-02', works: [] } } };
  const merged = mergeSnapshot(existing, { notices: { '1': { works: [{ domains: [{ domain: 'new.com', count: 2 }] }] }, '3': { works: [{ domains: [{ domain: 'third.com', count: 3 }] }] } } }, '2026-12-06');
  assert.strictEqual(merged.updated, '2026-12-06');
  assert.strictEqual(merged.notices['1'].added, '2026-12-01');
  assert.strictEqual(merged.notices['1'].works[0].domains[0].domain, 'new.com');
  assert.ok(merged.notices['3'].added === '2026-12-06');
  const small = mergeSnapshot({ updated: '', notices: {} }, { notices: { '1': { works: [] }, '2': { works: [] }, '3': { works: [] } } }, '2026-12-06', 2);
  assert.strictEqual(Object.keys(small.notices).length, 2);
});
