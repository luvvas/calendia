import { QueryCache, QueryClient } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import superjson from "superjson";
import { localeHeader } from "@/i18n/format";
import { authClient } from "./auth-client";
import { trpc } from "./trpc";

function httpStatusOf(error: unknown): number | undefined {
    if (!(error instanceof TRPCClientError)) return undefined;
    const data = error.data as { httpStatus?: number } | undefined;
    return data?.httpStatus;
}

export const queryClient = new QueryClient({
    queryCache: new QueryCache({
        onError: (error) => {
            const signedIn = !!authClient.$store.atoms.session.get()?.data;
            if (httpStatusOf(error) === 401 && signedIn && window.location.pathname !== "/login") {
                queryClient.clear();
                window.location.assign("/login");
            }
        },
    }),
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            retry: (failureCount, error) => {
                const status = httpStatusOf(error);
                if (status !== undefined && status < 500) return false;
                return failureCount < 1;
            },
        },
        mutations: { retry: false },
    },
});

export const trpcClient = trpc.createClient({
    links: [
        httpBatchLink({
            url: `${import.meta.env.VITE_API_URL || ""}/trpc`,
            transformer: superjson,
            headers: localeHeader,
            fetch: (url, options) => fetch(url, { ...options, credentials: "include" }),
        }),
    ],
});
