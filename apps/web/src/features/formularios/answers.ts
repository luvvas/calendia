import type { FormAnswers, FormQuestion } from "./types";

export function collectAnswers(questions: FormQuestion[], values: FormAnswers) {
    const answers: FormAnswers = {};
    const missing: string[] = [];
    for (const { id, required } of questions) {
        const raw = values[id];
        const value = typeof raw === "string" ? raw.trim() : raw;
        if (value === undefined || value === "") {
            if (required) missing.push(id);
            continue;
        }
        answers[id] = value;
    }
    return { answers, missing };
}
