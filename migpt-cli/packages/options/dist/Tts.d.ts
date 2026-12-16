import { type TTSConfig } from 'mi-gpt-tts';
interface TtsConfig {
    config: {
        speaker: {
            tts?: string;
            switchSpeakerKeywords?: string[];
        };
    };
    env: {
        AUDIO_SILENT?: string;
        AUDIO_BEEP?: string;
        AUDIO_ACTIVE?: string;
        AUDIO_ERROR?: string;
        TTS_BASE_URL?: string;
    };
    tts?: TTSConfig;
    gui?: {
        ttsProvider?: string;
        publicURL?: string;
    };
}
export declare function Tts(props: {
    config: TtsConfig;
    onChange: (config: TtsConfig) => void;
    onPublicURLTest?: (url: string) => void;
    onTtsTest?: () => void;
}): import("react/jsx-runtime").JSX.Element;
export {};
