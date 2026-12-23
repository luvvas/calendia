import { useCallback, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { trpc } from "@/lib/trpc";
import { WorkspaceContext, type Workspace } from "./use-workspace";
import { ALL_SPACES, patientSpace, resolveSpace, sessionSpace } from "./workspace";
import { readWorkspace, writeWorkspace } from "./workspace-storage";

export function WorkspaceProvider({ children }: { children: ReactNode }) {
    const { data: session } = useSession();
    const { data, isPending } = trpc.clinic.list.useQuery();
    const [saved, setSaved] = useState(readWorkspace);

    const setActive = useCallback((space: string) => {
        setSaved(space);
        writeWorkspace(space);
    }, []);

    const firstName = session?.user?.name?.split(" ")[0];
    const ownLabel = firstName ? `Consultório de ${firstName}` : "Consultório próprio";

    const workspace = useMemo<Workspace>(() => {
        const clinics = (data ?? []).map(({ id, name }) => ({ id, name }));
        const clinicIds = clinics.map((c) => c.id);
        const hasClinics = clinics.length > 0;
        const active = resolveSpace(saved, clinicIds);
        const labelOf = (space: string) => {
            if (space === ALL_SPACES) return "Todos os espaços";
            return clinics.find((c) => c.id === space)?.name ?? ownLabel;
        };
        const includes = (space: string) => active === ALL_SPACES || space === active;
        return {
            active,
            label: hasClinics ? labelOf(active) : ownLabel,
            ownLabel,
            clinics,
            hasClinics,
            isFiltered: active !== ALL_SPACES,
            isLoading: isPending,
            setActive,
            labelOf,
            spaceOfPatient: (clinicId) => patientSpace(clinicId, clinicIds),
            spaceOfSession: (place) => sessionSpace(place, clinicIds),
            includes,
            notifyIfHidden: (space) => {
                if (includes(space)) return;
                toast.info(`Salvo em ${labelOf(space)}, fora do espaço aberto.`, {
                    action: { label: "Ver todos", onClick: () => setActive(ALL_SPACES) },
                });
            },
        };
    }, [data, isPending, ownLabel, saved, setActive]);

    return <WorkspaceContext value={workspace}>{children}</WorkspaceContext>;
}
