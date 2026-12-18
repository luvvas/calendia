export type FocusBehavior = "focus-captured-surface" | "no-focus-change" | "focus-capturing-application";

export interface CaptureControllerLike {
    setFocusBehavior(behavior: FocusBehavior): void;
}

export interface DocumentPictureInPictureLike {
    requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
    readonly window: Window | null;
}

export function createCaptureController(): CaptureControllerLike | undefined {
    const Ctor = (globalThis as { CaptureController?: new () => CaptureControllerLike }).CaptureController;
    if (!Ctor) return undefined;
    try {
        return new Ctor();
    } catch {
        return undefined;
    }
}

export function getDocumentPictureInPicture(): DocumentPictureInPictureLike | undefined {
    if (typeof window === "undefined") return undefined;
    return (window as Window & { documentPictureInPicture?: DocumentPictureInPictureLike }).documentPictureInPicture;
}
