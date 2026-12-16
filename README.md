# MiGPT Stack

把小爱音箱接入大模型对话的**整合部署包**。将原本相互独立的两个 GitHub 项目放到同一目录，提供一键启动/停止，并在 GUI 上补充了会话免密登录、自动续期、主流 AI/TTS 预设、完整备份、日志脱敏等能力。

- 详细操作步骤见 [使用教程.md](./使用教程.md)
- 只想快速跑起来？看下面「快速开始」即可。

> **本项目为二次整合与增强，并非原创项目。**
> 核心功能全部来自开源社区，特此郑重标注来源、向原作者致敬：
>
> - **[lmk123/migpt-cli](https://github.com/lmk123/migpt-cli)** — Web 管理界面与控制器（本项目主程序）
> - **[idootop/mi-gpt](https://github.com/idootop/mi-gpt)** — MiGPT 核心库（上游已归档停维）
> - **[idootop/mi-gpt-tts](https://github.com/idootop/mi-gpt-tts)** — 内置语音合成引擎
>
> 本项目的绝大部分能力归功于以上原作者，此处仅做本地化整合与功能补充。请同时尊重并star上游项目。

---

## 一、本项目基于哪些 GitHub 项目

本项目**不是把代码 fork 合并进同一个仓库**，而是把两个上游仓库并列克隆到 `migpt-stack/` 下，统一启动脚本，并在 `migpt-cli` 上叠加定制补丁。上游来源如下：

| 本地目录 | 上游仓库 | 在项目中的角色 |
| --- | --- | --- |
| `migpt-cli/` | [lmk123/migpt-cli](https://github.com/lmk123/migpt-cli) | **主程序**：Web 管理界面（GUI）+ 控制器 + 后台服务，监听 36592 端口。启动时使用自己 `node_modules` 内的 `mi-gpt` npm 包。 |
| `mi-gpt/` | [idootop/mi-gpt](https://github.com/idootop/mi-gpt) | **核心库**：小米音箱对接与大语言模型对话逻辑。此处为独立克隆副本，供参考或单独运行（该上游仓库已停止维护并归档）。 |

通过 npm 间接引入、同样来自上游作者的相关项目：

| 间接依赖 | 上游仓库 | 说明 |
| --- | --- | --- |
| `mi-gpt-tts` | [idootop/mi-gpt-tts](https://github.com/idootop/mi-gpt-tts) | 已内置在 migpt-cli 中，无需单独部署；提供 Edge / 火山 / OpenAI 兼容等 TTS 引擎。 |
| `mi-service-lite` | mi-gpt 底层依赖 | 负责小米账号登录与 `passToken` / `serviceToken` 会话管理。 |

另外，本项目集成的「passToken 直登」方案参考了 mi-gpt 官方仓库 issue #326 中关于随机 deviceId 导致异地登录风控的讨论。

> **版权与致谢声明**
>
> 本项目的核心代码与功能均来自上述开源项目，原作者保留其作品的完整权利。本项目仅在其基础上做本地化整合与少量功能增强，**不主张对原作者成果的任何所有权**，也不会移除或篡改上游的许可与署名信息。
>
> 感谢 [lmk123](https://github.com/lmk123)、[idootop](https://github.com/idootop) 等原作者的开源贡献。若本项目对你有帮助，也请前往上游仓库 star 支持原作者。各上游项目的许可证以其仓库内的 `LICENSE` 文件为准。

---

## 二、目录结构

```
migpt-stack/
├─ 一键启动 / 停止
│  ├─ start.bat / stop.bat        Windows 一键启动 / 停止
│  ├─ start.sh / stop.sh          Linux / macOS 一键启动 / 停止
├─ Docker 部署
│  ├─ Dockerfile                 基于本地源码构建的镜像定义
│  ├─ docker-compose.yml         容器编排（端口映射 + 配置持久化）
│  ├─ docker-entrypoint.sh       容器启动入口
│  └─ .dockerignore              构建排除规则
├─ README.md          本说明（总览 + 项目来源）
├─ 使用教程.md         完整操作教程
├─ demo-session.cjs   会话生成/验证 Demo（命令行辅助）
├─ set-token.cjs      从剪贴板写入 passToken（命令行辅助）
├─ 小米验证链接.txt    风控验证链接输出（如有）
├─ migpt-cli/         MiGPT GUI 管理界面 + 控制器（Web 服务，端口 36592）
└─ mi-gpt/            MiGPT 核心库（独立参考副本，可单独运行）
```

---

## 三、快速开始

1. 确认已安装 **Node.js 20+**（实测 v22 可用）。
2. 双击 `start.bat`。它会启动 Web 服务并监听 `http://localhost:36592`，约 3 秒后自动打开浏览器。
3. 使用默认账号登录：`admin` / 密码 `admin123`。
4. 在「配置」页填好 AI、语音、小米账号，导入会话后点「启动」。详细步骤见 [使用教程.md](./使用教程.md)。

整合后的启动命令（已写进 `start.bat`，无需手动输入）：

```
node apps/server/dist/index.js --port 36592 --user admin --pwd admin123
```

如需改端口或账号密码，编辑 `start.bat` 中该行的 `--port` / `--user` / `--pwd`。

停止服务：双击 `stop.bat`，会结束所有路径包含 `migpt-stack` 的 Node.js 进程（管理界面及其机器人子进程）。

### 3.1 Linux / macOS 一键启动

先赋予执行权限（仅需一次），再运行：

```bash
chmod +x start.sh stop.sh
./start.sh          # 前台运行，Ctrl+C 停止
```

- 脚本自动检查 Node.js 20+、检测端口占用，并在有图形界面时自动打开浏览器（纯服务器环境可设 `MIGPT_NO_OPEN=1` 禁用）。
- 停止：`./stop.sh`（先 SIGTERM 优雅退出，3 秒后对残留进程强制结束）。
- 可通过环境变量覆盖默认参数：`MIGPT_PORT`、`MIGPT_USER`、`MIGPT_PWD`，例如：`MIGPT_PORT=40000 ./start.sh`。
- 后台常驻运行可用 `nohup ./start.sh > start.log 2>&1 &`，或用 systemd 托管。

### 3.2 Docker 容器部署

镜像**基于本地源码构建**，保留全部定制补丁（会话直登、自动续期、预设、日志脱敏等），并非直接使用上游 npm 包。

需先安装 Docker 与 Docker Compose v2，然后在项目根目录执行：

```bash
docker compose up -d --build      # 构建镜像并后台启动
docker compose logs -f            # 查看日志
docker compose down               # 停止并移除容器
```

- 访问 `http://localhost:36592`，默认账号 `admin` / `admin123`。
- **配置持久化**：`docker-compose.yml` 将宿主机 `./data/.migptgui` 挂载到容器 `/root/.migptgui`，配置、会话、续期状态都存在宿主机，容器重建不丢失。首次运行会自动创建该目录。
- **改端口/账号**：编辑 `docker-compose.yml` 的 `ports` 与 `environment`（`MIGPT_USER` / `MIGPT_PWD`）。
- 若用 `docker run` 手动启动，需自行加 `-p 36592:36592` 与 `-v $(pwd)/data/.migptgui:/root/.migptgui`。
- 健康检查会自动探测 `/api/status`；`restart: unless-stopped` 保证异常退出后自动拉起。

> 提示：容器内时区通过 `TZ=Asia/Shanghai` 设置，续期时间显示与宿主机一致。首次构建需联网下载依赖与 Prisma 引擎，耗时较长，请耐心等待。

---

## 四、功能一览

- **AI 服务**：内置 OpenAI / 智谱 / 豆包 / 通义 / DeepSeek / 七牛云 / 硅基流动 / MiniMax / 阶跃星辰 / 百炼 / 火山方舟等主流 OpenAI 兼容预设，支持「测试连接」一键验证。
- **语音服务**：顶层「语音服务商」预设，覆盖默认小爱 / Edge / 火山 / OpenAI 兼容 / 硅基流动 / 七牛云 / MiniMax / 自定义 HTTP。
- **小米会话**：passToken 直登绕过异地登录风控；Web 内导入/验证/清除，支持自动续期（间隔可配）。
- **运行日志**：独立「日志」页签实时查看控制台输出（stdout / stderr / 系统事件），支持自动滚动、一键清空；Web 侧内容已脱敏。
- **完整备份**：导出/导入配置 + 会话凭据 + 自动续期 + 机器人状态。
- **重置**：一键清空全部配置与会话并停止机器人（不可撤销）。

配置文件保存在用户主目录 `~/.migptgui/default/`（`migptgui.json` / `.mi.json` / `renew.json` / `.bot.json`），不在项目内，移动项目不会丢失。

---

## 五、两个项目的关系

- `migpt-cli` 是主程序：Web 管理界面 + 控制器 + 服务。启动机器人时，用的是**它自己 `node_modules` 内的 mi-gpt 副本**（npm 包 `mi-gpt@^4.2.0`）。
- `mi-gpt/` 是单独克隆的核心库副本，供参考或独立运行（`cd mi-gpt && npm start`）。二者默认不会同时连接同一个小米账号，避免风控冲突。

> 注意：`migpt-cli/node_modules/@migptgui/*` 与 `node_modules/migpt-cli`、`node_modules/migpt-server` 共 7 个软链接，已改为**相对路径**，因此整个 `migpt-stack` 目录可整体移动而不失效。

---

## 六、已应用的定制补丁（重新构建时需保留）

源码中包含以下定制改动。若执行 `npm install` 覆盖或重新拉取上游代码，需重新应用：

1. **控制器健壮性修复**：`migpt-cli/packages/controller/src/index.ts` — 机器人子进程崩溃后 IPC 错误不再拖垮 Web 服务；日志环形缓冲 + 脱敏。
2. **AI 预设**：`migpt-cli/packages/options/src/components/ChooseAI.tsx`。
3. **AI 连接测试**：`migpt-cli/packages/server/src/index.ts`（`POST /api/test/ai`）及 GUI 侧按钮。
4. **语音服务商预设**：`migpt-cli/packages/options/src/Tts.tsx`（顶层预设入口）。
5. **会话管理 / 自动续期 / 完整备份**：`migpt-cli/packages/server/src/index.ts`、`packages/gui/src/Session.tsx`、`Apis.tsx`。
6. **日志面板**：`GET /api/logs`、`POST /api/logs/clear`，GUI「日志」页签；含清空竞态修复（丢弃清空前的在途轮询响应）。
7. **重置增强**：`DELETE /api/default` 停止机器人并清空全部配置文件。

重新构建顺序：`controller`（需带类型声明）→ `server` → `options` → `gui`。单重建前端：`cd migpt-cli && npx nx run @migptgui/gui:build`。

---

## 七、环境

- Node.js v22.23.4（项目推荐 20.17.0，实测可用）
- 无需 Docker / pnpm
- Web 地址：`http://localhost:36592`（Basic Auth：`admin` / `admin123`）
