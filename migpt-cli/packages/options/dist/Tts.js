import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Button, Card, FormGroup, HTMLSelect, InputGroup, Radio, RadioGroup, } from '@blueprintjs/core';
import { produce } from 'immer';
import { MultiInput } from './components/MultiInput.js';
import { useMemo, useState } from 'react';
import { TTSVolcano } from './components/TTSVolcano.js';
import { isLocalhost } from './utils.js';
const ttsPresets = [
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
];
// 根据当前配置反推选中的预设，保证刷新页面后显示正确
function detectPresetKey(config) {
    const provider = config.gui?.ttsProvider;
    if (provider === 'openai') {
        const baseUrl = config.tts?.openai?.baseUrl || '';
        const match = ttsPresets.find((p) => p.key.startsWith('openai:') && p.baseUrl && baseUrl === p.baseUrl);
        return match ? match.key : 'openai:自定义';
    }
    const found = ttsPresets.find((p) => p.provider === provider && p.key !== 'custom');
    return found ? found.key : provider === 'custom' ? 'custom' : 'xiaoai';
}
export function Tts(props) {
    const { config, onChange } = props;
    const [tipTTS, setTipTTS] = useState('default');
    const presetKey = useMemo(() => detectPresetKey(config), [config]);
    const currentPreset = ttsPresets.find((p) => p.key === presetKey);
    const handlePresetChange = (key) => {
        const preset = ttsPresets.find((p) => p.key === key);
        if (!preset)
            return;
        const newState = produce(config, (draft) => {
            if (!draft.gui)
                draft.gui = {};
            if (!draft.tts)
                draft.tts = {};
            // 小爱：清空自定义引擎相关字段
            if (key === 'xiaoai') {
                draft.config.speaker.tts = undefined;
                draft.gui.ttsProvider = undefined;
                return;
            }
            draft.config.speaker.tts = 'custom';
            draft.gui.ttsProvider = preset.provider || 'custom';
            // OpenAI 兼容服务：填入地址/模型/音色，保留已填密钥
            if (preset.key.startsWith('openai:')) {
                if (!draft.tts.openai)
                    draft.tts.openai = { apiKey: '' };
                draft.tts.openai.baseUrl = preset.baseUrl || '';
                draft.tts.openai.model = preset.model || '';
                draft.tts.defaultSpeaker = preset.speaker || '';
            }
            // Edge / 火山：只设默认音色
            if (preset.speaker && !preset.key.startsWith('openai:')) {
                draft.tts.defaultSpeaker = preset.speaker;
            }
        });
        onChange(newState);
    };
    return (_jsxs("div", { className: 'tw-space-y-4', children: [_jsxs(Card, { children: [_jsxs(FormGroup, { label: '语音服务商', inline: true, helperText: currentPreset?.note || '选中即自动填入接口与音色，密钥需自行填写。', children: [_jsx(HTMLSelect, { value: presetKey, onChange: (event) => handlePresetChange(event.currentTarget.value), children: ttsPresets.map((preset) => (_jsx("option", { value: preset.key, children: preset.label }, preset.key))) }), currentPreset?.docs && (_jsx("a", { href: currentPreset.docs, target: '_blank', className: 'tw-ml-2', children: "\u7533\u8BF7\u5BC6\u94A5" }))] }), config.config.speaker.tts === 'custom' &&
                        config.gui?.ttsProvider !== 'custom' && (_jsx(FormGroup, { label: '对外地址', inline: true, children: _jsx(InputGroup, { required: true, type: 'url', value: config.gui?.publicURL || '', onValueChange: (newVal) => {
                                const newState = produce(config, (draft) => {
                                    if (!draft.gui) {
                                        draft.gui = {};
                                    }
                                    draft.gui.publicURL = newVal === '' ? undefined : newVal;
                                });
                                onChange(newState);
                            }, rightElement: _jsx(Button, { onClick: () => {
                                    const url = config.gui?.publicURL;
                                    if (!url) {
                                        alert('请先填写对外地址');
                                        return;
                                    }
                                    if (isLocalhost(url)) {
                                        alert('不能使用本地地址');
                                        return;
                                    }
                                    if (props.onPublicURLTest) {
                                        props.onPublicURLTest(url);
                                    }
                                    else {
                                        alert('在使用 migpt-server 时才支持检测对外地址是否可用');
                                    }
                                }, children: "\u68C0\u6D4B" }) }) })), config.gui?.ttsProvider === 'volcano' && (_jsx(TTSVolcano, { value: config.tts, onChange: (value) => {
                            const newState = produce(config, (draft) => {
                                draft.tts = value;
                            });
                            onChange(newState);
                        } })), config.gui?.ttsProvider === 'edge' && (_jsx(_Fragment, { children: _jsx(FormGroup, { label: 'Trusted Token', inline: true, children: _jsx(InputGroup, { required: true, value: config.tts?.edge?.trustedToken || '', onValueChange: (newVal) => {
                                    const newState = produce(config, (draft) => {
                                        if (!draft.tts) {
                                            draft.tts = {};
                                        }
                                        if (draft.tts.edge) {
                                            draft.tts.edge.trustedToken = newVal;
                                        }
                                        else {
                                            draft.tts.edge = {
                                                trustedToken: newVal,
                                            };
                                        }
                                    });
                                    onChange(newState);
                                } }) }) })), config.gui?.ttsProvider === 'openai' && (_jsxs(_Fragment, { children: [_jsx(FormGroup, { label: '密钥', inline: true, children: _jsx(InputGroup, { required: true, value: config.tts?.openai?.apiKey || '', onValueChange: (newVal) => {
                                        const newState = produce(config, (draft) => {
                                            if (!draft.tts) {
                                                draft.tts = {};
                                            }
                                            if (draft.tts.openai) {
                                                draft.tts.openai.apiKey = newVal;
                                            }
                                            else {
                                                draft.tts.openai = {
                                                    apiKey: newVal,
                                                };
                                            }
                                        });
                                        onChange(newState);
                                    } }) }), _jsx(FormGroup, { label: '模型', inline: true, children: _jsx(InputGroup, { placeholder: 'tts-1', value: config.tts?.openai?.model || '', onValueChange: (newVal) => {
                                        const newState = produce(config, (draft) => {
                                            if (!draft.tts) {
                                                draft.tts = {};
                                            }
                                            if (draft.tts.openai) {
                                                draft.tts.openai.model = newVal;
                                            }
                                            else {
                                                draft.tts.openai = {
                                                    apiKey: '',
                                                    model: newVal,
                                                };
                                            }
                                        });
                                        onChange(newState);
                                    } }) }), _jsx(FormGroup, { label: '接口地址', inline: true, children: _jsx(InputGroup, { placeholder: 'https://api.openai.com/v1', value: config.tts?.openai?.baseUrl || '', onValueChange: (newVal) => {
                                        const newState = produce(config, (draft) => {
                                            if (!draft.tts) {
                                                draft.tts = {};
                                            }
                                            if (draft.tts.openai) {
                                                draft.tts.openai.baseUrl = newVal;
                                            }
                                            else {
                                                draft.tts.openai = {
                                                    apiKey: '',
                                                    baseUrl: newVal,
                                                };
                                            }
                                        });
                                        onChange(newState);
                                    }, rightElement: _jsx("span", { className: `tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2`, children: "/audio/speech" }) }) })] })), config.config.speaker.tts === 'custom' &&
                        config.gui?.ttsProvider !== 'custom' && (_jsxs(_Fragment, { children: [_jsx(FormGroup, { label: '音色', inline: true, children: _jsx(InputGroup, { required: true, value: config.tts?.defaultSpeaker || '', onValueChange: (val) => {
                                        onChange(produce(config, (draft) => {
                                            if (!draft.tts) {
                                                draft.tts = {};
                                            }
                                            draft.tts.defaultSpeaker = val === '' ? undefined : val;
                                        }));
                                    } }) }), _jsx(FormGroup, { children: _jsx(Button, { onClick: () => {
                                        if (props.onTtsTest) {
                                            props.onTtsTest();
                                        }
                                        else {
                                            alert('在使用 migpt-server 时才支持测试语音配置');
                                        }
                                    }, children: "\u6D4B\u8BD5\u8BED\u97F3\u914D\u7F6E" }) })] })), config.gui?.ttsProvider === 'custom' && (_jsx(_Fragment, { children: _jsx(FormGroup, { label: 'TTS_BASE_URL', inline: true, children: _jsx(InputGroup, { required: true, type: 'url', value: config.env?.TTS_BASE_URL || '', onValueChange: (newVal) => {
                                    const newState = produce(config, (draft) => {
                                        draft.env.TTS_BASE_URL = newVal;
                                    });
                                    onChange(newState);
                                }, rightElement: _jsx("span", { className: 'tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2', children: "/tts.mp3" }) }) }) })), config.config.speaker.tts === 'custom' && (_jsx(FormGroup, { label: '切换音色关键词', inline: true, children: _jsx(MultiInput, { value: config.config.speaker.switchSpeakerKeywords, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.switchSpeakerKeywords = value;
                                });
                                onChange(newState);
                            } }) }))] }), _jsxs(Card, { children: [_jsx(FormGroup, { label: '提示音效', inline: true, children: _jsxs(RadioGroup, { className: 'tw-mb-0', inline: true, selectedValue: tipTTS, onChange: (event) => {
                                const value = event.currentTarget.value;
                                setTipTTS(value);
                                // 切换回 default 时，如果配置过提示音效则清空
                                if (value === 'default') {
                                    const newState = produce(config, (draft) => {
                                        Object.assign(draft.env, {
                                            AUDIO_SILENT: undefined,
                                            AUDIO_BEEP: undefined,
                                            AUDIO_ACTIVE: undefined,
                                            AUDIO_ERROR: undefined,
                                        });
                                    });
                                    onChange(newState);
                                }
                            }, children: [_jsx(Radio, { label: "\u9ED8\u8BA4", value: 'default' }), _jsx(Radio, { label: "\u81EA\u5B9A\u4E49", value: 'custom' })] }) }), tipTTS === 'custom' && (_jsxs(_Fragment, { children: [_jsx(FormGroup, { label: '静音音频', inline: true, children: _jsx(InputGroup, { type: 'url', value: config.env.AUDIO_SILENT || '', onValueChange: (newVal) => {
                                        const newState = produce(config, (draft) => {
                                            draft.env.AUDIO_SILENT = newVal;
                                        });
                                        onChange(newState);
                                    } }) }), _jsx(FormGroup, { label: '默认提示音', inline: true, children: _jsx(InputGroup, { type: 'url', value: config.env.AUDIO_BEEP || '', onValueChange: (newVal) => {
                                        const newState = produce(config, (draft) => {
                                            draft.env.AUDIO_BEEP = newVal;
                                        });
                                        onChange(newState);
                                    } }) }), _jsx(FormGroup, { label: '唤醒提示音', inline: true, children: _jsx(InputGroup, { type: 'url', value: config.env.AUDIO_ACTIVE || '', onValueChange: (newVal) => {
                                        const newState = produce(config, (draft) => {
                                            draft.env.AUDIO_ACTIVE = newVal;
                                        });
                                        onChange(newState);
                                    } }) }), _jsx(FormGroup, { label: '出错提示音', inline: true, children: _jsx(InputGroup, { type: 'url', value: config.env.AUDIO_ERROR || '', onValueChange: (newVal) => {
                                        const newState = produce(config, (draft) => {
                                            draft.env.AUDIO_ERROR = newVal;
                                        });
                                        onChange(newState);
                                    } }) })] }))] })] }));
}
