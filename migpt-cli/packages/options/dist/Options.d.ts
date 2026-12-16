import type { ReactNode } from 'react';
import { type GuiConfig } from './type.js';
import { type AiTestResult } from './Ai.js';
export declare function Options(props: {
    config: GuiConfig;
    onChange: (config: GuiConfig) => void;
    onPublicURLTest?: (url: string) => void;
    onTtsTest?: () => void;
    onAiTest?: () => void;
    aiTestResult?: AiTestResult | null;
    aiTesting?: boolean;
    /** 透传给 Speaker，嵌入「控制」卡片末尾的附加内容（会话管理面板） */
    controlExtra?: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
