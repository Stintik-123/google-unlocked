import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || join(root, 'data');
const UA = 'google-unlocked-trust-base/2.5 (+https://github.com/Stintik-123/google-unlocked)';

const CATEGORIES = ['all_purpose', 'anime', 'books', 'emulators', 'games', 'mobile', 'movies_and_tv', 'music', 'software', 'tools'];
const FMHY_RAW = 'https://raw.githubusercontent.com/Stintik-123/MegaThread/main/scripts/fmhy-links.json';

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

const stripTags = (html) => decodeEntities(String(html || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

function pickDomain(cells) {
  for (const cell of cells) {
    for (const m of cell.matchAll(/https?:\/\/([^"'\s<>]+)/g)) {
      let host = m[1].replace(/\/.*$/, '').toLowerCase();
      if (/(^|\.)(reddit\.com|redd\.it|youtu\.be|youtube\.com|discord\.gg|t\.me|github\.com)$/.test(host)) continue;
      if (host.includes('.')) return host.replace(/^www\./, '');
    }
  }
  for (const cell of cells) {
    const t = cell.toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (/^[\p{L}\p{N}-]+-[\p{L}\p{N}]{2,4}(\.[\p{L}\p{N}-]+)*$/u.test(t) && t.includes('-')) {
      const undashed = t.replace(/-([\p{L}\p{N}]{2,4})$/u, '.$1');
      if (undashed.includes('.')) return undashed.replace(/^www\./, '');
    }
  }
  return '';
}

function parseRows(html) {
  const rows = [];
  for (const tr of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
    if (!cells.length) continue;
    rows.push({ cells: cells.map(stripTags), raw: tr[1] });
  }
  return rows;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
  return res.json();
}

async function fetchWikiPage(cat) {
  const hosts = ['https://old.reddit.com', 'https://www.reddit.com'];
  let lastErr = null;
  for (const host of hosts) {
    try {
      return await fetchJson(`${host}/r/Piracy/wiki/megathread/${cat}.json`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const revisions = {};

  for (const cat of CATEGORIES) {
    const json = await fetchWikiPage(cat);
    const data = json && json.data ? json.data : {};
    if (!data.content_html) throw new Error('wiki page has no content_html: ' + cat);
    if (data.revision_date) revisions[cat] = String(data.revision_date).slice(0, 10);
    const lines = [];
    for (const row of parseRows(data.content_html)) {
      const domain = pickDomain(row.cells);
      if (!domain) continue;
      const title = row.cells.find((c) => c && c !== domain) || '';
      const goat = /goat/i.test(row.cells.join(' ')) ? 'GOAT' : '';
      lines.push([cat, domain, title, goat].join('\t'));
    }
    if (!lines.length) throw new Error('no domains parsed from wiki: ' + cat);
    writeFileSync(join(outDir, `wiki-${cat}.tsv`), lines.join('\n') + '\n');
    console.log(`wiki-${cat}.tsv: ${lines.length} rows`);
  }

  const unsafe = await fetchWikiPage('unsafe-sites');
  const unsafeData = unsafe && unsafe.data ? unsafe.data : {};
  if (!unsafeData.content_html) throw new Error('wiki page has no content_html: unsafe-sites');
  if (unsafeData.revision_date) revisions.unsafe = String(unsafeData.revision_date).slice(0, 10);
  const unsafeLines = [];
  for (const row of parseRows(unsafeData.content_html)) {
    if (row.cells.length < 2) continue;
    unsafeLines.push([...row.cells].join('\t'));
  }
  if (!unsafeLines.length) throw new Error('no rows parsed from unsafe-sites');
  writeFileSync(join(outDir, 'wiki-unsafe-sites-rows.tsv'), unsafeLines.join('\n') + '\n');
  console.log(`wiki-unsafe-sites-rows.tsv: ${unsafeLines.length} rows`);

  const fmhy = await fetchJson(FMHY_RAW);
  if (!fmhy || !Array.isArray(fmhy.items)) throw new Error('fmhy snapshot has no items');
  writeFileSync(join(outDir, 'fmhy-links.json'), JSON.stringify(fmhy, null, 2) + '\n');
  console.log(`fmhy-links.json: ${fmhy.items.length} items`);

  if (Object.keys(revisions).length) {
    writeFileSync(join(outDir, 'revisions.json'), JSON.stringify(revisions, null, 2) + '\n');
  }
}

main().catch((e) => {
  console.error(String((e && e.message) || e));
  process.exit(1);
});
