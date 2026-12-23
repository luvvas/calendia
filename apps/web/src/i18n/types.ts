import type common from "./locales/pt-BR/common";

export type Catalog<T> = {
    [K in keyof T]: T[K] extends string ? string : Catalog<T[K]>;
};

export interface Resources {
    common: typeof common;
}

declare module "i18next" {
    interface CustomTypeOptions {
        defaultNS: "common";
        resources: Resources;
    }
}
