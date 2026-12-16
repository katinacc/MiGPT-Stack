import {
  Button,
  Card,
  FormGroup,
  HTMLSelect,
  InputGroup,
  Radio,
  RadioGroup,
} from '@blueprintjs/core'
import { produce } from 'immer'
import { MultiInput } from './components/MultiInput.js'
import { useMemo, useState } from 'react'
import { type TTSConfig } from 'mi-gpt-tts'
import { TTSVolcano } from './components/TTSVolcano.js'
import { isLocalhost } from './utils.js'

/**
 * 语音服务商预设（顶层入口，与 AI 页对齐）。
 * - 选中即切换 TTS 引擎并自动填入接口地址、模型、音色，密钥仍需手填。
 * - OpenAI / 硅基流动 / 七牛云 / MiniMax 都提供 /v1/audio/speech 端点，
 *   可直接复用底层的 openaiTTS 引擎，只需替换 baseUrl/model/speaker。
 * - mi-gpt-tts 不支持直接指定引擎，靠“音色名”反查，所以必须带上默认音色。
 */
interface TTSPreset {
  key: string
  label: string
  provider?: string // 对应 gui.ttsProvider
  baseUrl?: string
  model?: string
  speaker?: string
  docs?: string
  note?: string
}
const ttsPresets: TTSPreset[] = [
  { key: 'xiaoai', label: '默认（小爱）' },
  { key: 'edge', label: 'Edge 大声朗读', provider: 'edge', speaker: '云希' },
  { key: 'volcano', label: '火山（豆包）', provider: 'volcano', speaker: '灿灿' },
  {
    key: 'openai:OpenAI',
    label: 'OpenAI',
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'tts-1',
    speaker: 'alloy',
    docs: 'https://platform.openai.com/docs/guides/text-to-speech',
  },
  {
    key: 'openai:硅基流动',
    label: '硅基流动 (SiliconFlow)',
    provider: 'openai',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'FunAudioLLM/CosyVoice2-0.5B',
    speaker: 'FunAudioLLM/CosyVoice2-0.5B:alex',
    docs: 'https://cloud.siliconflow.cn/account/ak',
    note: '音色格式为「模型名:音色名」，请按控制台实际支持的模型与音色调整。',
  },
  {
    key: 'openai:七牛云',
    label: '七牛云',
    provider: 'openai',
    baseUrl: 'https://api.qnaigc.com/v1',
    model: 'tts-1',
    speaker: 'alloy',
    docs: 'https://developer.qiniu.com/aitokenapi/13373/aitoken-api',
    note: '请按七牛云控制台实际支持的模型与音色填写；私有 /voice/tts 接口暂不支持。',
  },
  {
    key: 'openai:MiniMax',
    label: 'MiniMax',
    provider: 'openai',
    baseUrl: 'https://api.minimaxi.com/v1',
    model: 'speech-02-hd',
    speaker: 'male-qn-qingse',
    docs: 'https://platform.minimaxi.com/user-center/basic-information/interface-key',
    note: 'MiniMax 音色请按控制台实际支持填写，此处为示例值。',
  },
  {
    key: 'openai:自定义',
    label: '自定义（OpenAI 兼容）',
    provider: 'openai',
    baseUrl: '',
    model: '',
    speaker: '',
    note: '任意提供 /v1/audio/speech 的服务均可在此手填。',
  },
  {
    key: 'custom',
    label: '自定义（HTTP 接口）',
    provider: 'custom',
    note: '自建 TTS 服务，通过 /tts.mp3 提供音频。',
  },
]

// 根据当前配置反推选中的预设，保证刷新页面后显示正确
function detectPresetKey(config: TtsConfig): string {
  const provider = config.gui?.ttsProvider
  if (provider === 'openai') {
    const baseUrl = config.tts?.openai?.baseUrl || ''
    const match = ttsPresets.find(
      (p) => p.key.startsWith('openai:') && p.baseUrl && baseUrl === p.baseUrl,
    )
    return match ? match.key : 'openai:自定义'
  }
  const found = ttsPresets.find((p) => p.provider === provider && p.key !== 'custom')
  return found ? found.key : provider === 'custom' ? 'custom' : 'xiaoai'
}

interface TtsConfig {
  config: {
    speaker: {
      tts?: string
      switchSpeakerKeywords?: string[]
    }
  }
  env: {
    AUDIO_SILENT?: string
    AUDIO_BEEP?: string
    AUDIO_ACTIVE?: string
    AUDIO_ERROR?: string
    TTS_BASE_URL?: string
  }
  tts?: TTSConfig
  gui?: {
    ttsProvider?: string
    publicURL?: string
  }
}

