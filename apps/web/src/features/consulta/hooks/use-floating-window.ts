import { useCallback, useEffect, useState } from "react";
import { i18n } from "@/i18n";
import { getDocumentPictureInPicture } from "../lib/browser-apis";

const FLOATING_SIZE = { width: 320, height: 280 };

function copyStyles(target: Document) {
    for (const sheet of Array.from(document.styleSheets)) {
        try {
            const style = target.createElement("style");
            style.textContent = Array.from(sheet.cssRules)
                .map((rule) => rule.cssText)
                .join("\n");
            target.head.appendChild(style);
        } catch {
            if (!sheet.href) continue;
            const link = target.createElement("link");
            link.rel = "stylesheet";
            link.href = sheet.href;
            target.head.appendChild(link);
        }
    }
    target.documentElement.className = document.documentElement.className;
    target.body.className = "m-0 bg-zinc-900 text-white";
}

export function isFloatingWindowSupported() {
    return getDocumentPictureInPicture() !== undefined;
}

export function useFloatingWindow() {
    const [floatingWindow, setFloatingWindow] = useState<Window | null>(null);

    const open = useCallback(async () => {
        const api = getDocumentPictureInPicture();
        if (!api) return false;
        if (api.window) return true;
        const win = await api.requestWindow(FLOATING_SIZE);
        win.document.title = i18n.t("consulta:sharing.windowTitle");
        copyStyles(win.document);
        win.addEventListener("pagehide", () => setFloatingWindow(null), { once: true });
        setFloatingWindow(win);
        return true;
    }, []);

    const close = useCallback(() => {
        getDocumentPictureInPicture()?.window?.close();
    }, []);

    useEffect(() => close, [close]);

    return { floatingWindow, open, close };
}
