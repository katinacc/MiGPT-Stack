import { Button, Card, Switch } from '@blueprintjs/core'
import { useEffect, useRef, useState } from 'react'
import * as apis from './apis.ts'
import type { LogEntry } from './apis.ts'

const streamClass: Record<LogEntry['stream'], string> = {
  stdout: 'log-stdout',
  stderr: 'log-stderr',
  system: 'log-system',
}

/** 运行日志面板：定时增量拉取子进程的控制台输出。 */
export function Logs(props: { running: boolean }) {
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [cursor, setCursor] = useState(0)
  const [autoScroll, setAutoScroll] = useState(true)
  const boxRef = useRef<HTMLDivElement>(null)
  // 清空世代：每次清空递增。请求发出前后比对世代，丢弃清空前发出的在途响应，
  // 避免旧日志在清空后又被引回来（这是之前"点了清空却没清掉"的根因）。
  const epochRef = useRef(0)

  // 定时增量拉取日志。
  useEffect(() => {
    let cancelled = false
    const poll = async () => {
      const epochBefore = epochRef.current
      try {
        const res = await apis.getLogs(cursor)
        // 组件已卸载、或清空后世代变化，都丢弃本次在途响应。
        if (cancelled || epochRef.current !== epochBefore) return
        if (res.logs.length > 0) {
          setEntries((prev) => {
            const seen = new Set(prev.map((e) => e.id))
            return prev.concat(res.logs.filter((e) => !seen.has(e.id)))
          })
          setCursor(res.cursor)
        }
      } catch {
        // 轮询失败时静默重试，避免打断界面。
      }
    }
    poll()
    const timer = window.setInterval(poll, 1500)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [cursor])

  // 自动滚动到底部。
  useEffect(() => {
    if (autoScroll && boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight
    }
  }, [entries, autoScroll])

  const handleClear = () => {
    // 1) 递增世代，使所有在途轮询响应失效；
    // 2) 立即本地清空，不等接口返回；
    // 3) 游标归零，下一轮从后端当前缓冲重新拉取。
    epochRef.current += 1
    setEntries([])
    setCursor(0)
    apis.clearLogs().catch(() => {
      // 后端清空失败不影响本地展示，下一轮轮询以后端实际状态为准。
    })
  }

  return (
    <Card className={'log-card'}>
      <div
        className={
          'tw-flex tw-items-center tw-justify-between tw-gap-3 tw-mb-2'
        }
      >
        <div className={'tw-flex tw-items-center tw-gap-3'}>
          <b>运行日志</b>
          <span className={'tw-text-xs tw-opacity-70'}>
            {props.running ? '● 机器人运行中' : '○ 机器人未运行'}
          </span>
          <Switch
            checked={autoScroll}
            label={'自动滚动'}
            onChange={(e) => setAutoScroll((e.target as HTMLInputElement).checked)}
          />
        </div>
        <Button icon={'trash'} small onClick={handleClear}>
          清空
        </Button>
      </div>
      <div ref={boxRef} className={'log-box'}>
        {entries.length === 0 ? (
          <div className={'tw-opacity-60'}>暂无日志。启动机器人后，控制台输出会显示在这里。</div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className={`log-line ${streamClass[entry.stream]}`}>
              <span className={'log-time'}>{formatTime(entry.time)}</span>
              <span className={'log-text'}>{entry.text}</span>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleTimeString('zh-CN', { hour12: false })
}
