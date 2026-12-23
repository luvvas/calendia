import { createContext, useContext } from "react";
import type { SessionPlace } from "./workspace";

export interface Workspace {
    active: string;
    label: string;
    ownLabel: string;
    clinics: { id: string; name: string }[];
    hasClinics: boolean;
    isFiltered: boolean;
    isLoading: boolean;
    setActive: (space: string) => void;
    labelOf: (space: string) => string;
    spaceOfPatient: (clinicId: string | null | undefined) => string;
    spaceOfSession: (session: SessionPlace) => string;
    includes: (space: string) => boolean;
    notifyIfHidden: (space: string) => void;
}

export const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace(): Workspace {
    const workspace = useContext(WorkspaceContext);
    if (!workspace) throw new Error("useWorkspace precisa estar dentro de WorkspaceProvider");
    return workspace;
}
