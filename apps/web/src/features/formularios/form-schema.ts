import type { TFunction } from "i18next";
import * as z from "zod/v3";
import type { FormInput, FormQuestion } from "./types";

export const QUESTION_TYPES = ["texto", "escala", "sim_nao", "escolha"] as const;
export const MAX_QUESTIONS = 50;

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 20;
const MAX_OPTION_LENGTH = 200;

export function parseOptions(text: string): string[] {
    return text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
}

function areOptionsValid(text: string): boolean {
    const options = parseOptions(text);
    return (
        options.length >= MIN_OPTIONS &&
        options.length <= MAX_OPTIONS &&
        new Set(options).size === options.length &&
        options.every((option) => option.length <= MAX_OPTION_LENGTH)
    );
}

export const createFormSchema = (t: TFunction<"formularios">) =>
    z.object({
        title: z.string().trim().min(1, t("editor.titleRequired")).max(200),
        questions: z
            .array(
                z
                    .object({
                        id: z.string(),
                        type: z.enum(QUESTION_TYPES),
                        label: z.string().trim().min(1, t("editor.labelRequired")).max(500),
                        required: z.boolean(),
                        options: z.string(),
                    })
                    .refine((question) => question.type !== "escolha" || areOptionsValid(question.options), {
                        message: t("editor.optionsInvalid"),
                        path: ["options"],
                    })
            )
            .min(1)
            .max(MAX_QUESTIONS),
    });

export type FormValues = z.infer<ReturnType<typeof createFormSchema>>;

export function newQuestion(): FormValues["questions"][number] {
    return { id: crypto.randomUUID(), type: "texto", label: "", required: true, options: "" };
}

export function toFormValues(form?: { title: string; questions: FormQuestion[] }): FormValues {
    if (!form) return { title: "", questions: [newQuestion()] };
    return {
        title: form.title,
        questions: form.questions.map((question) => ({
            id: question.id,
            type: question.type,
            label: question.label,
            required: question.required,
            options: question.type === "escolha" ? question.options.join("\n") : "",
        })),
    };
}

export function toFormInput({ title, questions }: FormValues): FormInput {
    return {
        title,
        questions: questions.map(({ options, type, ...question }) =>
            type === "escolha" ? { ...question, type, options: parseOptions(options) } : { ...question, type }
        ),
    };
}
