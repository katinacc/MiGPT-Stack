interface AIInfo {
    name: string;
    urlDocs: string;
    urlAPI: string;
    models?: string[];
}
export declare const ais: AIInfo[];
export declare function ChooseAI(props: {
    value: string | null;
    onChange: (name: string | null) => void;
}): import("react/jsx-runtime").JSX.Element;
export {};
