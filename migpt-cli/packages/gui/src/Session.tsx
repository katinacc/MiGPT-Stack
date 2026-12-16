import { Button, Callout, InputGroup, Tag, HTMLSelect, Switch } from '@blueprintjs/core'
import { useEffect, useState } from 'react'
import * as apis from './apis.ts'
import type { SessionState, RenewState } from './apis.ts'

const emptySession: SessionState = {
  exists: false,
  ready: false,
  services: {
    mina: { hasPassToken: false, hasServiceToken: false, deviceId: '', did: '' },
    miiot: { hasPassToken: false, hasServiceToken: false, deviceId: '', did: '' },
  },
}

/** 会话管理面板：通过 passToken 直登绕过小米异地登录风控。 */
export function Session(props: { running: boolean }) {
  const [session, setSession] = useState<SessionState>(emptySession)
  const [renew, setRenew] = useState<RenewState | null>(null)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)

  const refresh = () => {
    apis.getSession().then(setSession, () => {})
    apis.getRenewState().then(setRenew, () => {})
  }
  useEffect(() => {
    refresh()
  }, [])

  // 本地时间显示（后端存 ISO UTC）
  const formatTime = (iso: string | null) => {
    if (!iso) return '—'
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('zh-CN', { hour12: false })
  }

  const handleToggleRenew = (enabled: boolean) => {
    setBusy(true)
    setMessage(null)
    apis.updateRenewState({ enabled })
      .then((state) => {
        setRenew(state)
        setMessage({
          text: enabled
            ? `自动续期已开启，每 ${state.intervalHours} 小时续期一次。`
            : '自动续期已关闭。',
          ok: true,
        })
      })
      .catch((e) => setMessage({ text: '更新自动续期失败：' + e, ok: false }))
      .finally(() => setBusy(false))
  }

  const handleIntervalChange = (value: string) => {
    setBusy(true)
    setMessage(null)
    apis.updateRenewState({ intervalHours: Number(value) })
      .then((state) => {
        setRenew(state)
        setMessage({ text: `续期间隔已设为 ${state.intervalHours} 小时。`, ok: true })
      })
      .catch((e) => setMessage({ text: '更新续期间隔失败：' + e, ok: false }))
      .finally(() => setBusy(false))
  }

  const handleRenewNow = () => {
    withBusy(async () => {
      try {
        const res = await apis.renewNow()
        setMessage({
          text: res.success
            ? '续期成功：会话凭据已刷新并写回。'
            : '续期失败：' + (res.error || '未知错误'),
          ok: !!res.success,
        })
        refresh()
      } catch (e) {
        setMessage({ text: '续期失败：' + e, ok: false })
      }
    })
  }

  const withBusy = (fn: () => Promise<void>) => {
    setBusy(true)
    setMessage(null)
    fn().finally(() => setBusy(false))
  }

  const handleImport = () => {
    const value = token.trim()
    if (!value) {
      setMessage({ text: '请先粘贴 passToken。', ok: false })
      return
    }
    withBusy(async () => {
      try {
        const res = await apis.importToken(value)
        if (res.success) {
          setMessage({ text: '导入成功。会话已写入，点「验证会话」确认可用性。', ok: true })
          setToken('')
          refresh()
        } else {
          setMessage({ text: '导入失败：' + (res.error || '未知错误'), ok: false })
        }
      } catch (e) {
        setMessage({ text: '导入失败：' + e, ok: false })
      }
    })
  }

  const handleVerify = () => {
    withBusy(async () => {
      try {
        const res = await apis.verifySession()
        setMessage({
          text: res.success
            ? '验证通过：会话有效，可在「配置」页启动机器人。'
            : '验证失败：' + (res.error || '会话无效，请重新获取 passToken。'),
          ok: !!res.success,
        })
        refresh()
      } catch (e) {
        setMessage({ text: '验证失败：' + e, ok: false })
      }
    })
  }

  const handleClear = () => {
    withBusy(async () => {
      try {
        const res = await apis.clearSession()
        setMessage({
          text: res.success ? '会话已清除。' : '清除失败：' + (res.error || '未知错误'),
          ok: !!res.success,
        })
        refresh()
      } catch (e) {
        setMessage({ text: '清除失败：' + e, ok: false })
      }
    })
  }

  return (
    <div className={'session-card'}>
      <div className={'tw-flex tw-items-center tw-justify-between tw-gap-3 tw-mb-3'}>
        <div className={'tw-flex tw-items-center tw-gap-3'}>
          <b>小米会话（passToken 直登）</b>
          {session.ready ? (
            <Tag intent={'success'}>会话就绪</Tag>
          ) : session.exists ? (
            <Tag intent={'warning'}>会话不完整</Tag>
          ) : (
            <Tag>无会话</Tag>
          )}
          <span className={'tw-text-xs tw-opacity-70'}>
            {props.running ? '● 机器人运行中' : '○ 机器人未运行'}
          </span>
        </div>
        <Button type={'button'} icon={'refresh'} small onClick={refresh} disabled={busy}>
          刷新
        </Button>
      </div>

      <Callout intent={'primary'} className={'tw-mb-4'}>
        机器人启动若反复提示「异地登录安全验证」，请勿再点验证链接——那是死循环。
        改为复用浏览器已登录会话的 <code>passToken</code>，一次导入即可长期免验证登录。
        <div className={'tw-mt-2 tw-text-xs'}>
          获取方式：Chrome/Edge 打开{' '}
          <a href={'https://account.xiaomi.com'} target={'_blank'} rel={'noreferrer'}>
            https://account.xiaomi.com
          </a>{' '}
          登录 → F12 → Application → Cookies → account.xiaomi.com → 复制 passToken 的值。
          passToken 等同账号密码，请勿外泄。
        </div>
      </Callout>

      <div className={'tw-grid tw-grid-cols-2 tw-gap-3 tw-mb-4'}>
        {(['mina', 'miiot'] as const).map((svc) => {
          const s = session.services[svc]
          return (
            <div key={svc} className={'session-svc'}>
              <div className={'tw-flex tw-items-center tw-gap-2 tw-mb-1'}>
                <b>{svc}</b>
                {s.hasServiceToken ? (
                  <Tag intent={'success'} minimal>serviceToken 有效</Tag>
                ) : s.hasPassToken ? (
                  <Tag intent={'warning'} minimal>已导入，待验证</Tag>
                ) : (
                  <Tag minimal>未配置</Tag>
                )}
              </div>
              <div className={'tw-text-xs tw-opacity-70 tw-break-all'}>
                did：{s.did || '—'}
                <br />
                deviceId：{s.deviceId || '—'}
              </div>
            </div>
          )
        })}
      </div>

      {/* 自动续期面板 */}
      <div className={'session-renew'}>
        <div className={'tw-flex tw-items-center tw-justify-between tw-gap-3'}>
          <div className={'tw-flex tw-items-center tw-gap-3'}>
            <Switch
              checked={!!renew?.enabled}
              onChange={(e) => handleToggleRenew(e.currentTarget.checked)}
              disabled={busy || !session.exists}
              inline
            >
              自动续期
            </Switch>
            {renew?.enabled ? (
              renew.lastResult === 'failure' ? (
                <Tag intent={'danger'} minimal>上次续期失败</Tag>
              ) : renew.lastResult === 'success' ? (
                <Tag intent={'success'} minimal>续期正常</Tag>
              ) : (
                <Tag intent={'warning'} minimal>待首次续期</Tag>
              )
            ) : (
              <Tag minimal>已关闭</Tag>
            )}
          </div>
          <div className={'tw-flex tw-items-center tw-gap-2'}>
            <span className={'tw-text-xs tw-opacity-70'}>间隔</span>
            <HTMLSelect
              value={String(renew?.intervalHours ?? 6)}
              onChange={(e) => handleIntervalChange(e.currentTarget.value)}
              disabled={busy || !renew?.enabled}
            >
              <option value={'1'}>1 小时</option>
              <option value={'3'}>3 小时</option>
              <option value={'6'}>6 小时</option>
              <option value={'12'}>12 小时</option>
              <option value={'24'}>24 小时</option>
            </HTMLSelect>
            <Button type={'button'} icon={'refresh'} small onClick={handleRenewNow} disabled={busy || !session.exists}>
              立即续期
            </Button>
          </div>
        </div>
        <div className={'tw-text-xs tw-opacity-70 tw-mt-2'}>
          上次续期：{renew ? formatTime(renew.lastRenewAt) : '—'}
          {' ｜ '}
          下次续期：{renew?.enabled ? formatTime(renew.nextRenewAt) : '—'}
          {' ｜ '}
          累计 {renew?.runCount ?? 0} 次
          {renew && renew.failCount > 0 ? `（连续失败 ${renew.failCount} 次）` : ''}
        </div>
        {renew?.lastError && (
          <div className={'tw-text-xs tw-mt-1'} style={{ color: '#ff8041' }}>
            最近错误：{renew.lastError}
          </div>
        )}
        <div className={'tw-text-xs tw-opacity-60 tw-mt-1'}>
          开启后 Web 服务会按间隔自动刷新 token；失败时 30 分钟后重试，连续失败会在日志中提示重新导入 passToken。
        </div>
      </div>

      <div className={'tw-flex tw-items-center tw-gap-2 tw-mb-3'}>
        <InputGroup
          className={'tw-flex-1'}
          type={'password'}
          placeholder={'粘贴 passToken（不会显示在界面或日志中）'}
          value={token}
          onValueChange={setToken}
          disabled={busy}
        />
        <Button type={'button'} icon={'import'} intent={'primary'} onClick={handleImport} disabled={busy}>
          导入
        </Button>
      </div>

      <div className={'tw-flex tw-items-center tw-gap-2'}>
        <Button type={'button'} icon={'path'} onClick={handleVerify} disabled={busy || !session.exists}>
          验证会话
        </Button>
        <Button type={'button'} icon={'trash'} onClick={handleClear} disabled={busy || !session.exists}>
          清除会话
        </Button>
      </div>

      {message && (
        <Callout
          className={'tw-mt-4'}
          intent={message.ok ? 'success' : 'danger'}
        >
          {message.text}
        </Callout>
      )}
    </div>
  )
}
