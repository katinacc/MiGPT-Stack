import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Card, Checkbox, FormGroup } from '@blueprintjs/core';
import { produce } from 'immer';
import { NumberText } from './components/NumberText.js';
export function Dev(props) {
    const { config, onChange } = props;
    return (_jsx("div", { children: _jsxs(Card, { children: [_jsx(FormGroup, { label: '输出调试信息', inline: true, children: _jsx(Checkbox, { checked: config?.debug == null ? false : config.debug, onChange: (event) => {
                            const newVal = event.target.checked;
                            const newState = produce(config, (draft) => {
                                const inner = draft || {};
                                inner.debug = newVal || undefined;
                                return inner;
                            });
                            onChange(newState);
                        } }) }), _jsx(FormGroup, { label: '输出小米服务日志', inline: true, children: _jsx(Checkbox, { checked: config?.enableTrace == null ? false : config.enableTrace, onChange: (event) => {
                            const newVal = event.target.checked;
                            const newState = produce(config, (draft) => {
                                const inner = draft || {};
                                inner.enableTrace = newVal || undefined;
                                return inner;
                            });
                            onChange(newState);
                        } }) }), _jsx(FormGroup, { label: '网络超时时间', inline: true, children: _jsx(NumberText, { placeholder: '5000', value: config?.timeout || null, onValueChange: (newVal) => {
                            const newState = produce(config, (draft) => {
                                const inner = draft || {};
                                inner.timeout = newVal || undefined;
                                return inner;
                            });
                            onChange(newState);
                        }, rightElement: _jsx("span", { className: "tw-inline-block tw-h-[28px] tw-leading-[28px] tw-pr-2", children: "\u6BEB\u79D2" }) }) })] }) }));
}
