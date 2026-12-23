import { readdirSync } from "node:fs";
import { join } from "node:path";
import { i18n } from "../../src/i18n";

const files = readdirSync(join(import.meta.dir, "../../src/i18n/locales/pt-BR"));

await i18n.loadNamespaces(files.map((file) => file.replace(/\.ts$/, "")) as ["common"]);