export function Tts(props: {
  config: TtsConfig
  onChange: (config: TtsConfig) => void
  onPublicURLTest?: (url: string) => void
  onTtsTest?: () => void
}) {
  const { config, onChange } = props

  const [tipTTS, setTipTTS] = useState<string>('default')
  const presetKey = useMemo(() => detectPresetKey(config), [config])
  const currentPreset = ttsPresets.find((p) => p.key === presetKey)

  const handlePresetChange = (key: string) => {
    const preset = ttsPresets.find((p) => p.key === key)
    if (!preset) return
    const newState = produce(config, (draft) => {
      if (!draft.gui) draft.gui = {}
      if (!draft.tts) draft.tts = {}
      // 小爱：清空自定义引擎相关字段
      if (key === 'xiaoai') {
        draft.config.speaker.tts = undefined
        draft.gui.ttsProvider = undefined
        return
      }
      draft.config.speaker.tts = 'custom'
      draft.gui.ttsProvider = preset.provider || 'custom'
      // OpenAI 兼容服务：填入地址/模型/音色，保留已填密钥
      if (preset.key.startsWith('openai:')) {
        if (!draft.tts.openai) draft.tts.openai = { apiKey: '' }
        draft.tts.openai.baseUrl = preset.baseUrl || ''
        draft.tts.openai.model = preset.model || ''
        draft.tts.defaultSpeaker = preset.speaker || ''
      }
      // Edge / 火山：只设默认音色
      if (preset.speaker && !preset.key.startsWith('openai:')) {
        draft.tts.defaultSpeaker = preset.speaker
      }
    })
    onChange(newState)
  }

  return (
    <div className={'tw-space-y-4'}>
      <Card>
        <FormGroup
          label={'语音服务商'}
          inline
          helperText={
            currentPreset?.note || '选中即自动填入接口与音色，密钥需自行填写。'
          }
        >
          <HTMLSelect
            value={presetKey}
            onChange={(event) => handlePresetChange(event.currentTarget.value)}
          >
            {ttsPresets.map((preset) => (
              <option key={preset.key} value={preset.key}>
                {preset.label}
              </option>
            ))}
          </HTMLSelect>
          {currentPreset?.docs && (
            <a
              href={currentPreset.docs}
              target={'_blank'}
              className={'tw-ml-2'}
            >
              申请密钥
            </a>
          )}
        </FormGroup>

        {/* 只要不是小爱和自定义，就需要提供公网 IP 地址及端口 */}
        {config.config.speaker.tts === 'custom' &&
          config.gui?.ttsProvider !== 'custom' && (
            <FormGroup label={'对外地址'} inline>
              <InputGroup
                required
                type={'url'}
                value={config.gui?.publicURL || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    if (!draft.gui) {
                      draft.gui = {}
                    }
                    draft.gui.publicURL = newVal === '' ? undefined : newVal
                  })
                  onChange(newState)
                }}
                rightElement={
                  <Button
                    onClick={() => {
                      const url = config.gui?.publicURL
                      if (!url) {
                        alert('请先填写对外地址')
                        return
                      }
                      if (isLocalhost(url)) {
                        alert('不能使用本地地址')
                        return
                      }
                      if (props.onPublicURLTest) {
                        props.onPublicURLTest(url)
                      } else {
                        alert(
                          '在使用 migpt-server 时才支持检测对外地址是否可用',
                        )
                      }
                    }}
                  >
                    检测
                  </Button>
                }
              />
            </FormGroup>
          )}

        {/* 火山配置项 */}
        {config.gui?.ttsProvider === 'volcano' && (
          <TTSVolcano
            value={config.tts}
            onChange={(value) => {
              const newState = produce(config, (draft) => {
                draft.tts = value
              })
              onChange(newState)
            }}
          />
        )}

        {/* edge 配置项*/}
        {config.gui?.ttsProvider === 'edge' && (
          <>
            <FormGroup label={'Trusted Token'} inline>
              <InputGroup
                required
                value={config.tts?.edge?.trustedToken || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    if (!draft.tts) {
                      draft.tts = {}
                    }
                    if (draft.tts.edge) {
                      draft.tts.edge.trustedToken = newVal
                    } else {
                      draft.tts.edge = {
                        trustedToken: newVal,
                      }
                    }
                  })
                  onChange(newState)
                }}
              />
            </FormGroup>
          </>
        )}

        {/* openai 配置项*/}
        {config.gui?.ttsProvider === 'openai' && (
          <>
            <FormGroup label={'密钥'} inline>
              <InputGroup
                required
                value={config.tts?.openai?.apiKey || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    if (!draft.tts) {
                      draft.tts = {}
                    }
                    if (draft.tts.openai) {
                      draft.tts.openai.apiKey = newVal
                    } else {
                      draft.tts.openai = {
                        apiKey: newVal,
                      }
                    }
                  })
                  onChange(newState)
                }}
              />
            </FormGroup>
            <FormGroup label={'模型'} inline>
              <InputGroup
                placeholder={'tts-1'}
                value={config.tts?.openai?.model || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    if (!draft.tts) {
                      draft.tts = {}
                    }
                    if (draft.tts.openai) {
                      draft.tts.openai.model = newVal
                    } else {
                      draft.tts.openai = {
                        apiKey: '',
                        model: newVal,
                      }
                    }
                  })
                  onChange(newState)
                }}
              />
            </FormGroup>
            <FormGroup label={'接口地址'} inline>
              <InputGroup
                placeholder={'https://api.openai.com/v1'}
                value={config.tts?.openai?.baseUrl || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    if (!draft.tts) {
                      draft.tts = {}
                    }
                    if (draft.tts.openai) {
                      draft.tts.openai.baseUrl = newVal
                    } else {
                      draft.tts.openai = {
                        apiKey: '',
                        baseUrl: newVal,
                      }
                    }
                  })
                  onChange(newState)
                }}
                rightElement={
                  <span
                    className={`tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2`}
                  >
                    /audio/speech
                  </span>
                }
              />
            </FormGroup>
          </>
        )}

        {/* 只要不是小爱和自定义，就能配置音色 */}
        {config.config.speaker.tts === 'custom' &&
          config.gui?.ttsProvider !== 'custom' && (
            <>
              <FormGroup label={'音色'} inline>
                <InputGroup
                  required
                  value={config.tts?.defaultSpeaker || ''}
                  onValueChange={(val) => {
                    onChange(
                      produce(config, (draft) => {
                        if (!draft.tts) {
                          draft.tts = {}
                        }
                        draft.tts.defaultSpeaker = val === '' ? undefined : val
                      }),
                    )
                  }}
                />
              </FormGroup>
              <FormGroup>
                <Button
                  onClick={() => {
                    if (props.onTtsTest) {
                      props.onTtsTest()
                    } else {
                      alert('在使用 migpt-server 时才支持测试语音配置')
                    }
                  }}
                >
                  测试语音配置
                </Button>
              </FormGroup>
            </>
          )}

        {/* 自定义配置项 */}
        {config.gui?.ttsProvider === 'custom' && (
          <>
            <FormGroup label={'TTS_BASE_URL'} inline>
              <InputGroup
                required
                type={'url'}
                value={config.env?.TTS_BASE_URL || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    draft.env.TTS_BASE_URL = newVal
                  })
                  onChange(newState)
                }}
                rightElement={
                  <span
                    className={
                      'tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2'
                    }
                  >
                    /tts.mp3
                  </span>
                }
              />
            </FormGroup>
          </>
        )}

        {/* 只要不是小爱，就能使用切换音色关键词 */}
        {config.config.speaker.tts === 'custom' && (
          <FormGroup label={'切换音色关键词'} inline>
            <MultiInput
              value={config.config.speaker.switchSpeakerKeywords}
              onChange={(value) => {
                const newState = produce(config, (draft) => {
                  draft.config.speaker.switchSpeakerKeywords = value
                })

                onChange(newState)
              }}
            />
          </FormGroup>
        )}
      </Card>
      <Card>
        <FormGroup label={'提示音效'} inline>
          <RadioGroup
            className={'tw-mb-0'}
            inline
            selectedValue={tipTTS}
            onChange={(event) => {
              const value = event.currentTarget.value
              setTipTTS(value)

              // 切换回 default 时，如果配置过提示音效则清空
              if (value === 'default') {
                const newState = produce(config, (draft) => {
                  Object.assign(draft.env, {
                    AUDIO_SILENT: undefined,
                    AUDIO_BEEP: undefined,
                    AUDIO_ACTIVE: undefined,
                    AUDIO_ERROR: undefined,
                  })
                })
                onChange(newState)
              }
            }}
          >
            <Radio label="默认" value={'default'} />
            <Radio label="自定义" value={'custom'} />
          </RadioGroup>
        </FormGroup>

        {tipTTS === 'custom' && (
          <>
            {/*AUDIO_SILENT*/}
            <FormGroup label={'静音音频'} inline>
              <InputGroup
                type={'url'}
                value={config.env.AUDIO_SILENT || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    draft.env.AUDIO_SILENT = newVal
                  })
                  onChange(newState)
                }}
              />
            </FormGroup>
            {/*AUDIO_BEEP*/}
            <FormGroup label={'默认提示音'} inline>
              <InputGroup
                type={'url'}
                value={config.env.AUDIO_BEEP || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    draft.env.AUDIO_BEEP = newVal
                  })
                  onChange(newState)
                }}
              />
            </FormGroup>
            {/*AUDIO_ACTIVE*/}
            <FormGroup label={'唤醒提示音'} inline>
              <InputGroup
                type={'url'}
                value={config.env.AUDIO_ACTIVE || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    draft.env.AUDIO_ACTIVE = newVal
                  })
                  onChange(newState)
                }}
              />
            </FormGroup>
            {/*AUDIO_ERROR*/}
            <FormGroup label={'出错提示音'} inline>
              <InputGroup
                type={'url'}
                value={config.env.AUDIO_ERROR || ''}
                onValueChange={(newVal) => {
                  const newState = produce(config, (draft) => {
                    draft.env.AUDIO_ERROR = newVal
                  })
                  onChange(newState)
                }}
              />
            </FormGroup>
          </>
        )}
      </Card>
    </div>
  )
}
