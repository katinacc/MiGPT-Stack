import { type InputGroupProps } from '@blueprintjs/core';
type NumberTextProps = Omit<InputGroupProps, 'value' | 'onValueChange' | 'inputMode'> & {
    value: number | null;
    onValueChange: (value: number | null) => void;
};
export declare function NumberText(props: NumberTextProps): import("react/jsx-runtime").JSX.Element;
export {};
