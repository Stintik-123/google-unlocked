const fetchNotice = (id) =>
  new Promise((resolve, reject) => {
    GM_xmlhttpRequest({
      method: 'GET',
      url: 'https://lumendatabase.org/notices/' + id,
      anonymous: false,
      onload: (r) => resolve({ status: r.status, url: r.finalUrl || 'https://lumendatabase.org/notices/' + id, html: r.responseText }),
      onerror: () => reject(new Error('network error')),
      ontimeout: () => reject(new Error('timeout')),
    });
  });

const storage = {
  async get(key) {
    return GM_getValue(key, undefined);
  },
  async set(key, val) {
    GM_setValue(key, val);
  },
};

async function loadSettings() {
  const { readSettings } = globalThis.GoogleUnlocked;
  try {
    const stored = {};
    for (const key of ['userTrusted', 'userDisputed', 'userMalware', 'hideUnsafe', 'lang']) stored[key] = await storage.get(key);
    return readSettings(stored);
  } catch (e) {
    // Broken storage must not cost the user the whole block.
    console.warn('[Google Unlocked] settings', e);
    return readSettings();
  }
}

const { HISTORY_KEY, isNewerVersion } = globalThis.GoogleUnlocked;

const UPDATE_URL = 'https://raw.githubusercontent.com/Stintik-123/google-unlocked/main/package.json';
const UPDATE_TTL_MS = 24 * 60 * 60 * 1000;
const currentVersion = (typeof GM_info !== 'undefined' && GM_info && GM_info.script && GM_info.script.version) || '';

function fetchLatestVersion() {
  return new Promise((resolve) => {
    try {
      GM_xmlhttpRequest({
        method: 'GET',
        url: UPDATE_URL,
        timeout: 15000,
        onload: (r) => {
          try { resolve(String(JSON.parse(r.responseText).version || '').trim()); } catch (e) { resolve(''); }
        },
        onerror: () => resolve(''),
        ontimeout: () => resolve(''),
      });
    } catch (e) {
      resolve('');
    }
  });
}

function announceUpdate(latest) {
  try { console.info('[Google Unlocked] new version available: ' + latest); } catch (e) {}
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('⬇ Google Unlocked ' + latest + ' — open the release', () => {
      window.open('https://github.com/Stintik-123/google-unlocked/releases/latest', '_blank', 'noopener,noreferrer');
    });
  }
}

async function checkUpdate(force) {
  if (!currentVersion) return;
  let cached = null;
  try { cached = await storage.get('gu:update'); } catch (e) {}
  if (!force && cached && typeof cached === 'object' && cached.latest && Date.now() - cached.t < UPDATE_TTL_MS) {
    if (isNewerVersion(cached.latest, currentVersion)) announceUpdate(cached.latest);
    return;
  }
  const latest = await fetchLatestVersion();
  if (!latest) return;
  try { await storage.set('gu:update', { latest, t: Date.now() }); } catch (e) {}
  if (isNewerVersion(latest, currentVersion)) announceUpdate(latest);
}

loadSettings().then(({ trust, hideUnsafe, language }) => {
  globalThis.GoogleUnlocked.run({ document, location, fetchNotice, storage, trust, hideUnsafe, language });
  checkUpdate(false).catch(() => {});

  // There is no settings page in a userscript, so the options live in the manager's menu.
  if (typeof GM_registerMenuCommand !== 'function') return;
  const names = { auto: 'Авто / Auto', ru: 'Русский', uk: 'Українська', en: 'English', es: 'Español', de: 'Deutsch', fr: 'Français', pt: 'Português' };
  for (const code of Object.keys(names)) {
    GM_registerMenuCommand((code === (language || 'auto') ? '✓ ' : '') + 'Language / Мова / Язык: ' + names[code], async () => {
      await storage.set('lang', code);
      location.reload();
    });
  }
  GM_registerMenuCommand('Hide disputed and malware sites / Скрывать спорные и вредоносные: ' + (hideUnsafe ? 'ON' : 'OFF'), async () => {
    await storage.set('hideUnsafe', !hideUnsafe);
    location.reload();
  });
  GM_registerMenuCommand('Export check history (JSON) / Экспорт журнала проверок', async () => {
    try {
      const list = await storage.get(HISTORY_KEY);
      GM_setClipboard(JSON.stringify({ source: 'google-unlocked', exported: new Date().toISOString(), history: Array.isArray(list) ? list : [] }, null, 2));
    } catch (e) {}
  });
  GM_registerMenuCommand('Check for updates / Проверить обновления', () => {
    checkUpdate(true).catch(() => {});
  });
});
