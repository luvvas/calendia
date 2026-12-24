/// <reference types="bun" />

import { expect, test } from "bun:test";
import { DEMO_ANSWERS, DEMO_FORMS } from "../../src/db/demo-forms";
import { checkAnswers, formInput } from "../../src/lib/form-questions";

test("formulários e respostas de exemplo passam nas mesmas regras dos reais", () => {
    for (const { key, ...form } of DEMO_FORMS) expect(formInput.safeParse(form).success, key).toBe(true);
    for (const { key, form, answers } of DEMO_ANSWERS) {
        const { questions } = DEMO_FORMS.find((demo) => demo.key === form)!;
        expect(checkAnswers(questions, answers), key).toEqual(answers);
    }
});
