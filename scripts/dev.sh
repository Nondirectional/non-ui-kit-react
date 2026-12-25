#!/usr/bin/env bash
# 启动组件文档站（Vite 开发服务器），组件源码通过 link:.. 直接热更新。
# 额外参数透传给 vite，例如：./scripts/dev.sh --port 5199 --host
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "未找到 pnpm，请先安装 pnpm@10.15.0（如 corepack enable）。" >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  echo ">> 根目录依赖缺失，执行 pnpm install --frozen-lockfile"
  pnpm install --frozen-lockfile
fi

# @non/ui 是指向仓库根目录的软链接，损坏时也需重装
if [ ! -e docs/node_modules/@non/ui/package.json ]; then
  echo ">> docs 依赖缺失或 @non/ui 链接失效，执行 pnpm -C docs install --frozen-lockfile"
  pnpm -C docs install --frozen-lockfile
fi

echo ">> 启动文档站（编辑 src/ 与 docs/src/ 自动热更新）"
exec pnpm -C docs dev "$@"
