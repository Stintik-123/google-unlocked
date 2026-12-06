import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SNAPSHOT_PATH = join(root, 'data', 'notice-cache.json');
const MAX_NOTICES = 2000;
const MAX_WORKS = 20;
const MAX_URLS = 50;
const MAX_DOMAINS = 50;
const DOMAIN_RE = /^(\*\.)?[\p{L}\p{N}]([\p{L}\p{N}-]*[\p{L}\p{N}])?(\.[\p{L}\p{N}]([\p{L}\p{N}-]*[\p{L}\p{N}])?)+$/u;

function isValidDomain(d) {
  return typeof d === 'string' && d.length <= 253 && DOMAIN_RE.test(d);
}

function sanitizeWork(w) {
  if (!w || typeof w !== 'object') return null;
  const urls = [];
  for (const raw of Array.isArray(w.infringing_urls) ? w.infringing_urls.slice(0, MAX_URLS) : []) {
    if (typeof raw !== 'string') continue;
    try {
      const u = new URL(raw.trim());
      if (u.protocol !== 'http:' && u.protocol !== 'https:') continue;
      u.hash = '';
      if (!isValidDomain(u.hostname.toLowerCase())) continue;
      if (!urls.includes(u.href)) urls.push(u.href);
    } catch (e) {}
    if (urls.length >= MAX_URLS) break;
  }
  const domains = [];
  for (const d of Array.isArray(w.domains) ? w.domains.slice(0, MAX_DOMAINS) : []) {
    const domain = d && typeof d.domain === 'string' ? d.domain.toLowerCase() : '';
    if (!isValidDomain(domain)) continue;
    const count = parseInt(d.count, 10);
    domains.push({ domain, count: Number.isFinite(count) ? Math.max(1, Math.min(10000, count)) : 1 });
    if (domains.length >= MAX_DOMAINS) break;
  }
  if (!urls.length && !domains.length) return null;
  const description = String(w.description || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  return { description, infringing_urls: urls, domains };
}

export function sanitizeShare(body) {
  let parsed = body;
  if (typeof body === 'string') {
    const m = /```json\s*([\s\S]*?)```/.exec(body);
    try {
      parsed = JSON.parse(m ? m[1] : body);
    } catch (e) {
      return { notices: {} };
    }
  }
  const notices = parsed && typeof parsed.notices === 'object' && parsed.notices ? parsed.notices : {};
  const out = {};
  for (const [id, entry] of Object.entries(notices).slice(0, 50)) {
    if (!/^\d+$/.test(id) || !entry || !Array.isArray(entry.works)) continue;
    const works = entry.works.slice(0, MAX_WORKS).map(sanitizeWork).filter(Boolean);
    if (works.length) out[id] = { works };
  }
  return { notices: out };
}

export function mergeSnapshot(existing, incoming, today, maxNotices = MAX_NOTICES) {
  const base = existing && typeof existing.notices === 'object' && existing.notices ? existing.notices : {};
  const merged = { ...base };
  for (const [id, entry] of Object.entries(incoming.notices || {})) {
    merged[id] = { added: today, ...merged[id], ...entry, added: merged[id] && merged[id].added ? merged[id].added : today };
  }
  const ids = Object.keys(merged);
  if (ids.length > maxNotices) {
    ids.sort((a, b) => String(merged[a].added || '').localeCompare(String(merged[b].added || '')));
    for (const id of ids.slice(0, ids.length - maxNotices)) delete merged[id];
  }
  return { updated: today, notices: merged };
}

async function github(path, options) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not set');
  const res = await fetch('https://api.github.com' + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'google-unlocked-aggregator',
      'Content-Type': 'application/json',
      ...(options && options.headers ? options.headers : {}),
    },
  });
  if (!res.ok) throw new Error('GitHub API ' + path + ' -> HTTP ' + res.status);
  return res.json();
}

async function closeIssue(repo, num, message) {
  await github(`/repos/${repo}/issues/${num}/comments`, { method: 'POST', body: JSON.stringify({ body: message }) });
  await github(`/repos/${repo}/issues/${num}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed' }) });
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) throw new Error('GITHUB_REPOSITORY is not set');
  const existing = JSON.parse(readFileSync(SNAPSHOT_PATH, 'utf8'));
  const issues = await github(`/repos/${repo}/issues?labels=cache-share&state=open&per_page=50`);
  const today = new Date().toISOString().slice(0, 10);
  let mergedAny = false;
  for (const issue of issues) {
    if (Array.isArray(issue.labels) && issue.labels.some((l) => l.name === 'cache-processed')) continue;
    const { notices } = sanitizeShare(issue.body || '');
    if (!Object.keys(notices).length) {
      await closeIssue(repo, issue.number, 'В теле issue не найдено подходящего JSON-блока `notices` — снапшот не изменён.');
      continue;
    }
    const merged = mergeSnapshot(existing, { notices }, today);
    existing.notices = merged.notices;
    existing.updated = today;
    mergedAny = true;
    await closeIssue(repo, issue.number, `Добавлено в снапшот: ${Object.keys(notices).length} жалоб(ы). Спасибо!`);
  }
  if (mergedAny) {
    writeFileSync(SNAPSHOT_PATH, JSON.stringify(existing, null, 2) + '\n');
  }
  console.log(`merged from ${issues.length} issue(s), notices total: ${Object.keys(existing.notices).length}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => {
    console.error(String((e && e.message) || e));
    process.exit(1);
  });
}
