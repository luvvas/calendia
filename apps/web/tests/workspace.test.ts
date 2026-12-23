/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import {
    ALL_SPACES,
    OWN_SPACE,
    patientSpace,
    resolveSpace,
    sessionSpace,
    spaceToClinicId,
    suggestedClinicId,
} from "../src/features/espacos/workspace";

const clinics = ["c1", "c2"];

describe("espaço de cada item", () => {
    it("paciente segue o cadastro; sem local ou em clínica que ela deixou, fica no consultório próprio", () => {
        expect(patientSpace("c1", clinics)).toBe("c1");
        expect(patientSpace(null, clinics)).toBe(OWN_SPACE);
        expect(patientSpace("saiu", clinics)).toBe(OWN_SPACE);
    });

    it("sessão em sala segue a clínica da sala, mesmo com paciente de outro local", () => {
        expect(sessionSpace({ clinicId: "c2", sessionType: "in_person", patientClinicId: "c1" }, clinics)).toBe("c2");
        expect(sessionSpace({ clinicId: "c2", sessionType: "in_person", patientClinicId: null }, clinics)).toBe("c2");
    });

    it("sessão online segue o paciente; presencial sem sala fica no consultório próprio", () => {
        expect(sessionSpace({ clinicId: null, sessionType: "online", patientClinicId: "c1" }, clinics)).toBe("c1");
        expect(sessionSpace({ clinicId: null, sessionType: "in_person", patientClinicId: "c1" }, clinics)).toBe(OWN_SPACE);
    });
});

describe("espaço ativo", () => {
    it("volta para todos quando o salvo não existe mais ou não há clínica", () => {
        expect(resolveSpace("c1", clinics)).toBe("c1");
        expect(resolveSpace(OWN_SPACE, clinics)).toBe(OWN_SPACE);
        expect(resolveSpace("saiu", clinics)).toBe(ALL_SPACES);
        expect(resolveSpace(null, clinics)).toBe(ALL_SPACES);
        expect(resolveSpace(OWN_SPACE, [])).toBe(ALL_SPACES);
    });

    it("vira clínica só quando é uma clínica", () => {
        expect([ALL_SPACES, OWN_SPACE, "c1"].map(spaceToClinicId)).toEqual([null, null, "c1"]);
    });
});

describe("clínica sugerida na sessão presencial nova", () => {
    const suggest = (activeSpace: string, patientClinicId: string | null, clinicIdsWithRooms: string[]) =>
        suggestedClinicId({ activeSpace, patientClinicId, clinicIdsWithRooms });

    it("usa o espaço aberto, depois o local do paciente, depois a única clínica com sala", () => {
        expect(suggest("c2", "c1", clinics)).toBe("c2");
        expect(suggest(OWN_SPACE, "c1", clinics)).toBeNull();
        expect(suggest(ALL_SPACES, "c1", clinics)).toBe("c1");
        expect(suggest(ALL_SPACES, null, ["c1"])).toBe("c1");
        expect(suggest(ALL_SPACES, null, clinics)).toBeNull();
        expect(suggest("c2", null, ["c1"])).toBeNull();
    });
});
