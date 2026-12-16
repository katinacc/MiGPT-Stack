import { type GuiConfig } from './type.js';
type ProfileConfig = Pick<GuiConfig['config'], 'systemTemplate' | 'master' | 'room' | 'bot'>;
export declare function Characters(props: {
    config: ProfileConfig;
    onChange: (pc: ProfileConfig) => void;
}): import("react/jsx-runtime").JSX.Element;
export {};
