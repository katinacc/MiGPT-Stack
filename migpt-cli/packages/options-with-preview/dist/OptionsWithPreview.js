import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Options, exportFile, defaults, strip, } from '@migptgui/options';
import { Tabs, Tab, Button, TextArea } from '@blueprintjs/core';
function toWholeConfig(config) {
    return JSON.stringify(config, null, 2);
}
function envToTxt(config) {
    return Object.entries(Object.assign({
        OPENAI_API_KEY: '',
        OPENAI_MODEL: '',
        OPENAI_BASE_URL: '',
    }, config.env))
        .map(([key, value]) => `${key}=${value}`)
        .join('\n');
}
function jsonTojs(config) {
    return `export default ${JSON.stringify(config.config, null, 2)}`;
}
export function OptionsWithPreview() {
    const [config, setConfig] = useState(defaults);
    const [tabId, setTabId] = useState('whole');
    const [fileName, setFileName] = useState('migptgui.json');
    const [textAreaValue, setTextareaValue] = useState('');
    useEffect(() => {
        if (tabId === 'whole') {
            setFileName('migptgui.json');
            setTextareaValue(toWholeConfig(strip(config)));
        }
        else if (tabId == 'config') {
            setFileName('.migpt.js');
            setTextareaValue(jsonTojs(strip(config)));
        }
        else {
            setFileName('.env');
            setTextareaValue(envToTxt(strip(config)));
        }
    }, [tabId, config]);
    const [formEle, setFormEle] = useState();
    return (_jsxs("div", { className: 'gui-web-main', children: [_jsx("form", { className: 'gui-web-form', ref: setFormEle, onSubmit: (e) => {
                    e.preventDefault();
                }, children: _jsx(Options, { config: config, onChange: (newConfig) => setConfig(newConfig) }) }), _jsxs("div", { className: 'gui-web-preview', children: [_jsxs("div", { className: 'gui-web-preview-head', children: [_jsxs(Tabs, { large: true, id: "gui-web-pre-tabs", selectedTabId: tabId, onChange: (newTabId) => setTabId(newTabId), children: [_jsx(Tab, { id: "whole", title: "migptgui.json" }), _jsx(Tab, { id: "config", title: ".migpt.js" }), _jsx(Tab, { id: "env", title: ".env" })] }), _jsxs("div", { children: [_jsx(Button, { onClick: () => {
                                            if (formEle?.checkValidity()) {
                                                alert('已填写完整。');
                                            }
                                            else {
                                                formEle?.reportValidity();
                                            }
                                        }, children: "\u68C0\u9A8C" }), _jsxs(Button, { intent: 'primary', onClick: () => {
                                            exportFile([textAreaValue], {
                                                name: fileName,
                                                type: tabId === 'whole'
                                                    ? 'application/json'
                                                    : tabId === 'config'
                                                        ? 'text/javascript'
                                                        : 'text/plain',
                                            });
                                        }, children: ["\u5BFC\u51FA ", fileName] })] })] }), _jsx(TextArea, { fill: true, readOnly: true, value: textAreaValue })] })] }));
}
