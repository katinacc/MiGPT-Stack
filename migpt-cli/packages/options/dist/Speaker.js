import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Card, Checkbox, Classes, FormGroup, H5, InputGroup, } from '@blueprintjs/core';
import { produce } from 'immer';
import { LotCommand } from './components/LotCommand.js';
import { MultiInput } from './components/MultiInput.js';
import { NumberText } from './components/NumberText.js';
import { ChooseSpeaker, speakers } from './components/ChooseSpeaker.js';
export function Speaker(props) {
    const { config, onChange } = props;
    const isSpeakerSelected = !!config.gui?.speakerModel;
    const isSpeakerSupport = isSpeakerSelected
        ? !!speakers.find((s) => s.name === config.gui?.speakerModel)?.options
        : true;
    const noSupportStream = config.config.speaker.streamResponse === false;
    return (_jsxs("div", { className: 'tw-space-y-4', children: [_jsx(FormGroup, { label: '选择你的音箱型号', inline: true, helperText: isSpeakerSupport ? (_jsxs(_Fragment, { children: ["\u6839\u636E\u4F60\u9009\u62E9\u7684\u578B\u53F7\uFF0C\u5C06\u4F1A\u4E3A\u4F60\u81EA\u52A8\u586B\u5199\u97F3\u7BB1\u7684\u90E8\u5206\u914D\u7F6E\u3002", _jsx("a", { href: "https://migptgui.com/docs/faqs/supports", target: '_blank', children: "\u67E5\u770B\u8BF4\u660E" })] })) : (_jsxs(_Fragment, { children: ["\u6B64\u578B\u53F7\u4E0D\u652F\u6301\u4F7F\u7528 MiGPT GUI\u3002", _jsx("a", { href: "https://migptgui.com/docs/faqs/supports", target: '_blank', children: "\u67E5\u770B\u8BF4\u660E" })] })), children: _jsx(ChooseSpeaker, { value: config.gui?.speakerModel || '', onChange: (speakerName) => {
                        const newState = produce(config, (draft) => {
                            if (!draft.gui) {
                                draft.gui = {};
                            }
                            draft.gui.speakerModel = speakerName || undefined;
                            // 不选择，代表用户自己填写
                            if (!speakerName) {
                                Object.assign(draft.config.speaker, {
                                    ttsCommand: undefined,
                                    wakeUpCommand: undefined,
                                    playingCommand: undefined,
                                    streamResponse: undefined,
                                });
                                return;
                            }
                            const speakerConfig = speakers.find((s) => s.name === speakerName);
                            if (speakerConfig) {
                                Object.assign(draft.config.speaker, speakerConfig.options || {
                                    // 没有 options，表示用户选择的型号不支持 MiGPT GUI
                                    ttsCommand: undefined,
                                    wakeUpCommand: undefined,
                                    playingCommand: undefined,
                                    streamResponse: false,
                                });
                            }
                            else {
                                alert('如果运行到这里，代码肯定出了问题：型号错误');
                            }
                        });
                        onChange(newState);
                    } }) }), _jsxs(Card, { children: [_jsx(H5, { children: "\u63A7\u5236" }), _jsx(FormGroup, { inline: true, label: '小米账号 ID', helperText: _jsxs(_Fragment, { children: [_jsx("a", { href: "https://account.xiaomi.com/fe/service/account/profile", target: '_blank', children: "\u767B\u5F55\u5C0F\u7C73\u8D26\u53F7" }), "\u540E\u5373\u53EF\u770B\u5230\u3010\u5C0F\u7C73 ID\u3011\u3002\u6CE8\u610F\uFF1A\u4E0D\u662F\u624B\u673A\u53F7\u6216\u90AE\u7BB1\u3002"] }), children: _jsx(InputGroup, { required: true, value: config.config.speaker.userId, onValueChange: (newVal) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.userId = newVal;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '小米账号密码', inline: true, children: _jsx(InputGroup, { required: true, type: 'password', value: config.config.speaker.password, onValueChange: (newVal) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.password = newVal;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { inline: true, label: '设备 ID', helperText: '小爱音箱 ID 或名称。填写你通过小爱音箱 APP 连接音箱时设置的名称即可，例如“小爱音箱Pro”。', children: _jsx(InputGroup, { required: true, value: config.config.speaker.did || '', onValueChange: (newVal) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.did = newVal;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '播放命令', inline: true, helperText: isSpeakerSelected ? '已根据你选择的型号自动填写。' : '', children: _jsx(LotCommand, { required: true, value: config.config.speaker.ttsCommand, count: 2, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.ttsCommand = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '唤醒命令', inline: true, helperText: isSpeakerSelected ? '已根据你选择的型号自动填写。' : '', children: _jsx(LotCommand, { required: true, value: config.config.speaker.wakeUpCommand, count: 2, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.wakeUpCommand = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '播放检测命令', inline: true, helperText: isSpeakerSelected ? '已根据你选择的型号自动填写。' : '', children: _jsx(LotCommand, { value: config.config.speaker.playingCommand, count: 3, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.playingCommand = value;
                                });
                                onChange(newState);
                            } }) }), props.controlExtra && _jsx("div", { className: 'tw-mt-4', children: props.controlExtra })] }), _jsxs(Card, { children: [_jsx(H5, { children: "\u5355\u6B21\u5BF9\u8BDD" }), _jsxs("p", { className: Classes.TEXT_MUTED + ' ' + Classes.TEXT_SMALL, children: ["\u201C\u5355\u6B21\u5BF9\u8BDD\u201D\u7684\u8BF4\u660E\u89C1\uFF1A", _jsx("a", { href: "https://migptgui.com/docs/faqs/wakeup", target: '_blank', children: "\u5982\u4F55\u8C03\u7528 AI \u8FDB\u884C\u56DE\u7B54\uFF1F" })] }), _jsx(FormGroup, { label: '调用 AI 关键词', inline: true, children: _jsx(MultiInput, { value: config.config.speaker.callAIKeywords, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.callAIKeywords = value;
                                });
                                onChange(newState);
                            } }) })] }), _jsxs(Card, { children: [_jsx(H5, { children: "\u8FDE\u7EED\u5BF9\u8BDD\uFF08\u5524\u9192\u6A21\u5F0F\uFF09" }), _jsxs("p", { className: Classes.TEXT_MUTED + ' ' + Classes.TEXT_SMALL, children: ["\u201C\u8FDE\u7EED\u5BF9\u8BDD\u201D\u7684\u8BF4\u660E\u89C1\uFF1A", _jsx("a", { href: "https://migptgui.com/docs/faqs/wakeup", target: '_blank', children: "\u5982\u4F55\u8C03\u7528 AI \u8FDB\u884C\u56DE\u7B54\uFF1F" })] }), _jsx(FormGroup, { label: '是否启用', helperText: isSpeakerSelected ? '已根据你选择的型号自动填写。' : undefined, inline: true, children: _jsx(Checkbox, { checked: config.config.speaker.streamResponse == null
                                ? true
                                : config.config.speaker.streamResponse, onChange: (event) => {
                                const newVal = event.target.checked;
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.streamResponse = newVal ? undefined : false;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '唤醒关键词', helperText: '当消息以关键词开头时，会进入 AI 唤醒状态。AI 唤醒状态下，可以跟 AI 连续对话。', inline: true, disabled: noSupportStream, children: _jsx(MultiInput, { disabled: noSupportStream, value: config.config.speaker.wakeUpKeywords, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.wakeUpKeywords = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '退出关键词', helperText: '当消息以关键词开头时，会退出 AI 唤醒状态。', inline: true, disabled: noSupportStream, children: _jsx(MultiInput, { disabled: noSupportStream, value: config.config.speaker.exitKeywords, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.exitKeywords = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '自动退出时间', helperText: '连续对话时，无响应多久后自动退出。', inline: true, disabled: noSupportStream, children: _jsx(NumberText, { disabled: noSupportStream, placeholder: '30', value: config.config.speaker.exitKeepAliveAfter == null
                                ? null
                                : config.config.speaker.exitKeepAliveAfter, min: 1, pattern: '\\d+', onValueChange: (newVal) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.exitKeepAliveAfter =
                                        newVal == null ? undefined : newVal;
                                });
                                onChange(newState);
                            }, rightElement: _jsx("span", { className: "tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2", children: "\u79D2" }) }) }), _jsx(FormGroup, { disabled: noSupportStream, label: '检测 1', helperText: '连续对话时，播放状态检测间隔。调小此值可以降低小爱回复之间的停顿感，请酌情调节', inline: true, children: _jsx(NumberText, { disabled: noSupportStream, placeholder: '1000', value: config.config.speaker.checkInterval == null
                                ? null
                                : config.config.speaker.checkInterval, min: 500, pattern: '\\d+', onValueChange: (newVal) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.checkInterval =
                                        newVal == null ? undefined : newVal;
                                });
                                onChange(newState);
                            }, rightElement: _jsx("span", { className: "tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2", children: "\u6BEB\u79D2" }) }) }), _jsx(FormGroup, { disabled: noSupportStream, label: '检测 2', helperText: '连续对话时，下发 TTS 指令多长时间后开始检测设备播放状态。最好不要低于 1 秒。）', inline: true, children: _jsx(NumberText, { disabled: noSupportStream, placeholder: '3', value: config.config.speaker.checkTTSStatusAfter == null
                                ? null
                                : config.config.speaker.checkTTSStatusAfter, min: 1, pattern: '\\d+', onValueChange: (newVal) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.checkTTSStatusAfter =
                                        newVal == null ? undefined : newVal;
                                });
                                onChange(newState);
                            }, rightElement: _jsx("span", { className: "tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2", children: "\u79D2" }) }) })] }), _jsxs(Card, { children: [_jsx(H5, { children: "\u63D0\u793A\u8BED" }), _jsx(FormGroup, { label: '进入 AI', helperText: '进入 AI 唤醒模式时的提示语。', inline: true, children: _jsx(MultiInput, { value: config.config.speaker.onEnterAI, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.onEnterAI = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: '退出 AI', helperText: '退出 AI 唤醒模式时的提示语。', inline: true, children: _jsx(MultiInput, { value: config.config.speaker.onExitAI, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.onExitAI = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: 'AI 思考中', helperText: 'AI 开始回答时的提示语。', inline: true, children: _jsx(MultiInput, { value: config.config.speaker.onAIAsking, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.onAIAsking = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: 'AI 回答完毕', helperText: 'AI 结束回答时的提示语。', inline: true, children: _jsx(MultiInput, { value: config.config.speaker.onAIReplied, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.onAIReplied = value;
                                });
                                onChange(newState);
                            } }) }), _jsx(FormGroup, { label: 'AI 出错', helperText: 'AI 回答异常时的提示语。', inline: true, children: _jsx(MultiInput, { value: config.config.speaker.onAIError, onChange: (value) => {
                                const newState = produce(config, (draft) => {
                                    draft.config.speaker.onAIError = value;
                                });
                                onChange(newState);
                            } }) })] })] }));
}
