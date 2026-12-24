import { useSyncExternalStore } from "react";

export type ProfileTab = "perfil" | "recibos" | "expediente" | "customizacao" | "seguranca";

let openTab: ProfileTab | null = null;
const listeners = new Set<() => void>();

function setOpenTab(tab: ProfileTab | null) {
    openTab = tab;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export const openProfile = (tab: ProfileTab = "perfil") => setOpenTab(tab);
export const closeProfile = () => setOpenTab(null);
export const useOpenProfileTab = () => useSyncExternalStore(subscribe, () => openTab);
