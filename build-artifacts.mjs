// Packs the builds into distributable archives.
// The Firefox .xpi is a plain ZIP with manifest.json at the root; the Chrome build is a ZIP
// that gets extracted and loaded unpacked. The archive is written by hand so the build
// needs no extra dependencies.
import { readFileSync, writeFileSync, readdirSync, statSync, cpSync, rmSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildZip, withUpdateUrl, updateManifest, SELF_UPDATE_URL, UPDATE_LINK_BASE } from './build-lib.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const p = (...a) => join(root, ...a);

const pkg = JSON.parse(readFileSync(p('package.json'), 'utf8'));
const firefoxManifest = JSON.parse(readFileSync(p('dist/firefox/manifest.json'), 'utf8'));
const addonId = firefoxManifest.browser_specific_settings.gecko.id;
const selfDir = p('dist/firefox-selfdist');

rmSync(selfDir, { recursive: true, force: true });
cpSync(p('dist/firefox'), selfDir, { recursive: true });
writeFileSync(join(selfDir, 'manifest.json'), JSON.stringify(withUpdateUrl(firefoxManifest, SELF_UPDATE_URL), null, 2) + '\n');
writeFileSync(
  p('dist/updates.json'),
  JSON.stringify(updateManifest(addonId, pkg.version, `${UPDATE_LINK_BASE}/google-unlocked-${pkg.version}.xpi`), null, 2) + '\n'
);

function collect(dir, base = '') {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = base ? base + '/' + name : name;
    if (statSync(full).isDirectory()) out.push(...collect(full, rel));
    else out.push({ name: rel, data: readFileSync(full) });
  }
  return out;
}

function pack(srcDir, outFile) {
  const entries = collect(srcDir);
  const zip = buildZip(entries);
  writeFileSync(outFile, zip);
  console.log(`${relative(root, outFile)} (${entries.length} files, ${zip.length} bytes)`);
}

pack(selfDir, p('dist', `google-unlocked-${pkg.version}.xpi`));
// The AMO build is the plain Firefox one: Mozilla hosts updates there, so it must carry no update_url.
pack(p('dist/firefox'), p('dist', `google-unlocked-${pkg.version}-amo.xpi`));
pack(p('dist/chrome'), p('dist', `google-unlocked-${pkg.version}-chrome.zip`));
