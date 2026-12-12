const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const dist = path.join(root, 'dist');
// The build writes dist/ and it is gitignored, so its checks only run after npm run build:artifacts.
const hasDist = fs.existsSync(path.join(dist, 'firefox', 'manifest.json'));
const skipNoDist = (t) => t.skip('dist/ is missing: run npm run build:artifacts first');

const pkg = JSON.parse(read('package.json'));
const template = JSON.parse(read('extension/manifest.template.json'));
const header = read('userscript/header.js');
const UPDATE_LINK_BASE = 'https://github.com/Stintik-123/google-unlocked/releases/latest/download';

test('versions agree everywhere: package.json, manifest template, userscript header', () => {
  assert.strictEqual(template.version, pkg.version);
  assert.strictEqual(/@version\s+(\S+)/.exec(header)[1], pkg.version);
});

test('manifest template: valid mv3 manifest with the self-distributed add-on id', () => {
  assert.strictEqual(template.manifest_version, 3);
  assert.strictEqual(template.browser_specific_settings.gecko.id, 'google-unlocked@stintik');
});

test('manifest template: permissions are minimal, content scripts are present', () => {
  const allowed = ['storage', 'scripting', 'nativeMessaging'];
  for (const permission of template.permissions) {
    assert.ok(allowed.includes(permission), `unexpected permission: ${permission}`);
  }
  assert.ok(Array.isArray(template.content_scripts) && template.content_scripts.length > 0, 'content_scripts are missing');
  assert.ok(template.content_scripts.every((s) => Array.isArray(s.matches) || typeof s.matches === 'string'));
});

test('built manifest matches the template and package.json', (t) => {
  if (!hasDist) return skipNoDist(t);
  for (const target of ['chrome', 'firefox', 'firefox-selfdist']) {
    const built = JSON.parse(read(`dist/${target}/manifest.json`));
    assert.strictEqual(built.version, pkg.version, `${target}: version mismatch`);
    assert.strictEqual(built.manifest_version, 3, `${target}: not mv3`);
    if (target !== 'chrome') {
      assert.strictEqual(built.browser_specific_settings.gecko.id, 'google-unlocked@stintik', `${target}: wrong add-on id`);
    }
  }
});

test('update manifest: version and update_link point at the release xpi', (t) => {
  if (!hasDist) return skipNoDist(t);
  const updates = JSON.parse(read('dist/updates.json'));
  const id = template.browser_specific_settings.gecko.id;
  const [update] = updates.addons[id].updates;
  assert.strictEqual(update.version, pkg.version);
  assert.strictEqual(update.update_link, `${UPDATE_LINK_BASE}/google-unlocked-${pkg.version}.xpi`);
  assert.strictEqual(Object.keys(updates.addons).length, 1, 'update manifest lists an unexpected add-on');
});

test('self-distributed archives are named google-unlocked-<version>.<ext>', (t) => {
  if (!hasDist) return skipNoDist(t);
  assert.ok(fs.existsSync(path.join(dist, `google-unlocked-${pkg.version}.xpi`)), 'xpi has an unexpected name');
  assert.ok(fs.existsSync(path.join(dist, `google-unlocked-${pkg.version}-chrome.zip`)), 'chrome zip has an unexpected name');
});

test('the AMO xpi has no update_url, the self-distributed one does', async (t) => {
  if (!hasDist) return skipNoDist(t);
  const { SELF_UPDATE_URL } = await import('../build-lib.mjs');
  const amo = JSON.parse(read(`dist/firefox/manifest.json`));
  assert.strictEqual(amo.browser_specific_settings.gecko.update_url, undefined);
  const self = JSON.parse(read(`dist/firefox-selfdist/manifest.json`));
  assert.strictEqual(self.browser_specific_settings.gecko.update_url, SELF_UPDATE_URL);
  assert.ok(fs.existsSync(path.join(dist, `google-unlocked-${pkg.version}-amo.xpi`)), 'amo xpi has an unexpected name');
});
