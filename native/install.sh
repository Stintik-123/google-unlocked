#!/usr/bin/env bash
# Установка локального обработчика капчи как Native Messaging host (macOS и Linux).
#
# Использование:
#   ./install.sh                      полная установка: venv + зависимости + manifest'ы
#   ./install.sh --skip-deps          только manifest'ы и host.sh (без venv/pip)
#   ./install.sh --extension-id ID    переопределить id Chromium-расширения (32 символа a-p)
#   ./install.sh --uninstall          удалить manifest'ы и host.sh
set -u

HOST_NAME='org.google_unlocked.captcha'
EXTENSION_ID='mifgnjonedpicacfieeabbfpffednjif'
FIREFOX_EXTENSIONS=('google-unlocked@stintik' 'google-unlocked@magerko')
SKIP_DEPS=0
UNINSTALL=0

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
HOST_PY="$SCRIPT_DIR/host.py"
HOST_SH="$SCRIPT_DIR/host.sh"
VENV_DIR="$SCRIPT_DIR/.venv"
VENV_PYTHON="$VENV_DIR/bin/python"

usage() {
    echo "Использование: $0 [--skip-deps] [--extension-id ID] [--uninstall]" >&2
    exit 2
}

while [ $# -gt 0 ]; do
    case "$1" in
        --skip-deps) SKIP_DEPS=1 ;;
        --uninstall) UNINSTALL=1 ;;
        --extension-id)
            [ $# -ge 2 ] || usage
            EXTENSION_ID="$2"
            shift
            ;;
        --extension-id=*) EXTENSION_ID="${1#*=}" ;;
        *) usage ;;
    esac
    shift
done

if ! printf '%s' "$EXTENSION_ID" | grep -Eq '^[a-p]{32}$'; then
    echo "Ошибка: extension id должен состоять из 32 символов a-p (получено: $EXTENSION_ID)" >&2
    exit 1
fi

# Каталоги NativeMessagingHosts для установленных браузеров.
# Печатаем только те, что реально существуют.
firefox_dirs() {
    if [ "$(uname -s)" = 'Darwin' ]; then
        echo "$HOME/Library/Application Support/Mozilla/NativeMessagingHosts"
        echo "$HOME/Library/Application Support/zen/NativeMessagingHosts"
    else
        echo "$HOME/.mozilla/native-messaging-hosts"
        echo "$HOME/.zen/native-messaging-hosts"
    fi
}

chromium_dirs() {
    if [ "$(uname -s)" = 'Darwin' ]; then
        local base="$HOME/Library/Application Support"
        local d
        for d in 'Google/Chrome' 'Microsoft Edge' 'BraveSoftware/Brave-Browser' 'Opera' 'com.opera.Opera' 'Vivaldi' 'Yandex' 'net.imput.helium'; do
            echo "$base/$d/NativeMessagingHosts"
        done
    else
        local base="$HOME/.config"
        local d
        for d in google-chrome chromium microsoft-edge 'BraveSoftware/Brave-Browser' opera vivaldi yandex-browser net.imput.helium; do
            echo "$base/$d/NativeMessagingHosts"
        done
    fi
}

all_dirs() {
    firefox_dirs
    chromium_dirs
}

# JSON-строка из аргумента: экранируем \ и "
json_str() {
    printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

firefox_json() {
    cat <<EOF
{
  "name": "$HOST_NAME",
  "description": "Local ONNX captcha recognizer",
  "path": "$(json_str "$HOST_SH")",
  "type": "stdio",
  "allowed_extensions": ["$(json_str "${FIREFOX_EXTENSIONS[0]}")", "$(json_str "${FIREFOX_EXTENSIONS[1]}")"]
}
EOF
}

chrome_json() {
    cat <<EOF
{
  "name": "$HOST_NAME",
  "description": "Local ONNX captcha recognizer",
  "path": "$(json_str "$HOST_SH")",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$EXTENSION_ID/"]
}
EOF
}

create_host_sh() {
    cat > "$HOST_SH" <<EOF
#!/bin/sh
exec "$(json_str "$VENV_PYTHON")" "$(json_str "$HOST_PY")"
EOF
    chmod +x "$HOST_SH"
}

# Удаление manifest'ов из всех стандартных каталогов + host.sh.
if [ "$UNINSTALL" -eq 1 ]; then
    removed=0
    while IFS= read -r dir; do
        if [ -f "$dir/$HOST_NAME.json" ]; then
            rm -f "$dir/$HOST_NAME.json"
            removed=$((removed + 1))
        fi
    done <<EOF
$(all_dirs)
EOF
    rm -f "$HOST_SH"
    echo "Удалено manifest'ов: $removed, host.sh удалён."
    exit 0
fi

[ -f "$HOST_PY" ] || { echo "Ошибка: не найден $HOST_PY" >&2; exit 1; }

# 1. Виртуальное окружение и зависимости.
if [ "$SKIP_DEPS" -eq 1 ]; then
    echo 'Пропускаю создание venv и установку зависимостей (--skip-deps).'
elif [ -x "$VENV_PYTHON" ]; then
    echo "venv уже существует: $VENV_DIR"
else
    if ! command -v python3 >/dev/null 2>&1; then
        echo 'Ошибка: python3 не найден в PATH.' >&2
        exit 1
    fi
    echo "Создаю venv в $VENV_DIR ..."
    python3 -m venv "$VENV_DIR" || { echo 'Ошибка: не удалось создать venv.' >&2; exit 1; }
fi

if [ "$SKIP_DEPS" -eq 0 ]; then
    echo 'Устанавливаю зависимости pip ...'
    "$VENV_PYTHON" -m pip install -r "$SCRIPT_DIR/requirements.txt" \
        || { echo 'Ошибка: pip не смог установить зависимости.' >&2; exit 1; }
fi

# 2. Shell-обёртка, которую браузер запускает как host.
create_host_sh

# 3. Manifest'ы.
firefox_manifest="$(mktemp)"
chrome_manifest="$(mktemp)"
firefox_json > "$firefox_manifest"
chrome_json > "$chrome_manifest"

installed=()
install_manifest() {
    local src="$1" dir="$2"
    [ -d "$dir" ] || return 0
    mkdir -p "$dir"
    cp -f "$src" "$dir/$HOST_NAME.json" || return 1
    installed+=("$dir/$HOST_NAME.json")
}

while IFS= read -r dir; do
    install_manifest "$firefox_manifest" "$dir" || echo "Не удалось установить manifest в $dir" >&2
done <<EOF
$(firefox_dirs)
EOF
while IFS= read -r dir; do
    install_manifest "$chrome_manifest" "$dir" || echo "Не удалось установить manifest в $dir" >&2
done <<EOF
$(chromium_dirs)
EOF
rm -f "$firefox_manifest" "$chrome_manifest"

# 4. Итог.
echo
echo "host.sh: $HOST_SH"
if [ ${#installed[@]} -eq 0 ]; then
    echo 'Установленных браузеров с поддержкой Native Messaging не найдено — manifest не скопирован никуда.'
else
    echo 'Установлено:'
    for f in ${installed[@]+"${installed[@]}"}; do
        echo "  $f"
    done
fi
