const api = globalThis.browser ?? chrome;
if (typeof importScripts === "function") importScripts("core.js", "captcha-background.js");
const GU = globalThis.GoogleUnlocked;

const LUMEN = 'https://lumendatabase.org/';
const SNAPSHOT_URL = 'https://raw.githubusercontent.com/Stintik-123/google-unlocked/main/data/notice-cache.json';
const SNAPSHOT_TTL_MS = 12 * 3600000;
const OWNED_KEY = 'ownedLumenTab';
const STARTUP_CLEANUP_MS = 60000;
let startupActive = false;
let startupTimer = null;
const freshTabs = new Set();

let memState = {};
const sess = api.storage && api.storage.session;
async function loadState() {
  if (!sess) return memState;
  const o = await sess.get('state');
  return o.state || {};
}
async function saveState(s) {
  if (!sess) memState = s;
  else await sess.set({ state: s });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isCaptchaUrl = (u) => /\/captcha_gateway/i.test(u || '');
const isAnubisTitle = (t) => /not a bot/i.test(t || '');

async function getTab(id) {
  try {
    return await api.tabs.get(id);
  } catch (e) {
    return null;
  }
}

async function tabTitle(tabId) {
  try {
    const [r] = await api.scripting.executeScript({ target: { tabId }, func: () => document.title });
    return r && r.result;
  } catch (e) {
    console.warn('[Google Unlocked] title probe failed on tab', tabId, String((e && e.message) || e));
    return '';
  }
}

const titleOf = (html) => ((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '');

const HOUR_MS = 3600000;

async function getBudget(key) {
  const o = await api.storage.local.get(key);
  return o[key] || { stamps: [], blockedUntil: 0 };
}

function freshStamps(b, now) {
  return b.stamps.filter((t) => t > now - HOUR_MS);
}

async function reserve(key, limits) {
  for (;;) {
    const b = await getBudget(key);
    const now = Date.now();
    b.stamps = freshStamps(b, now);
    const v = GU.budgetCheck(b.stamps, now, b.blockedUntil, limits);
    if (v.ok) {
      b.stamps.push(now);
      await api.storage.local.set({ [key]: b });
      return v;
    }
    if (v.limited === 'minute' && v.resumeAt - now <= 25000) {
      await sleep(v.resumeAt - now);
      continue;
    }
    return v;
  }
}

async function recordStamp(key) {
  const b = await getBudget(key);
  const now = Date.now();
  b.stamps = freshStamps(b, now);
  b.stamps.push(now);
  await api.storage.local.set({ [key]: b });
}

async function blockUntilNextHour() {
  const b = await getBudget('lumenBudget');
  b.blockedUntil = GU.nextHourStart(Date.now());
  await api.storage.local.set({ lumenBudget: b });
  return { limited: 'hour', resumeAt: b.blockedUntil };
}

async function addWaiter(lumenTabId, sender) {
  const state = await loadState();
  if (!state.waiting || state.waiting.lumenTabId !== lumenTabId) state.waiting = { lumenTabId, requesters: [] };
  if (sender && sender.tab) {
    state.waiting.requesters = state.waiting.requesters.filter((r) => r.tabId !== sender.tab.id);
    state.waiting.requesters.push({ tabId: sender.tab.id, windowId: sender.tab.windowId });
  }
  await saveState(state);
}

let snapshotPending = null;

async function fetchSnapshot() {
  const res = await fetch(SNAPSHOT_URL, { credentials: 'omit', cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  const notices = data && typeof data.notices === 'object' && data.notices ? data.notices : {};
  await api.storage.local.set({ guSnapshot: { t: Date.now(), notices } });
  return notices;
}

async function getSnapshot() {
  const o = await api.storage.local.get('guSnapshot');
  const s = o.guSnapshot;
  if (s && s.t && Date.now() - s.t < SNAPSHOT_TTL_MS && s.notices) return s.notices;
  if (!snapshotPending) {
    snapshotPending = fetchSnapshot().finally(() => {
      setTimeout(() => { snapshotPending = null; }, 1000);
    });
  }
  try {
    return await snapshotPending;
  } catch (e) {
    console.warn('[Google Unlocked] snapshot', String((e && e.message) || e));
    return {};
  }
}

async function loadViaToken(id, token) {
  const v = await reserve('tokenBudget', GU.LIMITS_TOKEN);
  if (v.limited) return v;
  const res = await fetch(LUMEN + 'notices/' + id + '.json', {
    credentials: 'omit',
    headers: { 'X-Authentication-Token': token, Accept: 'application/json' },
  });
  if (res.status === 401 || res.status === 403) return { rejected: true };
  if (res.status === 429) return { limited: 'minute', resumeAt: (Math.floor(Date.now() / 60000) + 1) * 60000 + 2000 };
  if (!res.ok) return { status: res.status, url: res.url, html: '' };
  return { status: 200, url: res.url, json: await res.json() };
}

async function loadViaDirect(id) {
  const v = await reserve('lumenBudget');
  if (v.limited) return v;
  let res;
  try {
    res = await fetch(LUMEN + 'notices/' + id, {
      credentials: 'include',
      headers: { Accept: 'text/html' },
    });
  } catch (e) {
    return { status: 0, url: LUMEN + 'notices/' + id, html: '' };
  }
  if (res.status === 429) return blockUntilNextHour();
  return { status: res.status, url: res.url || LUMEN + 'notices/' + id, html: await res.text() };
}

async function loadNotice(id) {
  const cfg = await api.storage.local.get(['lumenToken', 'tokenRejected']);
  const token = (cfg.lumenToken || '').trim();
  if (token && !cfg.tokenRejected) {
    const r = await loadViaToken(id, token);
    if (!r.rejected) return r;
    await api.storage.local.set({ tokenRejected: true });
  }
  const snapshot = await getSnapshot();
  if (snapshot[id]) {
    return { status: 200, url: LUMEN + 'notices/' + id, json: { works: snapshot[id].works || [] } };
  }
  const r = await loadViaDirect(id);
  if (token) r.tokenRejected = true;
  return r;
}

let chain = Promise.resolve();
let closeTimer = null;
const IDLE_CLOSE_MS = 20000;

function enqueue(id) {
  const job = chain.then(() => loadNotice(id));
  job.catch((e) => console.warn('[Google Unlocked] notice', id, String((e && e.message) || e)));
  chain = job.catch(() => {});
  job.finally(scheduleClose).catch(() => {});
  return job;
}

function scheduleClose() {
  clearTimeout(closeTimer);
  closeTimer = setTimeout(maybeClose, IDLE_CLOSE_MS);
}

async function maybeClose() {
  const state = await loadState();
  if (!state.ownedTabId) return;
  const tab = await getTab(state.ownedTabId);
  if (!tab) {
    delete state.ownedTabId;
    await saveState(state);
    await api.storage.local.remove(OWNED_KEY);
    return;
  }
  if (tab.active || isCaptchaUrl(tab.url) || (state.waiting && state.waiting.lumenTabId === tab.id)) {
    scheduleClose();
    return;
  }
  delete state.ownedTabId;
  await saveState(state);
  try {
    await api.tabs.remove(tab.id);
  } catch (e) { /* already gone */ }
  await api.storage.local.remove(OWNED_KEY);
}

async function focusTab(tabId, windowId) {
  const tab = await getTab(tabId);
  if (!tab) return false;
  await api.tabs.update(tabId, { active: true });
  if (api.windows) await api.windows.update(windowId !== undefined ? windowId : tab.windowId, { focused: true });
  return true;
}

async function openLumen(sender) {
  const state = await loadState();
  let tabId = state.waiting && state.waiting.lumenTabId;
  if (tabId != null && !(await getTab(tabId))) tabId = null;
  if (tabId == null) {
    const tabs = await api.tabs.query({ url: LUMEN + '*' });
    if (tabs.length) tabId = tabs[0].id;
  }
  if (tabId == null) {
    const props = { url: LUMEN + 'pages/about', active: true };
    if (sender && sender.tab) {
      props.windowId = sender.tab.windowId;
      props.index = sender.tab.index + 1;
    }
    const tab = await api.tabs.create(props);
    tabId = tab.id;
    state.ownedTabId = tabId;
    freshTabs.add(tabId);
    await api.storage.local.set({ [OWNED_KEY]: Date.now() });
  }
  await addWaiter(tabId, sender);
  await saveState(state);
  return { ok: await focusTab(tabId, sender && sender.tab && sender.tab.windowId) };
}

async function onLumenTabUpdated(tabId, info, tab) {
  if (info.status !== 'complete') return;
  const state = await loadState();
  const w = state.waiting;
  if (!w || w.lumenTabId !== tabId || isCaptchaUrl(tab.url)) return;
  if (isAnubisTitle(await tabTitle(tabId))) return;
  delete state.waiting;
  await saveState(state);
  if (/^\/(notices|search)/.test(new URL(tab.url).pathname)) await recordStamp('lumenBudget');
  const last = w.requesters[w.requesters.length - 1];
  if (last) await focusTab(last.tabId, last.windowId).catch(() => {});
  for (const r of w.requesters) {
    api.tabs.sendMessage(r.tabId, { type: 'lumenReady' }).catch(() => {});
  }
  scheduleClose();
}

async function closeRestoredTabs() {
  if (!startupActive) return;
  const o = await api.storage.local.get(OWNED_KEY);
  if (!o[OWNED_KEY]) return;
  const state = await loadState();
  const tabs = await api.tabs.query({ url: LUMEN + '*' });
  let closed = false;
  for (const tab of tabs) {
    if (tab.id == null || freshTabs.has(tab.id) || tab.id === state.ownedTabId) continue;
    try {
      await api.tabs.remove(tab.id);
      closed = true;
    } catch (e) { /* already gone */ }
  }
  return closed;
}

let cleanupTimer = null;

function scheduleCleanup() {
  if (!startupActive || cleanupTimer) return;
  cleanupTimer = setTimeout(() => {
    cleanupTimer = null;
    closeRestoredTabs().catch(() => {});
  }, 300);
}

function armStartupCleanup() {
  startupActive = true;
  clearTimeout(startupTimer);
  startupTimer = setTimeout(() => {
    startupActive = false;
    freshTabs.clear();
    api.storage.local.remove(OWNED_KEY).catch(() => {});
  }, STARTUP_CLEANUP_MS);
  closeRestoredTabs().catch(() => {});
}

if (api.runtime.onStartup) api.runtime.onStartup.addListener(armStartupCleanup);

api.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.url || info.status === 'complete') scheduleCleanup();
  onLumenTabUpdated(tabId, info, tab).catch(() => {});
});

api.tabs.onRemoved.addListener(async (tabId) => {
  const state = await loadState();
  let changed = false;
  if (state.ownedTabId === tabId) {
    delete state.ownedTabId;
    changed = true;
  }
  if (state.waiting && state.waiting.lumenTabId === tabId) {
    delete state.waiting;
    changed = true;
  }
  if (changed) await saveState(state);
  freshTabs.delete(tabId);
  if (!state.ownedTabId) await api.storage.local.remove(OWNED_KEY);
});

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return false;
  if (msg.type === 'openLumen') {
    openLumen(sender).then(sendResponse, (e) => sendResponse({ error: String((e && e.message) || e) }));
    return true;
  }
  if (msg.type !== 'fetchNotice') return false;
  if (typeof msg.id !== 'string' || !/^\d+$/.test(msg.id)) {
    sendResponse({ error: 'bad id' });
    return false;
  }
  enqueue(msg.id).then(sendResponse, (e) => sendResponse({ error: String((e && e.message) || e) }));
  return true;
});
