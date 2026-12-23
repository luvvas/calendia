import { reportError } from "./monitoring";

export const logger = {
    error(context: string, error?: unknown) {
        if (import.meta.env.DEV) {
            console.error(`[${context}]`, error);
            return;
        }
        reportError(error ?? new Error(context), { tags: { context } });
    },
};
