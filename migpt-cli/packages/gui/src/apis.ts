import { GuiConfig } from '@migptgui/options'
import type { TTSConfig } from 'mi-gpt-tts'

export async function getStatus() {
  const response = await fetch('/api/status')
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to get status：HTTP ' + response.statusText)
}

export async function testPublicURL(
  url: string,
): Promise<{ success: boolean }> {
  const response = await fetch('/api/test', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url }),
  })
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to test public URL：HTTP ' + response.statusText)
}

export interface AiTestResult {
  success: boolean
  message: string
  reply?: string
  model?: string
  elapsedMs?: number
  status?: number
}

export async function testAI(env: {
  OPENAI_BASE_URL?: string
  OPENAI_API_KEY?: string
  OPENAI_MODEL?: string
}): Promise<AiTestResult> {
  const response = await fetch('/api/test/ai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ env }),
  })
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to test AI：HTTP ' + response.statusText)
}

export interface LogEntry {
  id: number
  time: string
  stream: 'stdout' | 'stderr' | 'system'
  text: string
}

export async function getLogs(since = 0): Promise<{
  logs: LogEntry[]
  cursor: number
}> {
  const response = await fetch('/api/logs?since=' + encodeURIComponent(since))
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to get logs：HTTP ' + response.statusText)
}

export async function clearLogs() {
  const response = await fetch('/api/logs/clear', { method: 'POST' })
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to clear logs：HTTP ' + response.statusText)
}

export async function testTts(ttsConfig: TTSConfig) {
  const audioUrl =
    '/api/test/audio?ttsConfig=' + encodeURIComponent(JSON.stringify(ttsConfig))
  const audio = new Audio(audioUrl)
  return new Promise<void>((resolve, reject) => {
    audio.addEventListener('error', () => {
      reject()
    })
    audio.addEventListener('canplay', () => {
      resolve()
      audio.play()
    })
  })
}

export async function run(config: unknown) {
  const response = await fetch('/api/default/start', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(config),
  })
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to start：HTTP ' + response.statusText)
}

export async function stop() {
  const response = await fetch('/api/default/stop', {
    method: 'POST',
  })
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to stop：HTTP ' + response.statusText)
}

export async function getConfig() {
  const response = await fetch('/api/default')
  if (response.ok) {
    const res = await response.json()
    return res.config as GuiConfig | undefined
  }
  throw new Error('Failed to get config：HTTP ' + response.statusText)
}

export async function saveConfig(config: GuiConfig) {
  const response = await fetch('/api/default', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(config),
  })
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to save config：HTTP ' + response.statusText)
}

export async function reset() {
  const response = await fetch('/api/default', {
    method: 'DELETE',
  })
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to stop：HTTP ' + response.statusText)
}

// ===== 会话管理（.mi.json）：passToken 直登 =====
export interface SessionServiceState {
  hasPassToken: boolean
  hasServiceToken: boolean
  deviceId: string
  did: string
}

export interface SessionState {
  exists: boolean
  ready: boolean
  services: {
    mina: SessionServiceState
    miiot: SessionServiceState
  }
}

export async function getSession(): Promise<SessionState> {
  const response = await fetch('/api/session')
  if (response.ok) {
    return response.json()
  }
  throw new Error('Failed to get session：HTTP ' + response.statusText)
}

export interface SessionResult {
  success: boolean
  error?: string
  session?: SessionState
}

export async function importToken(passToken: string): Promise<SessionResult> {
  const response = await fetch('/api/session/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passToken }),
  })
  return response.json()
}

export async function verifySession(): Promise<SessionResult> {
  const response = await fetch('/api/session/verify', { method: 'POST' })
  return response.json()
}

export async function clearSession(): Promise<SessionResult> {
  const response = await fetch('/api/session', { method: 'DELETE' })
  return response.json()
}

// ===== 会话自动续期 =====
export interface RenewState {
  enabled: boolean
  intervalHours: number
  lastRenewAt: string | null
  nextRenewAt: string | null
  lastResult: 'success' | 'failure' | null
  lastError: string | null
  runCount: number
  failCount: number
}

export async function getRenewState(): Promise<RenewState> {
  const response = await fetch('/api/session/renew')
  if (response.ok) return response.json()
  throw new Error('Failed to get renew state：HTTP ' + response.statusText)
}

export async function updateRenewState(config: {
  enabled?: boolean
  intervalHours?: number
}): Promise<RenewState> {
  const response = await fetch('/api/session/renew', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  })
  if (response.ok) return response.json()
  throw new Error('Failed to update renew state：HTTP ' + response.statusText)
}

export async function renewNow(): Promise<SessionResult> {
  const response = await fetch('/api/session/renew/now', { method: 'POST' })
  return response.json()
}

// ===== 完整备份：GUI 配置 + 会话凭据 + 自动续期 =====
export interface BackupFile {
  version: number
  exportedAt: string
  app: string
  sensitive: boolean
  config: GuiConfig | null
  session: Record<string, unknown> | null
  renew: Record<string, unknown> | null
  bot: Record<string, unknown> | null
}

export interface BackupImportResult {
  success: boolean
  imported?: string[]
  warning?: string
  error?: string
}

export async function exportBackup(): Promise<BackupFile> {
  const response = await fetch('/api/backup/export')
  if (response.ok) return response.json()
  throw new Error('Failed to export backup：HTTP ' + response.statusText)
}

export async function importBackup(data: unknown): Promise<BackupImportResult> {
  const response = await fetch('/api/backup/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return response.json()
}
