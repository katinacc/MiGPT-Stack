import {
  Options,
  defaults,
  exportJSON,
  importJSON,
  normalize,
  type GuiConfig,
} from '@migptgui/options'
import {
  Alignment,
  AnchorButton,
  Button,
  ButtonGroup,
  FocusStyleManager,
  Navbar,
} from '@blueprintjs/core'
import { useEffect, useState } from 'react'
import * as apis from './apis.ts'
import { Logs } from './Logs.tsx'
import { Session } from './Session.tsx'
import type { AiTestResult } from '@migptgui/options'
import _debounce from 'lodash/debounce.js'
import _pick from 'lodash/pick.js'

const saveConfigDebounced = _debounce(apis.saveConfig, 1000)

FocusStyleManager.onlyShowFocusOnTabs()

export function App() {
  const [config, setConfig] = useState(defaults)

  const [formEle, setFormEle] = useState<HTMLFormElement | null>()

  // 视图切换：配置 / 日志（会话面板已整合进配置页的音箱区块）
  const [view, setView] = useState<'config' | 'logs'>('config')

  // 机器人运行状态（用于日志面板指示）
  const [running, setRunning] = useState(false)
  useEffect(() => {
    const refresh = () => {
      apis.getStatus().then(
        (res: { running: boolean }) => setRunning(!!res.running),
        () => {},
      )
    }
    refresh()
    const timer = window.setInterval(refresh, 2000)
    return () => window.clearInterval(timer)
  }, [])

  // AI 连接测试
  const [aiTesting, setAiTesting] = useState(false)
  const [aiTestResult, setAiTestResult] = useState<AiTestResult | null>(null)
  const handleAiTest = () => {
    setAiTesting(true)
    setAiTestResult(null)
    apis.testAI(config.env).then(
      (res) => {
        setAiTestResult(res)
        setAiTesting(false)
      },
      (err) => {
        setAiTestResult({
          success: false,
          message: '测试失败：' + err,
        })
        setAiTesting(false)
      },
    )
  }

  // 导出完整备份（配置 + 会话凭据 + 自动续期）
  const handleExport = () => {
    apis.exportBackup().then(
      (backup) => {
        const d = new Date(backup.exportedAt || Date.now())
        const stamp = d.toISOString().replace(/[:.]/g, '-').slice(0, 19)
        exportJSON(backup, `migptgui-backup-${stamp}.json`)
        alert(
          '已导出完整备份（含配置、会话凭据与自动续期设置）。\n' +
            '文件内含 passToken，等同登录态，请妥善保管、勿外传。',
        )
      },
      (err) => alert('导出失败：' + err),
    )
  }

  // 导入备份（自动识别完整备份 / 旧版纯配置）
  const handleImport = () => {
    importJSON().then(
      (json: unknown) => {
        apis.importBackup(json).then(
          (res) => {
            if (!res.success) {
              alert('导入失败：' + (res.error || '未知错误'))
              return
            }
            // 从备份中取回 GUI 配置并规范化，补全缺失字段
            const raw = json as Record<string, unknown>
            const cfg = (raw && 'config' in raw ? raw.config : raw) as GuiConfig
            if (cfg && typeof cfg === 'object') {
              setConfig(normalize(cfg))
            }
            const hasSession = res.imported?.includes('session')
            alert(
              `导入成功：已恢复 ${res.imported?.join('、') || '配置'}。\n` +
                (hasSession
                  ? '会话凭据已恢复，请点击「停止」再「启动」以使用新会话。\n'
                  : '') +
                (res.warning && !hasSession ? res.warning : ''),
            )
          },
          (err) => alert('导入失败：' + err),
        )
      },
      () => {},
    )
  }

  // 读取配置
  useEffect(() => {
    apis.getConfig().then((config) => {
      if (config) {
        setConfig(config)
      }
    })
  }, [])

  // 保存配置
  useEffect(() => {
    if (config !== defaults) {
      saveConfigDebounced(config)
    }
  }, [config])

  return (
    <>
      <Navbar fixedToTop>
        <Navbar.Group align={Alignment.LEFT}>
          <Navbar.Heading>MiGPT 控制面板</Navbar.Heading>
          <Navbar.Divider />
          <div className={'tw-space-x-2'}>
            <ButtonGroup>
              <Button
                icon={'play'}
                onClick={() => {
                  if (!formEle) return
                  formEle.requestSubmit()
                }}
              >
                启动
              </Button>
              <Button
                icon={'stop'}
                onClick={() => {
                  apis.stop().then(
                    () => {
                      alert('停止成功！')
                    },
                    (err) => {
                      alert('停止失败！' + err)
                    },
                  )
                }}
              >
                停止
              </Button>
              <Button
                icon={'reset'}
                onClick={() => {
                  if (
                    !window.confirm(
                      '确定要重置吗？\n\n这将清空所有配置（控制/AI/语音/人设）、小米会话与自动续期设置，并停止机器人。\n此操作不可撤销，重置后需重新填写配置并导入会话才能再次启动。',
                    )
                  ) {
                    return
                  }
                  apis.reset().then(
                    (response) => {
                      if (response.success) {
                        // 取消可能排队中的保存，避免旧配置在重置后被写回
                        saveConfigDebounced.cancel()
                        // 直接用 defaults 引用：config === defaults，自动保存不会把空配置写回文件
                        setConfig(defaults)
                        setRunning(false)
                        alert('重置成功！配置与会话已清空，机器人已停止。')
                      } else {
                        alert(
                          '重置失败！\n' +
                            JSON.stringify(response.error, null, 2),
                        )
                      }
                    },
                    (err) => {
                      alert('重置失败！' + err)
                    },
                  )
                }}
              >
                重置
              </Button>
            </ButtonGroup>
            <ButtonGroup>
              <Button
                icon={'cog'}
                active={view === 'config'}
                onClick={() => setView('config')}
              >
                配置
              </Button>
              <Button
                icon={'console'}
                active={view === 'logs'}
                onClick={() => setView('logs')}
              >
                日志
              </Button>
            </ButtonGroup>
            <ButtonGroup>
              <Button
                icon={'import'}
                onClick={handleImport}
              >
                导入
              </Button>
              <Button
                icon={'export'}
                onClick={handleExport}
              >
                导出
              </Button>
              <AnchorButton
                icon={'document'}
                href={'https://migptgui.com/docs/options/'}
                intent={'primary'}
                target={'_blank'}
              >
                配置项详解
              </AnchorButton>
            </ButtonGroup>
          </div>
        </Navbar.Group>
      </Navbar>
      <div className={'tw-flex'}>
        <div className={'tw-flex-initial'}>
          {/*todo: 未来开发多机器人功能时作为机器人列表*/}
        </div>
        <main className={'tw-flex-1 tw-p-4'}>
          {view === 'logs' && <Logs running={running} />}
          <form
            ref={setFormEle}
            style={{ display: view === 'config' ? undefined : 'none' }}
            onSubmit={(event) => {
                event.preventDefault()
                apis.run(config).then(
                  () => {
                    setRunning(true)
                    alert('启动成功！可切换到「日志」页签查看运行输出。')
                  },
                  (err) => {
                    alert('启动失败！' + err)
                  },
                )
              }}
            >
              <Options
                config={config}
                onChange={(config) => {
                  // console.log('config and stripped config', config, strip(config))
                  setConfig(config)
                }}
                onPublicURLTest={(url) => {
                  apis.testPublicURL(url).then(
                    (res) => {
                      if (res.success) {
                        alert('测试成功。')
                      } else {
                        alert('测试失败。')
                      }
                    },
                    (err) => {
                      alert('测试失败。' + err)
                    },
                  )
                }}
                onTtsTest={() => {
                  if (!config.tts || !config.gui?.ttsProvider) {
                    alert('请先完成 TTS 引擎配置。')
                    return
                  }

                  const testTtsConfig = _pick(config.tts, [
                    config.gui.ttsProvider,
                    'defaultSpeaker',
                  ])

                  apis.testTts(testTtsConfig).then(
                    () => {
                      // alert('测试成功。')
                    },
                    (err) => {
                      alert('测试失败。' + err)
                    },
                  )
                }}
                onAiTest={handleAiTest}
                aiTestResult={aiTestResult}
                aiTesting={aiTesting}
                controlExtra={<Session running={running} />}
              />
          </form>
        </main>
      </div>
    </>
  )
}
