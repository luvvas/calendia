import type agendamento from "./locales/pt-BR/agendamento";
import type auth from "./locales/pt-BR/auth";
import type clinicas from "./locales/pt-BR/clinicas";
import type common from "./locales/pt-BR/common";
import type consulta from "./locales/pt-BR/consulta";
import type documentos from "./locales/pt-BR/documentos";
import type financeiro from "./locales/pt-BR/financeiro";
import type formularios from "./locales/pt-BR/formularios";
import type inicio from "./locales/pt-BR/inicio";
import type landing from "./locales/pt-BR/landing";
import type pacientes from "./locales/pt-BR/pacientes";
import type perfil from "./locales/pt-BR/perfil";

export type Catalog<T> = {
    [K in keyof T]: T[K] extends string ? string : Catalog<T[K]>;
};

export interface Resources {
    common: typeof common;
    auth: typeof auth;
    perfil: typeof perfil;
    agendamento: typeof agendamento;
    inicio: typeof inicio;
    pacientes: typeof pacientes;
    documentos: typeof documentos;
    financeiro: typeof financeiro;
    formularios: typeof formularios;
    clinicas: typeof clinicas;
    consulta: typeof consulta;
    landing: typeof landing;
}

export type Namespace = keyof Resources;

declare module "i18next" {
    interface CustomTypeOptions {
        defaultNS: "common";
        resources: Resources;
    }
}
