import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Characters } from './Characters.js';
import { produce } from 'immer';
import { Speaker } from './Speaker.js';
import { H3 } from '@blueprintjs/core';
import { Ai } from './Ai.js';
import { Tts } from './Tts.js';
import { Dev } from './Dev.js';
import { mergeWithUndefined } from './_utils.js';
export function Options(props) {
    const { config, onChange } = props;
    return (_jsxs("div", { className: 'tw-space-y-6', children: [_jsxs("div", { children: [_jsx(H3, { children: "\u4EBA\u8BBE" }), _jsx(Characters, { config: config.config, onChange: (characterConfig) => {
                            const newState = produce(config, (draft) => {
                                mergeWithUndefined(draft.config, characterConfig);
                            });
                            onChange(newState);
                        } })] }), _jsxs("div", { children: [_jsx(H3, { children: "\u97F3\u7BB1" }), _jsx(Speaker, { config: config, onChange: (speakerConfig) => {
                            const newState = produce(config, (draft) => {
                                mergeWithUndefined(draft, speakerConfig);
                            });
                            onChange(newState);
                        }, controlExtra: props.controlExtra })] }), _jsxs("div", { children: [_jsx(H3, { children: "AI \u670D\u52A1" }), _jsx(Ai, { config: config.env, onChange: (aiConfig) => {
                            const newState = produce(config, (draft) => {
                                Object.assign(draft.env, aiConfig);
                            });
                            onChange(newState);
                        }, onTest: props.onAiTest, testResult: props.aiTestResult, testing: props.aiTesting })] }), _jsxs("div", { children: [_jsx(H3, { children: "\u8BED\u97F3\u670D\u52A1" }), _jsx(Tts, { config: config, onChange: (ttsConfig) => {
                            const newState = produce(config, (draft) => {
                                mergeWithUndefined(draft, ttsConfig);
                            });
                            onChange(newState);
                        }, onPublicURLTest: props.onPublicURLTest, onTtsTest: props.onTtsTest })] }), _jsxs("div", { children: [_jsx(H3, { children: "\u5F00\u53D1\u4EBA\u5458\u9009\u9879" }), _jsx(Dev, { config: config.config.speaker, onChange: (newConfig) => {
                            const newState = produce(config, (draft) => {
                                Object.assign(draft.config.speaker, newConfig);
                            });
                            onChange(newState);
                        } })] })] }));
}
