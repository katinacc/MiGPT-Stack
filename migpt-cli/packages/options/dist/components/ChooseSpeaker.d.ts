interface SpeakerInfo {
    name: string;
    options: {
        ttsCommand: number[];
        wakeUpCommand: number[];
        playingCommand: number[] | undefined;
        streamResponse: boolean | undefined;
    } | null;
}
export declare const speakers: SpeakerInfo[];
export declare function ChooseSpeaker(props: {
    value: string | null;
    onChange: (speakerName: string | null) => void;
}): import("react/jsx-runtime").JSX.Element;
export {};
