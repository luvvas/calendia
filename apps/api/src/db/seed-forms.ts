import "../load-env";
import { and, eq, inArray, isNull, like, or } from "drizzle-orm";
import { fileURLToPath } from "node:url";
import { patientCommands } from "../cqrs/patient/patient.commands";
import { patientProjections } from "../cqrs/patient/patient.projections";
import { patientQueries } from "../cqrs/patient/patient.queries";
import { encrypt } from "../lib/encryption";
import { formRequestService } from "../services/form-request.service";
import { DEMO_ANSWERS, DEMO_FORMS } from "./demo-forms";
import { db } from "./index";
import { featureFlagOverride, form, formRequest, user } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEMO_PATIENT = "Marina Exemplo";
const WAITING_FORM = "antes-da-sessao";
const EXPIRED_FORM = "sono";

const MAIN_EMAIL = process.env.SEED_USER_EMAIL || "lucas@psymanager.com";
const COLLEAGUE_EMAILS = "%.seed@psymanager.dev";

const formIdOf = (psychologistId: string, key: string) => `seed-form-${key}-${psychologistId}`;
const requestIdOf = (psychologistId: string, key: string) => `seed-envio-${key}-${psychologistId}`;

export async function seedForms(psychologistIds: string[]) {
    for (const psychologistId of psychologistIds) {
        await db
            .insert(featureFlagOverride)
            .values({ id: crypto.randomUUID(), flagKey: "formularios", psychologistId, enabled: true })
            .onConflictDoUpdate({
                target: [featureFlagOverride.flagKey, featureFlagOverride.psychologistId],
                set: { enabled: true },
            });
        await db
            .insert(form)
            .values(
                DEMO_FORMS.map(({ key, title, questions }) => ({
                    id: formIdOf(psychologistId, key),
                    psychologistId,
                    title,
                    questions,
                }))
            )
            .onConflictDoUpdate({ target: form.id, set: { archivedAt: null } });
    }
}

async function ensureDemoPatient(psychologistId: string): Promise<string> {
    const [seeded] = await db
        .select({ patientId: formRequest.patientId })
        .from(formRequest)
        .where(eq(formRequest.id, requestIdOf(psychologistId, DEMO_ANSWERS[0].key)));
    if (seeded) return seeded.patientId;
    const existing = (await patientQueries.list(psychologistId)).find((patient) => patient.nome === DEMO_PATIENT);
    return existing?.id ?? patientCommands.create({ psychologistId, nome: DEMO_PATIENT });
}

export async function seedDemoAnswers(psychologistId: string, now = new Date()): Promise<string> {
    const patientId = await ensureDemoPatient(psychologistId);
    const requestFor = (key: string, formKey: string, daysAgo: number) => {
        const { title, questions } = DEMO_FORMS.find((demo) => demo.key === formKey)!;
        const createdAt = new Date(now.getTime() - daysAgo * DAY_MS);
        return {
            id: requestIdOf(psychologistId, key),
            psychologistId,
            patientId,
            formId: formIdOf(psychologistId, formKey),
            snapshot: { title, questions },
            tokenHash: crypto.randomUUID(),
            createdAt,
            expiresAt: new Date(createdAt.getTime() + 7 * DAY_MS),
        };
    };

    await db
        .insert(formRequest)
        .values([
            ...DEMO_ANSWERS.map(({ key, form: formKey, daysAgo, answers }) => {
                const request = requestFor(key, formKey, daysAgo);
                return {
                    ...request,
                    answers: encrypt(JSON.stringify(answers)),
                    answeredAt: new Date(request.createdAt.getTime() + DAY_MS / 2),
                };
            }),
            requestFor("expirado", EXPIRED_FORM, 12),
        ])
        .onConflictDoNothing();

    const formId = formIdOf(psychologistId, WAITING_FORM);
    const [waiting] = await db
        .select({ id: formRequest.id })
        .from(formRequest)
        .where(and(eq(formRequest.formId, formId), eq(formRequest.patientId, patientId), isNull(formRequest.answeredAt)))
        .limit(1);
    const { token } = waiting
        ? await formRequestService.renewLink(psychologistId, waiting.id)
        : await formRequestService.create(psychologistId, { formId, patientId });
    return `${process.env.PUBLIC_URL || "http://localhost:5173"}/formulario/${token}`;
}

export function printDemoAnswers(url: string) {
    console.log(`  ✓ Paciente de exemplo ("${DEMO_PATIENT}"): respostas prontas, um envio expirado e um aguardando`);
    console.log(`  Link para responder como paciente (abra em janela anônima):\n  ${url}`);
}

async function main() {
    if (process.env.NODE_ENV === "production") throw new Error("Este seed é só para desenvolvimento.");
    const accounts = await db
        .select({ id: user.id, email: user.email })
        .from(user)
        .where(or(inArray(user.email, [MAIN_EMAIL]), like(user.email, COLLEAGUE_EMAILS)));
    const mainAccount = accounts.find((account) => account.email === MAIN_EMAIL);
    if (!mainAccount) throw new Error(`Conta ${MAIN_EMAIL} não encontrada. Rode antes: bun run db:seed`);

    patientProjections.init();
    await seedForms(accounts.map((account) => account.id));
    console.log(`  ✓ ${DEMO_FORMS.length} formulários e a flag formularios em ${accounts.length} conta(s) do seed`);
    printDemoAnswers(await seedDemoAnswers(mainAccount.id));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main()
        .then(() => process.exit(0))
        .catch((err) => {
            console.error(err instanceof Error ? err.message : err);
            process.exit(1);
        });
}
