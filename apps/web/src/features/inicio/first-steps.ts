const DISMISSED_KEY = "inicio:first-steps-hidden:v1";

export interface FirstStepsInput {
    hasWorkSchedule: boolean;
    patientCount: number;
    hasAppointments: boolean;
    hasCpf: boolean;
    hasPixKey: boolean;
    paymentsEnabled: boolean;
}

export function firstSteps(input: FirstStepsInput) {
    return [
        { key: "schedule", profileTab: "expediente", done: input.hasWorkSchedule },
        { key: "patient", to: "/pacientes", done: input.patientCount > 0 },
        { key: "appointment", to: "/agendamento", done: input.hasAppointments },
        ...(input.paymentsEnabled
            ? ([
                  { key: "receipt", profileTab: "recibos", done: input.hasCpf },
                  { key: "pix", profileTab: "recibos", done: input.hasPixKey },
              ] as const)
            : []),
    ] as const;
}

export type FirstStep = ReturnType<typeof firstSteps>[number];

export function readDismissed(userId: string): boolean {
    try {
        return localStorage.getItem(`${DISMISSED_KEY}:${userId}`) === "1";
    } catch {
        return false;
    }
}

export function writeDismissed(userId: string) {
    try {
        localStorage.setItem(`${DISMISSED_KEY}:${userId}`, "1");
    } catch {
        return;
    }
}
