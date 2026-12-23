import { signOut } from "./auth-client";
import { queryClient } from "./query-client";
import { clearWorkspace } from "@/features/espacos/workspace-storage";
import { applyTheme, clearCachedTheme } from "./theme";

export async function signOutAndReset() {
    await signOut();
    queryClient.clear();
    applyTheme(null);
    clearCachedTheme();
    clearWorkspace();
}
