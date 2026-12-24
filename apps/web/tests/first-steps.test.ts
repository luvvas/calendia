import { expect, test } from "bun:test";
import { firstSteps } from "../src/features/inicio/first-steps";

const empty = {
    hasWorkSchedule: false,
    patientCount: 0,
    hasAppointments: false,
    hasCpf: false,
    hasPixKey: false,
    paymentsEnabled: true,
};

test("primeiros passos: marca o que já foi feito e some com recibo e Pix sem pagamentos", () => {
    const steps = firstSteps({ ...empty, patientCount: 2, hasPixKey: true });
    expect(steps.filter((step) => step.done).map((step) => step.key)).toEqual(["patient", "pix"]);
    expect(firstSteps({ ...empty, paymentsEnabled: false }).map((step) => step.key)).toEqual(["schedule", "patient", "appointment"]);
});
