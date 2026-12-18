import { useCallback, useState } from "react";
import { loadSelfViewPrefs, saveSelfViewPrefs, type SelfViewPrefs } from "../lib/self-view-position";

export function useSelfViewPrefs() {
    const [prefs, setPrefs] = useState<SelfViewPrefs>(loadSelfViewPrefs);

    const updatePrefs = useCallback((next: Partial<SelfViewPrefs>) => {
        setPrefs((current) => {
            const merged = { ...current, ...next };
            saveSelfViewPrefs(merged);
            return merged;
        });
    }, []);

    return { prefs, updatePrefs };
}
