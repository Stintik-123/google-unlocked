# Релизы

Версия хранится в трёх файлах и должна совпадать:

- `package.json` — поле `version`;
- `extension/manifest.template.json` — поле `version`;
- `userscript/header.js` — строка `// @version`.

Совпадение проверяют тесты `test/build.test.js` и `test/release.test.js`. Workflow `.github/workflows/release.yml` дополнительно сверяет тег `v<версия>` с манифестом, `package.json` и userscript; при расхождении сборка падает.

## Как выпустить версию

1. Поднимите версию в трёх файлах выше.
2. Проверьте сборку и тесты:

   ```bash
   npm ci
   npm test
   npm run build:artifacts
   ```

3. Закоммитьте изменения и поставьте тег с префиксом `v`:

   ```bash
   git tag v2.5.1
   git push origin v2.5.1
   ```

4. Workflow `Release` соберёт файлы, проверит суммы и опубликует GitHub Release.

## Что попадает в Release

- `google-unlocked-<версия>.xpi` — сборка Firefox с `update_url` на `updates.json` (автообновление).
- `google-unlocked-<версия>-amo.xpi` — сборка для addons.mozilla.org, без `update_url`.
- `google-unlocked-<версия>-chrome.zip` — сборка для Chromium-браузеров (Chrome, Edge, Brave, Opera, Vivaldi, Яндекс Браузер, Helium).
- `google-unlocked.user.js` — userscript.
- `updates.json` — манифест автообновления Firefox-сборки.
- `SHA256SUMS.txt` — контрольные суммы.

Отдельная job `safari` в том же workflow собирает `google-unlocked-safari-unsigned.zip` (проект Safari-расширения) и прикладывает его артефактом workflow, а не к релизу.

Сборку `-amo.xpi` загружают в addons.mozilla.org вручную. Файл `google-unlocked-<версия>.xpi` с `update_url` туда загружать **нельзя**.

## Что нельзя править задним числом

После публикации релиза не редактируйте:

- git-теги и существующие GitHub Releases;
- файлы релиза (`.xpi`, `-chrome.zip`, `.user.js`, `updates.json`, `SHA256SUMS.txt`);
- `updates.json` и ссылку на `.xpi` в нём.

Автообновление Firefox-сборки идёт по `updates.json` из `releases/latest/download/`, а пользователи сверяют `SHA256SUMS.txt`. Изменение файлов уже опубликованного релиза ломает проверку сумм и цепочку обновлений. Исправление выпускайте новой версией с новым тегом.
