import { MiGPTConfig } from 'mi-gpt';
type DevOptions = Pick<MiGPTConfig['speaker'], 'debug' | 'enableTrace' | 'timeout'>;
interface DevProps {
    config?: DevOptions;
    onChange: (newConfig: DevOptions) => void;
}
export declare function Dev(props: DevProps): import("react/jsx-runtime").JSX.Element;
export {};
