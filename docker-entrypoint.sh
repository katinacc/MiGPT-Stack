#!/bin/sh
# 容器入口：用环境变量覆盖端口/账号，避免写死在镜像里。
set -eu

PORT="${PORT:-36592}"
USER="${MIGPT_USER:-admin}"
PWD_VAL="${MIGPT_PWD:-admin123}"

# 确保工作目录指向应用根（apps/server/dist/index.js 的相对路径基准）
cd /app/migpt-cli

echo "  MiGPT Stack starting: port=${PORT} user=${USER}"
exec node apps/server/dist/index.js \
  --port "$PORT" \
  --user "$USER" \
  --pwd "$PWD_VAL"
