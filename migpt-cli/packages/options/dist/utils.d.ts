import { type GuiConfig } from './type.js';
/**
 * 导出 JSON 配置
 * @param config
 * @param name
 */
export declare function exportJSON(config: object, name?: string): void;
export declare function exportFile(data: BlobPart[], options?: {
    type?: string;
    name?: string;
}): void;
export declare function importJSON(): Promise<unknown>;
/**
 * 对配置进行规范化
 * @param config
 */
export declare function normalize(config: GuiConfig): GuiConfig;
/**
 * 删掉配置中的空配置如 null / undefined / 空对象 / 数组中的空字符串
 *
 * 仅当在需要展示配置给用户看的时候使用
 *
 * @param config
 */
export declare function strip(config: GuiConfig): GuiConfig;
/**
 * 判断是否是本地地址
 * @param url
 */
export declare function isLocalhost(url: string): boolean;
