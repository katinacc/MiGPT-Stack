#!/usr/bin/env bash
# MiGPT Stack - 一键启动（Linux / macOS）
# 从任意目录双击/执行均可，脚本会自动定位到自身所在目录。

set -u
cd "$(dirname "$0")" || exit 1
ROOT_DIR="$(pwd)"
CLI_DIR="$ROOT_DIR/migpt-cli"

PORT="${MIGPT_PORT:-36592}"
USER="${MIGPT_USER:-admin}"
PWD_VAL="${MIGPT_PWD:-admin123}"

echo
echo "  ============================================================"
echo "   MiGPT Stack  -  One-Click Start (Linux/macOS)"
echo "  ============================================================"
echo

# 1) 检查 Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "  [ERROR] Node.js not found. Please install Node.js 20+ and add it to PATH."
  echo "          e.g. curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -"
  echo "               sudo apt-get install -y nodejs"
  exit 1
fi

NODEVER="$(node -v 2>/dev/null)"
NODE_MAJOR="$(echo "$NODEVER" | sed 's/^v//' | cut -d. -f1)"
echo "  Node.js version : ${NODEVER}"
if [ -n "$NODE_MAJOR" ] && [ "$NODE_MAJOR" -lt 20 ] 2>/dev/null; then
  echo "  [ERROR] Node.js 20+ is required (current: ${NODEVER})."
  exit 1
fi

if [ ! -f "$CLI_DIR/apps/server/dist/index.js" ]; then
  echo "  [ERROR] Server build not found: $CLI_DIR/apps/server/dist/index.js"
  echo "          Run: cd migpt-cli && npx nx run-many --target=build"
  exit 1
fi

# 2) 检查端口是否已被占用，避免启动失败更难排查
if command -v ss >/dev/null 2>&1; then
  if ss -ltn 2>/dev/null | grep -qE "[:.]${PORT}[[:space:]]"; then
    echo "  [WARN] Port ${PORT} seems already in use. Run ./stop.sh first if a previous instance is running."
  fi
fi

echo "  Starting web manager ..."
echo "  URL      : http://localhost:${PORT}"
echo "  Login    : ${USER} / ${PWD_VAL}"
echo
echo "  The bot is started on demand from the web UI (Config tab -> Start)."
echo "  Live console output is in the 'Logs' tab."
echo "  Press Ctrl+C to stop."
echo "  ------------------------------------------------------------"
echo

cd "$CLI_DIR" || exit 1

# 3) 启动服务。--open 仅在有图形界面时追加，纯服务器环境忽略。
OPEN_ARG=()
if [ -z "${MIGPT_NO_OPEN:-}" ] && { [ -n "${DISPLAY:-}" ] || [ "$(uname)" = "Darwin" ]; }; then
  OPEN_ARG=(--open)
fi

exec node apps/server/dist/index.js \
  --port "$PORT" \
  --user "$USER" \
  --pwd "$PWD_VAL" \
  "${OPEN_ARG[@]}"
