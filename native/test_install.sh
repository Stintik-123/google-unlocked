#!/usr/bin/env bash
# Тест native/install.sh: запуск в изолированном HOME, проверка manifest'ов и --uninstall.
# Запуск: bash native/test_install.sh
set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INSTALL="$SCRIPT_DIR/install.sh"
HOST_NAME='org.google_unlocked.captcha'
EXTENSION_ID='mifgnjonedpicacfieeabbfpffednjif'
CUSTOM_ID='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'

# --- Поиск рабочего python (на Windows `python` может быть заглушкой Store). ---
PY=''
for cand in 'python3' 'python' 'py -3'; do
    if $cand -c 'import json' >/dev/null 2>&1; then
        PY="$cand"
        break
    fi
done
if [ -z "$PY" ]; then
    echo 'FAIL: не найден рабочий python для проверки JSON' >&2
    exit 1
fi

fail() {
    echo "FAIL: $1" >&2
    exit 1
}

assert_json_field() {
    # $1 - файл, $2 - python-выражение для проверки (получает объект как d)
    # PY может быть составной командой ('py -3'), поэтому без кавычек.
    $PY -c '
import json, os, sys
path, expr = sys.argv[1], sys.argv[2]
with open(path, encoding="utf-8") as f:
    d = json.load(f)
p = d["path"]
if os.name == "nt" and len(p) > 2 and p[0] == "/" and p[2] == "/":
    p = p[1].upper() + ":" + p[2:]  # путь в стиле Git Bash (/c/...) в Windows-вид
if not os.path.isfile(p) or not os.access(p, os.X_OK):
    sys.exit("path из manifest не существует или не исполняем: " + d["path"])
if not eval(expr, {"d": d}):
    sys.exit("проверка не прошла: " + expr)
print("ok")
' "$1" "$2" || fail "невалидный manifest: $1"
}

TMP_HOME="$(mktemp -d)"
trap 'rm -rf "$TMP_HOME"' EXIT
export HOME="$TMP_HOME"

# Каталоги браузеров такие же, как их создаёт install.sh на текущей ОС.
if [ "$(uname -s)" = 'Darwin' ]; then
    FIREFOX_DIR="$HOME/Library/Application Support/Mozilla/NativeMessagingHosts"
    ZEN_DIR="$HOME/Library/Application Support/zen/NativeMessagingHosts"
    CHROME_DIRS="$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts
$HOME/Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts
$HOME/Library/Application Support/Yandex/NativeMessagingHosts
$HOME/Library/Application Support/net.imput.helium/NativeMessagingHosts"
    MISSING_DIR="$HOME/Library/Application Support/Vivaldi/NativeMessagingHosts"
else
    FIREFOX_DIR="$HOME/.mozilla/native-messaging-hosts"
    ZEN_DIR="$HOME/.zen/native-messaging-hosts"
    CHROME_DIRS="$HOME/.config/google-chrome/NativeMessagingHosts
$HOME/.config/chromium/NativeMessagingHosts
$HOME/.config/BraveSoftware/Brave-Browser/NativeMessagingHosts
$HOME/.config/yandex-browser/NativeMessagingHosts
$HOME/.config/net.imput.helium/NativeMessagingHosts"
    MISSING_DIR="$HOME/.config/vivaldi/NativeMessagingHosts"
fi
mkdir -p "$FIREFOX_DIR" "$ZEN_DIR"
while IFS= read -r dir; do mkdir -p "$dir"; done <<EOF
$CHROME_DIRS
EOF

echo "== 1. Полная установка без зависимостей (--skip-deps) =="
bash "$INSTALL" --skip-deps || fail 'install.sh --skip-deps завершился с ошибкой'

[ -x "$SCRIPT_DIR/host.sh" ] || fail 'host.sh не создан или не исполняемый'
head -1 "$SCRIPT_DIR/host.sh" | grep -q '^#!/bin/sh' || fail 'host.sh не начинается с #!/bin/sh'

FIREFOX_MANIFEST="$FIREFOX_DIR/$HOST_NAME.json"
[ -f "$FIREFOX_MANIFEST" ] || fail "firefox manifest не создан: $FIREFOX_MANIFEST"
assert_json_field "$FIREFOX_MANIFEST" \
    'd["name"]=="'"$HOST_NAME"'" and d["type"]=="stdio" and d["allowed_extensions"]==["google-unlocked@stintik","google-unlocked@magerko"]'

ZEN_MANIFEST="$ZEN_DIR/$HOST_NAME.json"
[ -f "$ZEN_MANIFEST" ] || fail "zen manifest не создан: $ZEN_MANIFEST"
assert_json_field "$ZEN_MANIFEST" \
    'd["name"]=="'"$HOST_NAME"'" and d["type"]=="stdio" and d["allowed_extensions"]==["google-unlocked@stintik","google-unlocked@magerko"]'

while IFS= read -r dir; do
    m="$dir/$HOST_NAME.json"
    [ -f "$m" ] || fail "chrome manifest не создан: $m"
    assert_json_field "$m" \
        'd["name"]=="'"$HOST_NAME"'" and d["type"]=="stdio" and d["allowed_origins"]==["chrome-extension://'"$EXTENSION_ID"'/"]'
done <<EOF
$CHROME_DIRS
EOF

# Каталог несуществующего браузера не должен получать manifest.
[ -d "$MISSING_DIR" ] && fail "создан каталог неустановленного браузера: $MISSING_DIR"

echo "== 2. Переопределение --extension-id =="
bash "$INSTALL" --skip-deps --extension-id "$CUSTOM_ID" >/dev/null || fail 'install.sh с --extension-id завершился с ошибкой'
m="$(echo "$CHROME_DIRS" | head -1)/$HOST_NAME.json"
assert_json_field "$m" 'd["allowed_origins"]==["chrome-extension://'"$CUSTOM_ID"'/"]'

if bash "$INSTALL" --skip-deps --extension-id zzz >/dev/null 2>&1; then
    fail 'install.sh принял некорректный --extension-id'
fi

echo "== 3. --uninstall удаляет manifest'ы и host.sh =="
bash "$INSTALL" --uninstall || fail 'install.sh --uninstall завершился с ошибкой'
[ -f "$FIREFOX_MANIFEST" ] && fail "firefox manifest не удалён: $FIREFOX_MANIFEST"
[ -f "$ZEN_MANIFEST" ] && fail "zen manifest не удалён: $ZEN_MANIFEST"
while IFS= read -r dir; do
    [ -f "$dir/$HOST_NAME.json" ] && fail "chrome manifest не удалён: $dir"
done <<EOF
$CHROME_DIRS
EOF
[ -e "$SCRIPT_DIR/host.sh" ] && fail 'host.sh не удалён'

echo
echo 'PASS: все проверки test_install.sh прошли'
