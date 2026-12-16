import { type MiGPTConfig } from 'mi-gpt';
export interface RunConfig {
    /**
     * 运行 MiGPT 所需的环境变量
     * @see https://github.com/idootop/mi-gpt/blob/main/docs/settings.md#%E7%8E%AF%E5%A2%83%E5%8F%98%E9%87%8F
     */
    env: {
        OPENAI_API_KEY: string;
        OPENAI_MODEL: string;
        OPENAI_BASE_URL?: string;
        AZURE_OPENAI_API_KEY?: string;
        AUDIO_SILENT?: string;
        AUDIO_BEEP?: string;
        AUDIO_ACTIVE?: string;
        AUDIO_ERROR?: string;
        TTS_BASE_URL?: string;
    };
    /**
     * MiGPT 的配置
     * @see https://github.com/idootop/mi-gpt/blob/main/docs/settings.md#migptjs
     */
    config: MiGPTConfig;
}
/** 单行日志条目 */
export interface LogEntry {
    id: number;
    time: string;
    stream: 'stdout' | 'stderr' | 'system';
    text: string;
}
export declare function redactSensitive(text: string): string;
/** 追加一条系统日志（供 Web 服务侧功能如自动续期写入状态） */
export declare function appendSystemLog(text: string): void;
/** 获取增量日志：返回 id 大于 since 的记录，以及当前最新 id 作为游标 */
export declare function getLogs(since?: number): {
    logs: LogEntry[];
    cursor: number;
};
/** 清空日志缓冲（不重置自增 id，避免客户端游标失效） */
export declare function clearLogs(): void;
export declare function run(config: RunConfig, cwd?: string): Promise<void>;
export declare function stop(): Promise<void>;
export declare function getStatus(): {
    running: boolean;
};
