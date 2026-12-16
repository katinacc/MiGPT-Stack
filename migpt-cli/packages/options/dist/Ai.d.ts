type AiConfig = {
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
    OPENAI_BASE_URL?: string;
    AZURE_OPENAI_API_KEY?: string;
};
export interface AiTestResult {
    success: boolean;
    message: string;
    reply?: string;
    model?: string;
    elapsedMs?: number;
}
export declare function Ai(props: {
    config: AiConfig | undefined;
    onChange: (config: AiConfig) => void;
    onTest?: () => void;
    testResult?: AiTestResult | null;
    testing?: boolean;
}): import("react/jsx-runtime").JSX.Element;
export {};
