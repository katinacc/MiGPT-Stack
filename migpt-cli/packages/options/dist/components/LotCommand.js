import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { produce } from 'immer';
import { NumberText } from './NumberText.js';
export function LotCommand(props) {
    const { required, disabled, value = [], count, onChange } = props;
    const CommandList = [];
    for (let i = 0; i < count; i++) {
        const n = value[i];
        CommandList.push(_jsx(NumberText, { disabled: disabled, className: 'tw-inline-block tw-w-[30px] tw-min-w-0', value: n == null ? null : n, required: required, pattern: '\\d+', onValueChange: (newVal) => {
                const v = produce(value, (draft) => {
                    draft[i] = newVal == null ? undefined : newVal;
                    // 把数组里的空槽填充 undefined，免得被 array.filter 隐性过滤掉
                    for (let j = 0; j < draft.length; j++) {
                        if (draft[j] == null) {
                            draft[j] = undefined;
                        }
                    }
                });
                onChange(v);
            } }, 'command-' + i));
        if (i !== count - 1) {
            CommandList.push(_jsx("span", { children: ", " }, 'split' + i));
        }
    }
    return (_jsxs("div", { children: [_jsx("span", { className: 'tw-text-2xl', children: "[ " }), CommandList, _jsx("span", { className: 'tw-text-2xl', children: " ]" })] }));
}
