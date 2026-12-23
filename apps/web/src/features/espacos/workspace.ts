export const ALL_SPACES = "all";
export const OWN_SPACE = "own";

export interface SessionPlace {
    clinicId?: string | null;
    sessionType?: "online" | "in_person";
    patientClinicId?: string | null;
}

export function patientSpace(clinicId: string | null | undefined, clinicIds: string[]): string {
    return clinicId && clinicIds.includes(clinicId) ? clinicId : OWN_SPACE;
}

export function sessionSpace(session: SessionPlace, clinicIds: string[]): string {
    if (session.clinicId || session.sessionType === "in_person") return patientSpace(session.clinicId, clinicIds);
    return patientSpace(session.patientClinicId, clinicIds);
}

export function resolveSpace(saved: string | null, clinicIds: string[]): string {
    if (clinicIds.length === 0 || !saved) return ALL_SPACES;
    return saved === OWN_SPACE || clinicIds.includes(saved) ? saved : ALL_SPACES;
}

export function spaceToClinicId(space: string): string | null {
    return space === ALL_SPACES || space === OWN_SPACE ? null : space;
}

export function suggestedClinicId(options: {
    activeSpace: string;
    patientClinicId?: string | null;
    clinicIdsWithRooms: string[];
}): string | null {
    const { activeSpace, patientClinicId, clinicIdsWithRooms } = options;
    if (activeSpace !== ALL_SPACES) return clinicIdsWithRooms.find((id) => id === activeSpace) ?? null;
    if (patientClinicId) return clinicIdsWithRooms.find((id) => id === patientClinicId) ?? null;
    return clinicIdsWithRooms.length === 1 ? clinicIdsWithRooms[0] : null;
}
