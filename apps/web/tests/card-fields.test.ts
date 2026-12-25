import { expect, test } from "bun:test";
import { parseHiddenFields, withFieldVisible } from "../src/features/agendamento/lib/card-fields";

test("campos do cartão: sem nada salvo, ou com valor inválido, mostra tudo", () => {
    for (const raw of [null, "", "{", "null", "3", '{"status":true}']) {
        expect(parseHiddenFields(raw).size).toBe(0);
    }
});

test("campos do cartão: ignora nomes que não existem mais", () => {
    expect([...parseHiddenFields('["notes","antigo","room"]')]).toEqual(["room", "notes"]);
});

test("campos do cartão: esconder e mostrar não altera o conjunto anterior", () => {
    const before = parseHiddenFields('["notes"]');
    const hidden = withFieldVisible(before, "status", false);
    expect([...hidden].sort()).toEqual(["notes", "status"]);
    expect([...withFieldVisible(hidden, "notes", true)]).toEqual(["status"]);
    expect([...before]).toEqual(["notes"]);
});
