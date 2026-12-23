import { signOut } from "./auth-client";
import { queryClient } from "./query-client";
import { applyTheme, clearCachedTheme } from "./theme";

export async function signOutAndReset() {
    await queryClient.cancelQueries();
    await signOut();
    queryClient.clear();
    applyTheme(null);
    clearCachedTheme();
}
