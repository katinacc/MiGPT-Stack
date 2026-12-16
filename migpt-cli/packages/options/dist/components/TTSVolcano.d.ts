import { type TTSConfig } from 'mi-gpt-tts';
type TTSVolcanoParams = Pick<TTSConfig, 'volcano'>;
interface TTSDouBaoProps {
    value?: TTSVolcanoParams;
    onChange: (value: TTSVolcanoParams) => void;
}
export declare function TTSVolcano(props: TTSDouBaoProps): import("react/jsx-runtime").JSX.Element;
export {};
