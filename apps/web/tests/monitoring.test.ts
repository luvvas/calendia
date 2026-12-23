import { describe, expect, mock, test } from "bun:test";
import { createMonitoring, isSdkLoadFailure } from "@/lib/monitoring";

describe("createMonitoring", () => {
    test("guarda os erros até carregar e envia na ordem, uma vez", async () => {
        const capture = mock(() => "id");
        const load = mock(async () => capture);
        const monitoring = createMonitoring(load);

        monitoring.report("primeiro");
        monitoring.report("segundo", { tags: { context: "tela" } });
        expect(capture).not.toHaveBeenCalled();

        await monitoring.start();
        monitoring.report("terceiro");

        expect(load).toHaveBeenCalledTimes(1);
        expect(capture.mock.calls as unknown[]).toEqual([
            ["primeiro"],
            ["segundo", { tags: { context: "tela" } }],
            ["terceiro"],
        ]);
    });

    test("bloqueado por extensão ou rede, não quebra nem tenta de novo", async () => {
        const load = mock(() => Promise.reject(new Error("bloqueado")));
        const monitoring = createMonitoring(load);

        monitoring.report("erro");
        await monitoring.start();
        monitoring.report("outro");
        await monitoring.start();

        expect(load).toHaveBeenCalledTimes(1);
    });
});

describe("isSdkLoadFailure", () => {
    const failure = (file: string) => new Error(`Failed to fetch dynamically imported module: https://x/assets/${file}`);

    test("só a falha do próprio Sentry deixa de recarregar a página", () => {
        expect(isSdkLoadFailure(failure("monitoring-sdk-abc.js"), true)).toBe(true);
        expect(isSdkLoadFailure(failure("financeiro-abc.js"), true)).toBe(false);
    });

    test("sem o nome do arquivo na mensagem, vale se o Sentry está carregando", () => {
        const safari = new Error("Importing a module script failed.");
        expect(isSdkLoadFailure(safari, true)).toBe(true);
        expect(isSdkLoadFailure(safari, false)).toBe(false);
    });
});
