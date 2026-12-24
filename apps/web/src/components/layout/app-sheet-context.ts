import { createContext, useContext } from "react";

export const AppSheetChangeContext = createContext<() => void>(() => {});

export function useMarkSheetChanged() {
    return useContext(AppSheetChangeContext);
}
