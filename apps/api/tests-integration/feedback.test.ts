/// <reference types="bun" />

import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { eq } from "drizzle-orm";
import { feedback } from "../src/db/schema";
import { MAX_FEEDBACK_PER_DAY } from "../src/services/feedback.service";
import { emailService } from "../src/services/email.service";
import { db, expectTrpcError, signUp } from "./setup/helpers";

const SCREENSHOT = `data:image/jpeg;base64,${Buffer.from("imagem").toString("base64")}`;
const INPUT = { message: "O botão não responde", page: "/pacientes", category: "nao_funciona" as const };

const spies: { mockRestore: () => void }[] = [];
afterEach(() => {
    for (const spy of spies.splice(0)) spy.mockRestore();
});

function stubSend(impl: () => Promise<"sent" | "not_configured">) {
    const spy = spyOn(emailService, "sendFeedback").mockImplementation(impl);
    spies.push(spy);
    return spy;
}

describe("feedback.submit", () => {
    it("salva no banco e envia por e-mail com a captura e quem enviou", async () => {
        const send = stubSend(async () => "sent");
        const ana = await signUp("Ana Feedback");
        await ana.caller.feedback.submit({ ...INPUT, screenshotBase64: SCREENSHOT });

        expect(send).toHaveBeenCalledTimes(1);
        expect(send.mock.calls[0]).toEqual([
            { ...INPUT, screenshotBase64: SCREENSHOT, userName: "Ana Feedback", userEmail: ana.email },
        ]);
        const rows = await db.select().from(feedback).where(eq(feedback.psychologistId, ana.id));
        expect(rows).toHaveLength(1);
        expect(rows[0].screenshotBase64).toBe(SCREENSHOT);
    });

    it("não perde o feedback quando o e-mail falha", async () => {
        stubSend(async () => {
            throw new Error("SMTP fora do ar");
        });
        const logged = spyOn(console, "error").mockImplementation(() => {});
        spies.push(logged);
        const ana = await signUp();
        await ana.caller.feedback.submit(INPUT);

        expect(await db.select().from(feedback).where(eq(feedback.psychologistId, ana.id))).toHaveLength(1);
        expect(logged).toHaveBeenCalledTimes(1);
    });

    it("responde sem esperar o envio terminar", async () => {
        const send = stubSend(() => new Promise(() => {}));
        const ana = await signUp();
        await ana.caller.feedback.submit(INPUT);
        expect(send).toHaveBeenCalledTimes(1);
    });

    it("limita os envios por conta no dia, mesmo em paralelo, sem afetar outra conta", async () => {
        const send = stubSend(async () => "sent");
        const ana = await signUp();
        const results = await Promise.allSettled(
            Array.from({ length: MAX_FEEDBACK_PER_DAY + 3 }, () => ana.caller.feedback.submit(INPUT))
        );
        expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(MAX_FEEDBACK_PER_DAY);
        expect(send).toHaveBeenCalledTimes(MAX_FEEDBACK_PER_DAY);
        await expectTrpcError(ana.caller.feedback.submit(INPUT), "TOO_MANY_REQUESTS");

        const bia = await signUp();
        await bia.caller.feedback.submit(INPUT);
        expect(send).toHaveBeenCalledTimes(MAX_FEEDBACK_PER_DAY + 1);
    });

    it("recusa captura que não é imagem", async () => {
        const send = stubSend(async () => "sent");
        const ana = await signUp();
        await expectTrpcError(
            ana.caller.feedback.submit({ ...INPUT, screenshotBase64: "data:text/html;base64,PGI+" }),
            "BAD_REQUEST"
        );
        expect(send).not.toHaveBeenCalled();
    });
});
