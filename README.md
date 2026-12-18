# Google Unlocked

Русский · [English](README.en.md)

Расширение для Firefox (включая Android), Chrome, Edge, Brave, Opera, Vivaldi, Яндекс Браузера, Helium и Zen. Показывает в Google домены, удалённые из выдачи по жалобам DMCA: читает ссылки на жалобы Lumen, собирает домены и добавляет ссылки для поиска по каждому сайту. Результаты сохраняются в кэше на 30 дней.

[![Скачивания](https://img.shields.io/github/downloads/Stintik-123/google-unlocked/total?label=%D1%81%D0%BA%D0%B0%D1%87%D0%B8%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F&color=4caf50)](https://github.com/Stintik-123/google-unlocked/releases)
[![Версия](https://img.shields.io/github/v/release/Stintik-123/google-unlocked?label=%D0%B2%D0%B5%D1%80%D1%81%D0%B8%D1%8F&color=ff9800)](https://github.com/Stintik-123/google-unlocked/releases/latest)

## Установка

Официальная сборка для Firefox и Firefox для Android — в каталоге Mozilla: [Google Unlocked на addons.mozilla.org](https://addons.mozilla.org/ru/firefox/addon/949da090a9094867b2b3/). Остальные файлы — на странице [Releases](https://github.com/Stintik-123/google-unlocked/releases), где `<версия>` — номер версии, например `2.4.3`.

| Браузер | Файл | Как поставить |
| --- | --- | --- |
| Firefox 140+ | [addons.mozilla.org](https://addons.mozilla.org/ru/firefox/addon/949da090a9094867b2b3/) | Откройте страницу и нажмите **«Добавить в Firefox»**. |
| Firefox для Android 142+ | [addons.mozilla.org](https://addons.mozilla.org/ru/firefox/addon/949da090a9094867b2b3/) | Откройте страницу в Firefox на телефоне и нажмите **«Добавить в Firefox»**. |
| Chrome, Edge, Brave, Opera, Vivaldi, Яндекс Браузер, Helium | `google-unlocked-<версия>-chrome.zip` | Распакуйте в постоянную папку, включите **«Режим разработчика»** на странице расширений и нажмите **«Загрузить распакованное»**. |
| Zen Browser | сборка с [addons.mozilla.org](https://addons.mozilla.org/ru/firefox/addon/949da090a9094867b2b3/) или `google-unlocked-<версия>.xpi` | Откройте `about:addons` → шестерёнка → **«Установить дополнение из файла»** и выберите `.xpi`. Если неподписанный `.xpi` не ставится, включите `xpinstall.signatures.required` = `false` в `about:config` или установите сборку с addons.mozilla.org. |
| Firefox Nightly / Developer Edition | `google-unlocked-<версия>.xpi` | Неподписанная сборка с автообновлением: `xpinstall.signatures.required` = `false` в `about:config`. Обычно удобнее сборка с addons.mozilla.org. Этот файл с `update_url` **нельзя** заливать на addons.mozilla.org — для этого там есть своя сборка. |
| Tampermonkey, Violentmonkey | `google-unlocked.user.js` | Откройте файл в менеджере и подтвердите установку. Упрощённый вариант без автокапчи. |

Все файлы в Releases собираются из тега автоматически, рядом лежат SHA-256 (`SHA256SUMS.txt`). Если стояла версия до 2.4.3, сначала удалите её: в 2.4.3 другой ID, настройки не переносятся.

**Токен Lumen НЕ нужен.** Node.js и Python для обычного использования НЕ нужны.

## Автоматическое решение капчи

Необязательная функция: локальный Python-обработчик распознаёт reCAPTCHA на странице Lumen. Без него расширение тоже работает, но капчу проходите вручную.

| ОС | Установка |
| --- | --- |
| Windows 10/11 | `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\native\install.ps1` из корня проекта (нужен Python 3.12+) |
| macOS, Linux | `bash native/install.sh` из корня проекта (нужен Python 3.10+) |

Установщик создаст окружение, поставит зависимости и зарегистрирует обработчик для установленных браузеров — Firefox, Zen, Chrome, Chromium, Edge, Brave, Opera, Vivaldi, Яндекс Браузера и Helium. Права администратора не нужны. Затем откройте настройки расширения и нажмите **«Проверить модели»** — должно появиться «Обе модели готовы к работе». После переноса папки проекта запустите установщик заново. Для Helium на Linux и macOS манифест кладётся в его каталог `net.imput.helium`, а на Windows Helium читает ключ Chromium; Zen читает каталоги Mozilla, туда манифест тоже ставится.

На Android Native Messaging недоступен — капча решается вручную.

## Как пользоваться

1. Выполните поиск в Google: в выдаче должны быть ссылки на жалобы Lumen.
2. Расширение покажет блок с доменами, количеством URL и ссылками «искать на сайте» и «VirusTotal». Если Lumen попросит капчу — нажмите «Открыть Lumen», пройдите проверку, остальное загрузится само.
3. Язык интерфейса (русский, украинский, английский, испанский, немецкий, французский, португальский) выбирается в настройках, по умолчанию — автоматически.

Рейтинг доменов (в списке сообщества / непроверенный / спорный / малварь) считается локально по базе [src/trusted-sites.json](src/trusted-sites.json) из комьюнити-источников: r/Piracy Wiki, FMHY и собственных списков. Каждая запись помнит источник и дату; свои списки можно добавить в настройках.

## Ограничения

- Загрузка ограничена: 9 запросов в минуту, 28 в час. При исчерпании лимита расширение ждёт.
- Показываются домены, а не полные адреса страниц; работает только там, где в выдаче есть ссылки на Lumen. Без исследовательского токена обычно доступны домены и количество URL.
- Поддерживается reCAPTCHA v2 (сетки 3×3, плитки, часть заданий 4×4); распознавание может ошибаться.
- Изображения капчи не покидают ваш компьютер: они передаются локальному обработчику через Native Messaging.
- Расширение ничего не собирает и никуда не отправляет данные; единственная внешняя ссылка — VirusTotal, и только по нажатию.

## Для разработчиков

Сборка и тесты: Node.js 22+ и npm.

```bash
git clone https://github.com/Stintik-123/google-unlocked.git
cd google-unlocked
npm ci
npm test
npm run build:artifacts   # dist/chrome, dist/firefox, .xpi, .zip, userscript
```

- Firefox: `about:debugging#/runtime/this-firefox` → «Загрузить временное дополнение» → `dist/firefox/manifest.json` (временное; для постоянной установки — подписанный `.xpi`, см. [docs/RELEASE.md](docs/RELEASE.md)).
- Chrome / Edge: `chrome://extensions` → «Режим разработчика» → «Загрузить распакованное» → `dist/chrome`.
- Тесты обработчика: `python -m unittest discover -s native -p "test_host.py"` (в venv из `native/.venv`).
- Релизы (теги, версии, что нельзя править задним числом): [docs/RELEASE.md](docs/RELEASE.md).
- Обновление базы рейтинга: `scripts/update-trust-base.mjs`, запускается workflow'ом раз в две недели.

## Если что-то не работает

| Проблема | Что проверить |
| --- | --- |
| «Проверить модели» не находит обработчик | Это необязательная часть. Запустите установщик для своей ОС (см. выше) или проходите капчу вручную. |
| «Проверить модели» возвращает другую ошибку | Запустите установщик повторно; не перемещали ли папку проекта. |
| В Google нет блока | В выдаче должны быть ссылки на жалобы Lumen; обновите страницу после установки. |
| Сообщение о лимите Lumen | Дождитесь указанного времени. |
| Firefox потерял расширение после перезапуска | Временное дополнение пропадает всегда — поставьте сборку с addons.mozilla.org. |

## Состав и источники

- `src/` — логика обработки выдачи, база рейтинга; `extension/` — расширение; `native/` — обработчик капчи и модели; `userscript/` — вариант для менеджеров скриптов; `test/` — тесты.
- Проект основан на [Ibit-to/google-unlocked](https://github.com/Ibit-to/google-unlocked). Модели распознавания — из [Free AI ReCaptcha Solver by Raptor](https://github.com/CaptchaRaptor/captchaplugin), их MIT-лицензия — в [native/models/LICENSE](native/models/LICENSE).

## Лицензия

[MIT](LICENSE).
