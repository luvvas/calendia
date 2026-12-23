import type ptBR from "./locales/pt-BR";

type CatalogOf<T> = {
    [K in keyof T]: T[K] extends string ? string : CatalogOf<T[K]>;
};

type WithoutPlural<K extends string> = K extends `${infer Base}_${"zero" | "one" | "other"}` ? Base : K;

type KeysOf<T> = {
    [K in keyof T & string]: T[K] extends string ? WithoutPlural<K> : `${K}.${KeysOf<T[K]>}`;
}[keyof T & string];

export type Catalog = CatalogOf<typeof ptBR>;

export type MessageKey = KeysOf<typeof ptBR>;

export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;
