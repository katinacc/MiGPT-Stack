#!/usr/bin/env bash
# MiGPT Stack - 一键停止（Linux / macOS）
# 结束管理界面及其机器人子进程：匹配命令行中含 migpt-stack 的 node 进程。

set -u
cd "$(dirname "$0")" || exit 1
ROOT_DIR="$(pwd)"

echo
echo "  ============================================================"
echo "   MiGPT Stack  -  Stop Services (Linux/macOS)"
echo "  ============================================================"
echo

# 收集匹配进程的 PID：路径含 migpt-stack 的 node 进程（Web 服务 + 机器人子进程）
PIDS="$(ps -eo pid=,args= 2>/dev/null \
  | grep '[n]ode' \
  | grep 'migpt-stack' \
  | awk '{print $1}')"

if [ -z "$PIDS" ]; then
  echo "  No running MiGPT Stack node process found."
  exit 0
fi

echo "  Stopping web manager and its bot child process ..."
for pid in $PIDS; do
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null && echo "  Stopped PID $pid (SIGTERM)"
  fi
done

# 给进程 3 秒优雅退出，仍未退出的强制结束
sleep 3
for pid in $PIDS; do
  if kill -0 "$pid" 2>/dev/null; then
    kill -9 "$pid" 2>/dev/null && echo "  Force killed PID $pid"
  fi
done

echo
echo "  Done."
