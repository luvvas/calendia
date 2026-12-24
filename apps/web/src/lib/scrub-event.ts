const REMOVED = "[removido]";
const MAX_DEPTH = 12;
const MAX_TEXT = 10_000;

const SENSITIVE_HEADER = /cookie|authorization|x-auth-token|password|token|auth|forwarded|(^|[-_])ip$/i;
const QUERY_KEY = /(^|\.)(query|query_string|fragment|cookies)$/;
const IP_KEY = /(^|\.)(client_ip|ip_address|client\.address|peer\.(ip|addr|address))$/;
const HEADER_ATTRIBUTE = "http.request.header.";

const SECRET_PATH = /(\/(?:consulta\/entrar|formulario|reset-password|local-upload|local-download)\/)[^/?#\s"'`<>]+/g;
const TEXT_PIECE = /[^\s"`<>]+/g;
const TOKEN_PAIR = /\b(token=)[^&\s"'`<>]+/gi;
const EMAIL = /[\w.+%-]{1,64}@(?:[\w-]{1,63}\.){1,8}[a-z]{2,24}\b/gi;
const ELEMENT_LABEL = /\[(aria-label|title|alt)="[^\]]*\]?/g;
const QUERY_PARAMS = /(\nparams: )[\s\S]*/g;
const INVALID_VALUE =
    /(invalid input (?:syntax|value) for [^:\n]{1,80}: |value out of range: |malformed [a-z ]{1,40} literal: )[\s\S]*/g;
const OUT_OF_RANGE = /value "[^"\n]*" is out of range/g;

function dropUrlQuery(piece: string): string {
    const end = piece.search(/[?#]/);
    return end > 0 && piece.lastIndexOf("/", end) !== -1 ? piece.slice(0, end) : piece;
}

export function scrubText(text: string): string {
    return text
        .slice(0, MAX_TEXT)
        .replace(QUERY_PARAMS, `$1${REMOVED}`)
        .replace(INVALID_VALUE, `$1${REMOVED}`)
        .replace(OUT_OF_RANGE, `value ${REMOVED} is out of range`)
        .replace(ELEMENT_LABEL, "[$1]")
        .replace(SECRET_PATH, `$1${REMOVED}`)
        .replace(TEXT_PIECE, dropUrlQuery)
        .replace(TOKEN_PAIR, `$1${REMOVED}`)
        .replace(EMAIL, REMOVED);
}

function isSensitiveKey(key: string, parentKey: string): boolean {
    if (QUERY_KEY.test(key) || IP_KEY.test(key)) return true;
    if (parentKey === "headers") return SENSITIVE_HEADER.test(key);
    if (parentKey === "request") return key === "data";
    return key.startsWith(HEADER_ATTRIBUTE) && SENSITIVE_HEADER.test(key.slice(HEADER_ATTRIBUTE.length));
}

function scrubNode(node: object, parentKey: string, depth: number, seen: WeakSet<object>) {
    if (seen.has(node)) return;
    seen.add(node);
    const record = node as Record<string, unknown>;
    for (const key of Object.keys(record)) {
        if (key === "sdkProcessingMetadata") continue;
        const value = record[key];
        if (isSensitiveKey(key, parentKey)) delete record[key];
        else if (typeof value === "string") record[key] = scrubText(value);
        else if (value && typeof value === "object") {
            if (depth >= MAX_DEPTH) delete record[key];
            else scrubNode(value, key, depth + 1, seen);
        }
    }
}

export function scrubEvent<T extends object>(event: T): T {
    scrubNode(event, "", 0, new WeakSet());
    return event;
}
