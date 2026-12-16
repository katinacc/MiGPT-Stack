import { defaults } from './defaults.js';
import { produce } from 'immer';
import _isEmpty from 'lodash/isEmpty.js';
/**
 * 导出 JSON 配置
 * @param config
 * @param name
 */
export function exportJSON(config, name = 'data.json') {
    // 将 JSON 数据转换为字符串
    const jsonString = JSON.stringify(config, null, 2);
    exportFile([jsonString], {
        type: 'application/json',
        name,
    });
}
export function exportFile(data, options) {
    // 创建一个 Blob 对象
    const blob = new Blob(data, {
        type: options?.type,
    });
    // 创建一个链接元素
    const link = document.createElement('a');
    // 创建一个对象 URL
    const url = URL.createObjectURL(blob);
    // 设置链接的 href 属性
    link.href = url;
    // 设置下载文件的名称
    link.download = options?.name || '';
    // 将链接元素添加到文档中
    document.body.appendChild(link);
    // 触发点击事件下载文件
    link.click();
    // 从文档中移除链接元素
    document.body.removeChild(link);
    // 释放对象 URL
    URL.revokeObjectURL(url);
}
export function importJSON() {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.oncancel = () => {
            reject('User canceled');
        };
        input.onchange = (event) => {
            const file = event.target.files?.[0];
            if (!file) {
                reject('No file selected');
                return;
            }
            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const json = JSON.parse(e.target?.result);
                    resolve(json);
                }
                catch (error) {
                    reject('Invalid JSON file');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    });
}
// 遍历整个对象，删除值为 null / undefined / 空对象的字段。
//
// 注意：数组一律原样保留（含其中的空字符串与空位）。
// 播放/唤醒/检测命令是按位置取值的数组，例如 [5, , 1] 中的空位是有效占位，
// 若过滤空字符串会导致指令错位，配置往返后行为改变。
function clean(obj) {
    for (const key in obj) {
        const value = obj[key];
        if (value === null || value === undefined) {
            delete obj[key];
        }
        else if (Array.isArray(value)) {
            // 保留数组结构，不增删元素；仅递归清理数组里的对象元素
            for (const item of value) {
                if (item && typeof item === 'object')
                    clean(item);
            }
        }
        else if (typeof value === 'object') {
            clean(value);
            if (_isEmpty(value))
                delete obj[key];
        }
    }
}
// 用默认值填补配置里缺失的字段，但保留已有值与未知字段（不覆盖、不删改）。
// 这样旧版本 / 部分配置导入后也能补齐新增字段，避免 undefined 访问错误。
function deepFill(target, source) {
    if (!target || typeof target !== 'object' || Array.isArray(target))
        return;
    if (!source || typeof source !== 'object' || Array.isArray(source))
        return;
    for (const key of Object.keys(source)) {
        const defaultValue = source[key];
        const currentValue = target[key];
        if (currentValue === undefined || currentValue === null) {
            // 用默认值补上（深拷贝，避免共享引用）
            target[key] =
                defaultValue && typeof defaultValue === 'object'
                    ? JSON.parse(JSON.stringify(defaultValue))
                    : defaultValue;
        }
        else if (currentValue &&
            typeof currentValue === 'object' &&
            !Array.isArray(currentValue) &&
            defaultValue &&
            typeof defaultValue === 'object' &&
            !Array.isArray(defaultValue)) {
            deepFill(currentValue, defaultValue);
        }
        // 数组一律保留用户的值，不做补全
    }
}
function getPort() {
    const port = location.port;
    return port ? parseInt(port, 10) : location.protocol === 'https:' ? 443 : 80;
}
/**
 * 对配置进行规范化
 * @param config
 */
export function normalize(config) {
    return produce(config, (draft) => {
        if (draft.gui) {
            // 以前的版本中的 publicIP 和 port 改为 publicURL
            if (!draft.gui.publicURL && draft.gui.publicIP) {
                draft.gui.publicURL = `http://${draft.gui.publicIP}:${draft.gui.port || getPort()}`;
            }
            delete draft.gui.publicIP;
            delete draft.gui.port;
        }
        // 补齐旧版本或部分配置中缺失的字段（不覆盖已有值、保留未知字段）
        deepFill(draft, defaults);
    });
}
/**
 * 删掉配置中的空配置如 null / undefined / 空对象 / 数组中的空字符串
 *
 * 仅当在需要展示配置给用户看的时候使用
 *
 * @param config
 */
export function strip(config) {
    return produce(config, (draft) => {
        // 删除 null / undefined / 空对象 / 数组中的空字符串
        clean(draft);
    });
}
/**
 * 判断是否是本地地址
 * @param url
 */
export function isLocalhost(url) {
    return url.includes('localhost') || url.includes('127.0.0.1');
}
