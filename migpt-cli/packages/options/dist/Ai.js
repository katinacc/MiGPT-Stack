import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Button, Callout, Card, FormGroup, InputGroup } from '@blueprintjs/core';
import { produce } from 'immer';
import { ChooseAI, ais } from './components/ChooseAI.js';
import { useState } from 'react';
export function Ai(props) {
    const { config, onChange, onTest, testResult, testing } = props;
    const [selectedAIName, setSelectedAIName] = useState(null);
    const selectedAI = ais.find((ai) => ai.name === selectedAIName);
    return (_jsxs(Card, { children: [_jsx(FormGroup, { inline: true, label: '选择 AI 服务', helperText: _jsxs(_Fragment, { children: ["\u6839\u636E\u4F60\u9009\u62E9\u7684\u670D\u52A1\uFF0C\u5C06\u4F1A\u81EA\u52A8\u586B\u5199\u90E8\u5206 AI \u914D\u7F6E\u3002", _jsx("a", { href: "https://migptgui.com/docs/apply/", target: '_blank', children: "\u67E5\u770B\u8BF4\u660E" })] }), children: _jsx(ChooseAI, { value: selectedAIName, onChange: (name) => {
                        setSelectedAIName(name);
                        if (name == null) {
                            if (config) {
                                const newState = produce(config, (draft) => {
                                    if (draft) {
                                        draft.OPENAI_BASE_URL = undefined;
                                        draft.OPENAI_API_KEY = undefined;
                                        draft.OPENAI_MODEL = undefined;
                                    }
                                });
                                onChange(newState);
                            }
                            return;
                        }
                        const ai = ais.find((ai) => ai.name === name);
                        if (ai) {
                            const newState = produce(config, (draft) => {
                                const c = draft || {};
                                c.OPENAI_BASE_URL = ai.urlAPI;
                                c.OPENAI_MODEL = ai.models?.[0];
                                return c;
                            });
                            onChange(newState);
                        }
                    } }) }), _jsx(FormGroup, { label: '接口地址', inline: true, children: _jsx(InputGroup, { required: true, type: 'url', value: config?.OPENAI_BASE_URL || '', onValueChange: (newVal) => {
                        const newState = produce(config, (draft) => {
                            if (draft) {
                                draft.OPENAI_BASE_URL = newVal;
                            }
                            else {
                                return { OPENAI_BASE_URL: newVal };
                            }
                        });
                        onChange(newState);
                    }, rightElement: _jsx("span", { className: `tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2`, children: "/chat/completions" }) }) }), _jsx(FormGroup, { label: '密钥', inline: true, helperText: selectedAI ? (_jsx(_Fragment, { children: _jsx("a", { href: selectedAI.urlDocs, target: '_blank', children: "\u70B9\u51FB\u67E5\u770B\u7533\u8BF7\u6B65\u9AA4" }) })) : undefined, children: _jsx(InputGroup, { required: true, value: config?.OPENAI_API_KEY || '', onValueChange: (newVal) => {
                        const newState = produce(config, (draft) => {
                            if (draft) {
                                draft.OPENAI_API_KEY = newVal;
                            }
                            else {
                                return { OPENAI_API_KEY: newVal };
                            }
                        });
                        onChange(newState);
                    } }) }), _jsx(FormGroup, { label: '模型', inline: true, helperText: selectedAI ? (_jsxs(_Fragment, { children: [selectedAI.models && selectedAI.models.length > 1 && (_jsxs(_Fragment, { children: ["\u5E38\u7528\u6A21\u578B\uFF1A", selectedAI.models.map((model, i) => (_jsxs("span", { children: [_jsx("a", { onClick: () => {
                                                const newState = produce(config, (draft) => {
                                                    if (draft) {
                                                        draft.OPENAI_MODEL = model;
                                                    }
                                                    else {
                                                        return { OPENAI_MODEL: model };
                                                    }
                                                });
                                                onChange(newState);
                                            }, children: model }), i === selectedAI.models.length - 1 ? '' : '、'] }, model)))] })), selectedAI.name === '豆包' && (_jsxs(_Fragment, { children: ["\u8C46\u5305\u9700\u8981\u586B\u5199\u63A5\u5165\u70B9 ID\uFF0C", _jsx("a", { href: "https://migptgui.com/docs/apply/doubao#create-endpoint", target: '_blank', children: "\u67E5\u770B\u8BF4\u660E" })] }))] })) : undefined, children: _jsx(InputGroup, { required: true, value: config?.OPENAI_MODEL || '', onValueChange: (newVal) => {
                        const newState = produce(config, (draft) => {
                            if (draft) {
                                draft.OPENAI_MODEL = newVal;
                            }
                            else {
                                return { OPENAI_MODEL: newVal };
                            }
                        });
                        onChange(newState);
                    } }) }), !selectedAIName && (_jsx(FormGroup, { label: 'Azure 密钥', inline: true, children: _jsx(InputGroup, { placeholder: '不使用 Azure OpenAI 服务请留空', value: config?.AZURE_OPENAI_API_KEY || '', onValueChange: (newVal) => {
                        const newState = produce(config, (draft) => {
                            if (draft) {
                                draft.AZURE_OPENAI_API_KEY = newVal;
                            }
                            else {
                                return { AZURE_OPENAI_API_KEY: newVal };
                            }
                        });
                        onChange(newState);
                    } }) })), _jsx(FormGroup, { label: '连接测试', inline: true, helperText: '使用上方配置发起一次真实请求，验证接口是否可用。', children: _jsx(Button, { icon: 'flash', loading: testing, disabled: !onTest || testing, onClick: () => onTest?.(), children: "\u6D4B\u8BD5\u8FDE\u63A5" }) }), testResult && (_jsxs(Callout, { intent: testResult.success ? 'success' : 'danger', title: testResult.message, children: [testResult.success && testResult.reply && (_jsxs("div", { className: 'tw-mt-1', children: [_jsx("b", { children: "\u6A21\u578B\u56DE\u590D\uFF1A" }), testResult.reply] })), testResult.elapsedMs != null && (_jsxs("div", { className: 'tw-mt-1 tw-opacity-70', children: ["\u8017\u65F6 ", testResult.elapsedMs, " ms"] }))] }))] }));
}
