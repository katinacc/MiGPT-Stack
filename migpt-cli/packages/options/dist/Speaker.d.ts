import type { ReactNode } from 'react';
import { type SpeakerConfig } from './type.js';
interface SpeakerPropsConfig {
    config: {
        speaker: SpeakerConfig;
    };
    gui?: {
        speakerModel?: string;
    };
}
export declare function Speaker(props: {
    config: {
        config: {
            speaker: SpeakerConfig;
        };
        gui?: {
            speakerModel?: string;
        };
    };
    onChange: (config: SpeakerPropsConfig) => void;
    /** 嵌入「控制」卡片末尾的附加内容（会话管理面板） */
    controlExtra?: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
export {};
