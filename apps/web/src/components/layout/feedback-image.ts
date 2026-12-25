export const MAX_SCREENSHOT_CHARS = 1_500_000;

const ATTEMPTS = [
    { maxSide: 1600, quality: 0.65 },
    { maxSide: 1600, quality: 0.45 },
    { maxSide: 1200, quality: 0.45 },
    { maxSide: 800, quality: 0.45 },
];

export function fitScreenshot(encode: (maxSide: number, quality: number) => string): string {
    for (const { maxSide, quality } of ATTEMPTS) {
        const dataUrl = encode(maxSide, quality);
        if (dataUrl.length <= MAX_SCREENSHOT_CHARS) return dataUrl;
    }
    throw new Error("A imagem não coube no limite de envio");
}
