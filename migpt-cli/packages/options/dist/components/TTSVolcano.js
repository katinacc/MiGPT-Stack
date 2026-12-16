import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { FormGroup, InputGroup } from '@blueprintjs/core';
import { produce } from 'immer';
export function TTSVolcano(props) {
    const { value, onChange } = props;
    return (_jsxs("div", { children: [_jsx(FormGroup, { label: 'APP ID', inline: true, children: _jsx(InputGroup, { required: true, value: value?.volcano?.appId || '', onValueChange: (val) => {
                        onChange(produce(value || {}, (draft) => {
                            if (!draft.volcano) {
                                draft.volcano = {
                                    appId: '',
                                    accessToken: '',
                                };
                            }
                            draft.volcano.appId = val;
                        }));
                    } }) }), _jsx(FormGroup, { label: 'Access Token', inline: true, children: _jsx(InputGroup, { required: true, value: value?.volcano?.accessToken || '', onValueChange: (val) => {
                        onChange(produce(value || {}, (draft) => {
                            if (!draft.volcano) {
                                draft.volcano = {
                                    appId: '',
                                    accessToken: '',
                                };
                            }
                            draft.volcano.accessToken = val;
                        }));
                    } }) })] }));
}
