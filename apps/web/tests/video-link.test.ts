import { expect, test } from "bun:test";
import { buildVideoLinkMessage } from "../src/features/agendamento/lib/video-link";

test("mensagem do link da videochamada sai em português, com dia, hora e link", () => {
    const message = buildVideoLinkMessage({
        patientName: "Paula Lima",
        psychologistName: "Ana Souza",
        date: new Date(2026, 11, 28),
        startTime: "14:00",
        url: "https://exemplo.test/consulta/entrar/abc",
    });
    expect(message).toStartWith("Olá, Paula! Tudo bem?\nNossa sessão online é segunda-feira, 28/12, às 14:00.");
    expect(message).toContain("\nhttps://exemplo.test/consulta/entrar/abc\n");
    expect(message).toEndWith("Ana Souza");
});
