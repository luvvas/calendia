import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { localeHeader } from "@/i18n/format";
import type { auth } from "../../../api/src/lib/auth";

export const authClient = createAuthClient({
    baseURL: import.meta.env.VITE_API_URL || window.location.origin,
    fetchOptions: {
        onRequest: (context) => {
            for (const [name, value] of Object.entries(localeHeader())) context.headers.set(name, value);
        },
    },
    plugins: [inferAdditionalFields<typeof auth>()],
});

export const { useSession, signIn, signUp, signOut, requestPasswordReset, resetPassword, changePassword } = authClient;
