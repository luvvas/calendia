import { z } from "zod";

export const MAX_QUESTIONS = 50;
export const MAX_ANSWER_TEXT = 2000;
export const SCALE_MAX = 10;

const base = {
    id: z.string().min(1).max(64),
    label: z.string().trim().min(1).max(500),
    required: z.boolean(),
};

const isUnique = (values: string[]) => new Set(values).size === values.length;

export const formQuestion = z.discriminatedUnion("type", [
    z.object({ ...base, type: z.literal("texto") }),
    z.object({ ...base, type: z.literal("escala") }),
    z.object({ ...base, type: z.literal("sim_nao") }),
    z.object({
        ...base,
        type: z.literal("escolha"),
        options: z.array(z.string().trim().min(1).max(200)).min(2).max(20).refine(isUnique),
    }),
]);

export const formInput = z.object({
    title: z.string().trim().min(1).max(200),
    questions: z
        .array(formQuestion)
        .min(1)
        .max(MAX_QUESTIONS)
        .refine((questions) => isUnique(questions.map((question) => question.id))),
});

export const formAnswers = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]));

export type FormQuestion = z.infer<typeof formQuestion>;
export type FormInput = z.infer<typeof formInput>;
export type FormAnswers = z.infer<typeof formAnswers>;
export type FormSnapshot = FormInput;

function fits(question: FormQuestion, value: FormAnswers[string]): boolean {
    switch (question.type) {
        case "texto":
            return typeof value === "string" && value.length <= MAX_ANSWER_TEXT;
        case "escala":
            return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= SCALE_MAX;
        case "sim_nao":
            return typeof value === "boolean";
        case "escolha":
            return typeof value === "string" && question.options.includes(value);
    }
}

export function checkAnswers(questions: FormQuestion[], answers: FormAnswers): FormAnswers | null {
    const given = new Map(Object.entries(answers));
    const accepted: FormAnswers = {};
    for (const question of questions) {
        const raw = given.get(question.id);
        given.delete(question.id);
        const value = question.type === "texto" && typeof raw === "string" ? raw.trim() : raw;
        if (value === undefined || value === "") {
            if (question.required) return null;
            continue;
        }
        if (!fits(question, value)) return null;
        accepted[question.id] = value;
    }
    return given.size === 0 ? accepted : null;
}
