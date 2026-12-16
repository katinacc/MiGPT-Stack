import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button, Classes, InputGroup, UL } from '@blueprintjs/core';
export function MultiInput(props) {
    const { required, value = [], onChange, disabled } = props;
    const count = value.length || 1;
    const CommandList = [];
    for (let i = 0; i < count; i++) {
        const s = value[i] || '';
        CommandList.push(_jsxs("li", { children: [_jsx(InputGroup, { disabled: disabled, className: 'tw-inline-block', value: s, required: required, onValueChange: (newVal) => {
                        const v = [...value];
                        v[i] = newVal;
                        onChange(v);
                    } }), _jsx(Button, { disabled: disabled || count <= 1, icon: 'delete', className: 'tw-ml-1', onClick: () => {
                        const v = [...value];
                        v.splice(i, 1);
                        onChange(v);
                    }, children: "\u5220\u9664" })] }, 'text-' + i));
    }
    return (_jsx("div", { children: _jsxs(UL, { className: Classes.LIST_UNSTYLED + ' tw-space-y-1', children: [CommandList, _jsx("li", { children: _jsx(Button, { icon: 'add', disabled: disabled, onClick: () => {
                            onChange([...value, '']);
                        }, children: "\u6DFB\u52A0" }) })] }) }));
}
