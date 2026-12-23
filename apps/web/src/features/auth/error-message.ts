import type { TFunction } from "i18next";

const TRANSLATED_BY_API = ["RATE_LIMITED", "BETA_INVITE_REQUIRED"];

const ERROR_KEYS = {
    INVALID_EMAIL_OR_PASSWORD: "errors.invalidCredentials",
    INVALID_EMAIL: "validation.emailInvalid",
    INVALID_TOKEN: "errors.invalidLink",
    USER_ALREADY_EXISTS: "errors.userExists",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "errors.userExists",
    PASSWORD_TOO_SHORT: "validation.passwordMin",
    PASSWORD_TOO_LONG: "errors.passwordTooLong",
} as const;

interface AuthError {
    code?: string;
    message?: string;
    status: number;
}

export function authErrorMessage(t: TFunction<"auth">, error: AuthError, fallback: string): string {
    const { code, message, status } = error;
    if (code && message && TRANSLATED_BY_API.includes(code)) return message;
    if (code && code in ERROR_KEYS) return t(ERROR_KEYS[code as keyof typeof ERROR_KEYS]);
    if (status === 429) return t("errors.tooManyRequests");
    return fallback;
}
