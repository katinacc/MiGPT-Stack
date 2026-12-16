import childProcess, { type ChildProcess } from 'node:child_process'
import path from 'node:path'
import { type MiGPTConfig } from 'mi-gpt'
import { fileURLToPath } from 'node:url'

export interface RunConfig {
  /**
   * 运行 MiGPT 所需的环境变量
   * @see https://github.com/idootop/mi-gpt/blob/main/docs/settings.md#%E7%8E%AF%E5%A2%83%E5%8F%98%E9%87%8F
   */
  env: {
    OPENAI_API_KEY: string
    OPENAI_MODEL: string
    OPENAI_BASE_URL?: string
    AZURE_OPENAI_API_KEY?: string
    AUDIO_SILENT?: string
    AUDIO_BEEP?: string
    AUDIO_ACTIVE?: string
    AUDIO_ERROR?: string
    TTS_BASE_URL?: string
  }
  /**
   * MiGPT 的配置
   * @see https://github.com/idootop/mi-gpt/blob/main/docs/settings.md#migptjs
   */
  config: MiGPTConfig
}

let child: ChildProcess | undefined

/** 单行日志条目 */
export interface LogEntry {
  id: number
  time: string
  stream: 'stdout' | 'stderr' | 'system'
  text: string
}

const MAX_LOGS = 2000
let logs: LogEntry[] = []
let logSeq = 0

/**
 * 日志脱敏：mi-gpt 的 debug 输出会把小米账号密码、passToken、serviceToken、
 * API Key 等原文打印，而这些日志会经 /api/logs 暴露到 Web 面板。
 * 写入缓冲前统一掩码；终端输出仍保留原文，便于本机排障。
 */
const SENSITIVE_KEYS = [
  'password',
  'passToken',
  'serviceToken',
  'ssecurity',
  'psecurity',
  'cUserId',
  'deviceId',
  'deviceSNProfile',
  'deviceProfile',
  'location',
  'captchaUrl',
  'apiKey',
  'api_key',
  'OPENAI_API_KEY',
  'AZURE_OPENAI_API_KEY',
  'Authorization',
  'authorization',
  'Cookie',
  'cookie',
  'token',
  'accessToken',
  'refreshToken',
]

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function redactSensitive(text: string): string {
  let out = text
  // 1) 按键值掩码："key": "value" / key=value / "key": value
  for (const key of SENSITIVE_KEYS) {
    const re = new RegExp(
      `(\\b${escapeRe(key)}\\b"?\\s*[:=]\\s*)("(?:\\\\.|[^"\\\\])*"|[^,;\\s}\\]]+)`,
      'gi',
    )
    out = out.replace(re, (_m, prefix: string, value: string) => {
      return prefix + (value.startsWith('"') ? '"****"' : '****')
    })
  }
  // 2) 兜底形态：Bearer、OpenAI 兼容 sk- key、小米 passToken(V1:)
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1****')
  out = out.replace(/sk-[A-Za-z0-9_-]{8,}/g, '****')
  out = out.replace(/V1:[A-Za-z0-9+/=_-]{8,}/g, '****')
  return out
}

/** 追加日志（按行拆分），超出上限时丢弃最旧的记录 */
function appendLog(stream: LogEntry['stream'], chunk: string | Buffer) {
  const lines = chunk.toString().split(/\r?\n/)
  for (const line of lines) {
    if (line.length === 0) continue
    logs.push({
      id: ++logSeq,
      time: new Date().toISOString(),
      stream,
      text: redactSensitive(line),
    })
  }
  if (logs.length > MAX_LOGS) {
    logs = logs.slice(logs.length - MAX_LOGS)
  }
}

/** 追加一条系统日志（供 Web 服务侧功能如自动续期写入状态） */
export function appendSystemLog(text: string) {
  appendLog('system', text)
}

/** 获取增量日志：返回 id 大于 since 的记录，以及当前最新 id 作为游标 */
export function getLogs(since = 0): { logs: LogEntry[]; cursor: number } {
  return {
    logs: logs.filter((entry) => entry.id > since),
    cursor: logSeq,
  }
}

/** 清空日志缓冲（不重置自增 id，避免客户端游标失效） */
export function clearLogs() {
  logs = []
}

function killChild() {
  return new Promise<void>((resolve) => {
    const target = child
    child = undefined
    if (!target) {
      resolve()
      return
    }

    let settled = false
    const finish = () => {
      if (!settled) {
        settled = true
        resolve()
      }
    }

    // 子进程可能已经退出或 IPC 通道已关闭（例如登录失败后崩溃），
    // 此时无法再发送信号，直接视为已停止，避免向已关闭通道 send 触发 error。
    if (target.exitCode !== null || target.signalCode !== null || !target.connected) {
      finish()
      return
    }

    target.once('exit', finish)
    try {
      target.send({ type: 'destroy' }, (err) => {
        // send 回调中的错误（如 ERR_IPC_CHANNEL_CLOSED）不应导致 Promise 悬挂或崩溃。
        if (err) finish()
      })
    } catch {
      finish()
    }
    // 兜底超时：防止子进程忽略信号时 Promise 永久挂起。
    setTimeout(finish, 5000).unref()
  })
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const childFilePath = path.join(__dirname, './child_process.js')

export async function run(config: RunConfig, cwd?: string) {
  await killChild()
  appendLog('system', '=== MiGPT 启动 ===')
  const forked = childProcess.fork(childFilePath, {
    env: config.env,
    cwd,
    // 管道化 stdout/stderr，以便捕获到日志缓冲区；父进程仍会转发到终端。
    stdio: ['inherit', 'pipe', 'pipe', 'ipc'],
  })
  child = forked

  // 捕获并转发子进程输出：既写入内存环形缓冲供 GUI 查看，也原样输出到终端。
  forked.stdout?.on('data', (chunk: Buffer) => {
    appendLog('stdout', chunk)
    process.stdout.write(chunk)
  })
  forked.stderr?.on('data', (chunk: Buffer) => {
    appendLog('stderr', chunk)
    process.stderr.write(chunk)
  })

  // 关键：挂上 error 监听器，任何子进程 IPC 错误都被本进程捕获，
  // 不会再升级为未捕获异常而拖垮整个 Web 管理服务。
  forked.on('error', (err) => {
    appendLog('system', `子进程错误：${err?.message ?? String(err)}`)
    if (child === forked) child = undefined
  })
  forked.once('exit', (code, signal) => {
    appendLog(
      'system',
      `=== MiGPT 已退出（code=${code ?? 'null'}, signal=${signal ?? 'null'}） ===`,
    )
    if (child === forked) child = undefined
  })
  forked.send({ type: 'run', config: config.config })
}

export async function stop() {
  await killChild()
}

export function getStatus() {
  return {
    running: !!child,
  }
}
