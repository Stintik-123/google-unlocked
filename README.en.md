# Google Unlocked

[Русская версия](README.md) · English

An extension for Firefox (including Android), Chrome, Edge, Brave, Opera, Vivaldi, Yandex Browser, Helium and Zen. In Google results it shows the domains removed because of DMCA complaints: it reads the links to the Lumen complaints, collects the domains and adds a search link for each site. Results are cached for 30 days.

[![Downloads](https://img.shields.io/github/downloads/Stintik-123/google-unlocked/total?label=downloads&color=4caf50)](https://github.com/Stintik-123/google-unlocked/releases)
[![Version](https://img.shields.io/github/v/release/Stintik-123/google-unlocked?label=version&color=ff9800)](https://github.com/Stintik-123/google-unlocked/releases/latest)
[![Telegram](https://img.shields.io/badge/Telegram-%40magerdev1-26A5E4?logo=telegram&logoColor=white)](https://t.me/magerdev1)

## Install

The official build for Firefox and Firefox for Android is on Mozilla Add-ons: [Google Unlocked on addons.mozilla.org](https://addons.mozilla.org/en/firefox/addon/949da090a9094867b2b3/). The other files are on the [Releases](https://github.com/Stintik-123/google-unlocked/releases) page, where `<version>` is the version number, e.g. `2.4.3`.

| Browser | File | How to install |
| --- | --- | --- |
| Firefox 140+ | [addons.mozilla.org](https://addons.mozilla.org/en/firefox/addon/949da090a9094867b2b3/) | Open the page and click **Add to Firefox**. |
| Firefox for Android 142+ | [addons.mozilla.org](https://addons.mozilla.org/en/firefox/addon/949da090a9094867b2b3/) | Open the page in Firefox on your phone and click **Add to Firefox**. |
| Chrome, Edge, Brave, Opera, Vivaldi, Yandex Browser, Helium | `google-unlocked-<version>-chrome.zip` | Unpack into a permanent folder, enable **Developer mode** on the extensions page and click **Load unpacked**. |
| Zen Browser | the [addons.mozilla.org](https://addons.mozilla.org/en/firefox/addon/949da090a9094867b2b3/) build or `google-unlocked-<version>.xpi` | Open `about:addons` → gear icon → **Install Add-on From File** and pick the `.xpi`. If Zen refuses an unsigned `.xpi`, set `xpinstall.signatures.required` to `false` in `about:config` or install the build from addons.mozilla.org. |
| Firefox Nightly / Developer Edition | `google-unlocked-<version>.xpi` | Unsigned build with self-updates: set `xpinstall.signatures.required` to `false` in `about:config`. The AMO build is usually more convenient. This file carries an `update_url` and must **not** be uploaded to addons.mozilla.org — use the dedicated AMO build for that. |
| Tampermonkey, Violentmonkey | `google-unlocked.user.js` | Open the file in the userscript manager and confirm the installation. A simplified variant without captcha solving. |

Every file in Releases is built from the tag automatically, with SHA-256 checksums next to it (`SHA256SUMS.txt`). If any version older than 2.4.3 was installed, remove it first: 2.4.3 has a different ID and settings are not carried over.

**A Lumen token is NOT required.** Node.js and Python are NOT needed for normal use.

## Automatic captcha solving

An optional feature: a local Python host recognizes the reCAPTCHA on the Lumen page. Without it the extension still works, but the captcha has to be solved manually.

| OS | Install |
| --- | --- |
| Windows 10/11 | `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\native\install.ps1` from the project root (Python 3.12+ required) |
| macOS, Linux | `bash native/install.sh` from the project root (Python 3.10+ required) |

The installer creates the environment, installs the dependencies and registers the host for the installed browsers — Firefox, Zen, Chrome, Chromium, Edge, Brave, Opera, Vivaldi, Yandex Browser and Helium. No administrator rights needed. Then open the extension settings and press **Test models** — it should say both models are ready. If you move the project folder, run the installer again. On Linux and macOS the Helium manifest goes to its `net.imput.helium` directory, while on Windows Helium reads the Chromium key; Zen reads the Mozilla directories, where the manifest is installed too.

On Android Native Messaging is unavailable — the captcha is solved manually.

## Usage

1. Run a search on Google: the results must contain links to Lumen complaints.
2. The extension shows a block with domains, URL counts and "search on site" / "VirusTotal" links. If Lumen asks for a captcha, press "Open Lumen", solve it once, and the loading continues by itself.
3. The interface language (Russian, Ukrainian, English, Spanish, German, French, Portuguese) is chosen in the settings; by default it is detected automatically.

The domain rating (community list / unverified / disputed / malware) is computed locally from the [src/trusted-sites.json](src/trusted-sites.json) base compiled from community sources: the r/Piracy Wiki, FMHY and the author's own lists. Every record remembers its source and date; your own lists can be added in the settings.

## Limitations

- Loading is rate-limited: 9 requests per minute, 28 per hour. When the limit is reached, the extension waits.
- Domains are shown, not full page addresses; it only works where the results contain Lumen links. Without a researcher token usually only domains and URL counts are available.
- Only reCAPTCHA v2 is supported (3×3 grids, tiled tasks, some 4×4 tasks); recognition can be wrong.
- Captcha images never leave your computer: they are passed to the local host through Native Messaging.
- The extension collects nothing and sends nothing anywhere; the only external link is VirusTotal, and only when clicked.

## For developers

Build and tests: Node.js 22+ and npm.

```bash
git clone https://github.com/Stintik-123/google-unlocked.git
cd google-unlocked
npm ci
npm test
npm run build:artifacts   # dist/chrome, dist/firefox, .xpi, .zip, userscript
```

- Firefox: `about:debugging#/runtime/this-firefox` → "Load Temporary Add-on" → `dist/firefox/manifest.json` (temporary; for a permanent install use a signed `.xpi`, see [docs/RELEASE.md](docs/RELEASE.md)).
- Chrome / Edge: `chrome://extensions` → Developer mode → Load unpacked → `dist/chrome`.
- Host tests: `python -m unittest discover -s native -p "test_host.py"` (in the `native/.venv` venv).
- Releases (tags, versions, what must never be edited after the fact): [docs/RELEASE.md](docs/RELEASE.md).
- Trust-base updates: `scripts/update-trust-base.mjs`, run by a workflow every two weeks.

## If something does not work

| Problem | What to check |
| --- | --- |
| "Test models" cannot find the host | It is an optional part. Run the installer for your OS (see above) or solve the captcha manually. |
| "Test models" returns another error | Run the installer again; check the project folder was not moved. |
| No block in Google | The results must contain Lumen complaint links; refresh the page after installing. |
| A Lumen rate-limit message | Wait for the stated time. |
| Firefox loses the extension after a restart | Temporary add-ons always disappear — install the AMO build. |

## Layout and sources

- `src/` — results logic, trust base; `extension/` — the extension; `native/` — the captcha host and models; `userscript/` — the userscript variant; `test/` — tests.
- The project is based on [Ibit-to/google-unlocked](https://github.com/Ibit-to/google-unlocked). The recognition models come from [Free AI ReCaptcha Solver by Raptor](https://github.com/CaptchaRaptor/captchaplugin); their MIT license is kept in [native/models/LICENSE](native/models/LICENSE).

## License

[MIT](LICENSE).
