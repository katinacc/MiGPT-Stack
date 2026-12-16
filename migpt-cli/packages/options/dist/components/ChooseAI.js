import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { HTMLSelect } from '@blueprintjs/core';
export const ais = [
    {
        name: 'OpenAI (ChatGPT)',
        urlDocs: 'https://migptgui.com/docs/apply/chatgpt',
        urlAPI: 'https://api.openai.com/v1',
        models: ['gpt-3.5-turbo', 'gpt-4o'],
    },
    {
        name: '智谱 AI',
        urlDocs: 'https://migptgui.com/docs/apply/zhipu',
        urlAPI: 'https://open.bigmodel.cn/api/paas/v4',
        models: ['glm-4-flash', 'glm-4-air', 'glm-4-airx'],
    },
    {
        name: '豆包',
        urlDocs: 'https://migptgui.com/docs/apply/doubao',
        urlAPI: 'https://ark.cn-beijing.volces.com/api/v3',
    },
    {
        name: '通义千问',
        urlDocs: 'https://migptgui.com/docs/apply/tongyi',
        urlAPI: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        models: ['qwen-long', 'qwen-turbo', 'qwen-plus'],
    },
    {
        name: 'DeepSeek',
        urlDocs: 'https://migptgui.com/docs/apply/deepseek',
        urlAPI: 'https://api.deepseek.com',
        models: ['deepseek-chat'],
    },
    {
        name: '零一万物（万知）',
        urlDocs: 'https://migptgui.com/docs/apply/lingyi',
        urlAPI: 'https://api.lingyiwanwu.com/v1',
        models: ['yi-medium', 'yi-large-turbo', 'yi-large'],
    },
    {
        name: '百川智能（百小应）',
        urlDocs: 'https://migptgui.com/docs/apply/baichuan',
        urlAPI: 'https://api.baichuan-ai.com/v1',
        models: ['baichuan2-turbo', 'baichuan3-turbo', 'baichuan4'],
    },
    {
        name: 'Moonshot (Kimi)',
        urlDocs: 'https://migptgui.com/docs/apply/moonshot',
        urlAPI: 'https://api.moonshot.cn/v1',
        models: ['moonshot-v1-8k'],
    },
    {
        name: '七牛云 AI',
        urlDocs: 'https://developer.qiniu.com/aitokenapi/13373/aitoken-api',
        urlAPI: 'https://api.qnaigc.com/v1',
        models: [
            'qiniu/conatus-free',
            'deepseek-v3',
            'deepseek-r1',
            'qwen3-max',
            'glm-4.5',
            'kimi-k2',
        ],
    },
    {
        name: '硅基流动 (SiliconFlow)',
        urlDocs: 'https://cloud.siliconflow.cn/account/ak',
        urlAPI: 'https://api.siliconflow.cn/v1',
        models: [
            'Qwen/Qwen3-8B',
            'deepseek-ai/DeepSeek-V3.2',
            'deepseek-ai/DeepSeek-R1',
            'Pro/deepseek-ai/DeepSeek-V3.2',
        ],
    },
    {
        name: 'MiniMax',
        urlDocs: 'https://platform.minimaxi.com/user-center/basic-information/interface-key',
        urlAPI: 'https://api.minimaxi.com/v1',
        models: ['MiniMax-M4', 'MiniMax-M3.1-Flash', 'MiniMax-M3'],
    },
    {
        name: '阶跃星辰 (StepFun)',
        urlDocs: 'https://platform.stepfun.com/',
        urlAPI: 'https://api.stepfun.com/v1',
        models: ['step-3.5-flash', 'step-5-preview', 'step-3.7-flash'],
    },
    {
        name: '阿里云百炼 (通义)',
        urlDocs: 'https://bailian.console.aliyun.com/',
        urlAPI: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        models: ['qwen-plus', 'qwen-turbo', 'qwen-max'],
    },
    {
        name: '火山引擎方舟 (豆包)',
        urlDocs: 'https://console.volcengine.com/ark',
        urlAPI: 'https://ark.cn-beijing.volces.com/api/v3',
        models: ['doubao-seed-1-6-flash', 'doubao-pro-32k'],
    },
];
export function ChooseAI(props) {
    return (_jsxs(HTMLSelect, { value: props.value || '', onChange: (e) => {
            props.onChange(e.target.value || null);
        }, children: [_jsx("option", { value: "", children: "\u81EA\u5B9A\u4E49" }), ais.map((info) => (_jsx("option", { value: info.name, children: info.name }, info.name)))] }));
}
