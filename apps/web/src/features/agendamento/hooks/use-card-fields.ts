import { useCallback, useState } from "react";
import { parseHiddenFields, withFieldVisible, type CardField, type HiddenCardFields } from "../lib/card-fields";

const HIDDEN_FIELDS_KEY = "agenda:card-hidden-fields:v1";

function readHiddenFields(): HiddenCardFields {
    try {
        return parseHiddenFields(localStorage.getItem(HIDDEN_FIELDS_KEY));
    } catch {
        return new Set();
    }
}

function writeHiddenFields(hidden: HiddenCardFields) {
    try {
        localStorage.setItem(HIDDEN_FIELDS_KEY, JSON.stringify([...hidden]));
    } catch {
        return;
    }
}

export function useCardFields() {
    const [hidden, setHidden] = useState(readHiddenFields);

    const setFieldVisible = useCallback(
        (field: CardField, visible: boolean) => {
            const next = withFieldVisible(hidden, field, visible);
            setHidden(next);
            writeHiddenFields(next);
        },
        [hidden]
    );

    return [hidden, setFieldVisible] as const;
}
