import { jsx as _jsx } from "react/jsx-runtime";
import { InputGroup } from '@blueprintjs/core';
function toStr(value) {
    return value === null ? '' : String(value);
}
function toNum(value) {
    const val = value.trim();
    if (val === '') {
        return null;
    }
    return Number(val);
}
export function NumberText(props) {
    const { value, onValueChange, ...rest } = props;
    return (_jsx(InputGroup, { inputMode: 'numeric', value: toStr(value), onValueChange: (newValue) => {
            const n = toNum(newValue);
            if (Number.isNaN(n))
                return;
            onValueChange(n);
        }, ...rest }));
}
