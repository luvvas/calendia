import i18n, { type BackendModule } from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./config";
import common from "./locales/pt-BR/common";
import type { Namespace } from "./types";

const lazyCatalogs: BackendModule = {
    type: "backend",
    init: () => {},
    read: (language, namespace, callback) => {
        import(`./locales/${language}/${namespace}.ts`).then(
            (module: { default: Record<string, unknown> }) => callback(null, module.default),
            (error: Error) => callback(error, false)
        );
    },
};

void i18n
    .use(lazyCatalogs)
    .use(initReactI18next)
    .init({
        lng: DEFAULT_LOCALE,
        fallbackLng: DEFAULT_LOCALE,
        supportedLngs: [...LOCALES],
        load: "currentOnly",
        defaultNS: "common",
        ns: ["common"],
        resources: { [DEFAULT_LOCALE]: { common } },
        partialBundledLanguages: true,
        initAsync: false,
        interpolation: { escapeValue: false },
        react: { useSuspense: false },
    });

export async function loadWith<T>(namespaces: Namespace[], load: () => Promise<T>): Promise<T> {
    const [module] = await Promise.all([load(), i18n.loadNamespaces(namespaces)]);
    return module;
}

export async function applyLocale(locale: Locale) {
    await i18n.changeLanguage(locale);
    document.documentElement.lang = locale;
    document.title = i18n.t("documentTitle");
}

export { i18n };
