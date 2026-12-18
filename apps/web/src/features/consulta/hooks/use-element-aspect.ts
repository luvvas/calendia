import { useEffect, useState } from "react";

export function useElementAspect(element: Element | null) {
    const [aspect, setAspect] = useState<number | null>(null);

    useEffect(() => {
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => {
            if (!entry) return;
            const { width, height } = entry.contentRect;
            setAspect(width > 0 && height > 0 ? width / height : null);
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [element]);

    return element ? aspect : null;
}
