const test = require('node:test');
const assert = require('node:assert');
const core = require('../src/core.js');

test('buildEngineSearchUrl: bing, duckduckgo, yandex, unknown, empty', () => {
  assert.strictEqual(core.buildEngineSearchUrl('bing', 'wick 4'), 'https://www.bing.com/search?q=wick%204');
  assert.strictEqual(core.buildEngineSearchUrl('duckduckgo', 'wick'), 'https://duckduckgo.com/?q=wick');
  assert.strictEqual(core.buildEngineSearchUrl('yandex', 'wick'), 'https://yandex.ru/search/?text=wick');
  assert.strictEqual(core.buildEngineSearchUrl('askjeeves', 'wick'), null);
  assert.strictEqual(core.buildEngineSearchUrl('bing', '   '), null);
  assert.strictEqual(core.buildEngineSearchUrl('bing', ''), null);
});

test('buildSharePayload: urls become infringing_urls, count-only stay domains, unavailable skipped', () => {
  const entries = [
    ['111', { works: [{ description: 'D', domains: [{ domain: 'a.com', count: 3, urls: ['https://a.com/x'] }, { domain: 'b.com', count: 2 }] }] }],
    ['222', { works: [{ description: '', domains: [{ domain: 'c.com', count: 1 }] }] }],
    ['333', { works: [], unavailable: true }],
    ['444', null],
  ];
  const payload = core.buildSharePayload(entries);
  assert.deepStrictEqual(Object.keys(payload.notices), ['111', '222']);
  assert.deepStrictEqual(payload.notices['111'].works[0], {
    description: 'D',
    infringing_urls: ['https://a.com/x'],
    domains: [{ domain: 'b.com', count: 2 }],
  });
  assert.deepStrictEqual(payload.notices['222'].works[0].infringing_urls, []);
});

test('buildSharePayload: notice cap 20', () => {
  const entries = Array.from({ length: 30 }, (_, i) => [String(1000 + i), { works: [{ description: 'x', domains: [{ domain: 'd.com', count: 1 }] }] }]);
  const payload = core.buildSharePayload(entries);
  assert.strictEqual(Object.keys(payload.notices).length, 20);
});

test('parseSnapshotJson: urls counted and listed, count-only merged without double counting', () => {
  const out = core.parseSnapshotJson({
    notices: {
      '86034604': {
        works: [
          {
            description: 'Some release',
            infringing_urls: ['https://kinozal.tv/a', 'https://kinozal.tv/b', 'not a url'],
            domains: [{ domain: 'kinozal.tv', count: 99 }, { domain: 'nnmclub.to', count: 4 }],
          },
        ],
      },
      bad: { works: [{ domains: [{ domain: 'x.com', count: 1 }] }] },
      '777': { works: [] },
    },
  });
  const works = out['86034604'].works;
  assert.strictEqual(works.length, 1);
  const kinozal = works[0].domains.find((d) => d.domain === 'kinozal.tv');
  assert.deepStrictEqual(kinozal, { domain: 'kinozal.tv', count: 2, urls: ['https://kinozal.tv/a', 'https://kinozal.tv/b'] });
  const nnm = works[0].domains.find((d) => d.domain === 'nnmclub.to');
  assert.deepStrictEqual(nnm, { domain: 'nnmclub.to', count: 4, urls: [] });
  assert.strictEqual(out.bad, undefined);
  assert.strictEqual(out['777'], undefined);
});

test('parseSnapshotJson: garbage tolerated', () => {
  assert.deepStrictEqual(core.parseSnapshotJson(null), {});
  assert.deepStrictEqual(core.parseSnapshotJson({}), {});
  assert.deepStrictEqual(core.parseSnapshotJson({ notices: { '1': null } }), {});
});
