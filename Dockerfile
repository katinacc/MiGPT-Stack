# syntax=docker/dockerfile:1
#
# MiGPT Stack 容器镜像
# 基于本地源码构建（保留所有定制补丁），不直接使用上游 npm 包。
# Build context 为项目根目录（migpt-stack/），源码位于 migpt-cli/ 子目录。

# ---------- 阶段 1：构建 ----------
FROM node:20-bookworm-slim AS build
WORKDIR /app/migpt-cli

ENV NX_DAEMON=false \
    CI=true

# 先复制依赖清单，利用 Docker 层缓存：依赖不变时跳过 npm ci
COPY migpt-cli/package.json migpt-cli/package-lock.json migpt-cli/nx.json migpt-cli/tsconfig.base.json ./
COPY migpt-cli/apps/cli/package.json apps/cli/
COPY migpt-cli/apps/server/package.json apps/server/
COPY migpt-cli/packages/controller/package.json packages/controller/
COPY migpt-cli/packages/gui/package.json packages/gui/
COPY migpt-cli/packages/options/package.json packages/options/
COPY migpt-cli/packages/options-with-preview/package.json packages/options-with-preview/
COPY migpt-cli/packages/server/package.json packages/server/

# npm ci 会依据 workspaces 自动重建 @migptgui/* 与 migpt-* 软链接
RUN npm ci --no-audit --no-fund

# 复制 migpt-cli 全部源码（含定制补丁与已构建的 dist，dist 将在下方重新构建覆盖）
COPY migpt-cli/ ./

# mi-gpt 依赖 Prisma/SQLite，需按 mi-gpt 内的 schema 生成客户端
RUN npx prisma generate --schema node_modules/mi-gpt/prisma/schema.prisma

# 按依赖顺序构建全部包（nx dependsOn 会先构建 controller 等上游）
RUN npx nx run-many --target=build --exclude=@mgc/root --skip-nx-cache

# 移除开发依赖，缩小运行镜像；workspace 软链接与 dist 会保留
RUN npm prune --omit=dev

# ---------- 阶段 2：运行 ----------
FROM node:20-bookworm-slim AS runtime
WORKDIR /app/migpt-cli

ENV NODE_ENV=production \
    TZ=Asia/Shanghai \
    PORT=36592

# openssl / ca-certificates 为 Prisma 引擎与 HTTPS 请求所需
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates openssl tzdata \
 && rm -rf /var/lib/apt/lists/*

# 复制构建好的应用与入口脚本（entrypoint 位于 /app/ 下）
COPY --from=build /app/migpt-cli /app/migpt-cli
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

# 配置、会话与续期状态持久化目录（对应容器内 HOME=/root）
VOLUME ["/root/.migptgui"]
EXPOSE 36592

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||36592)+'/api/status').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
