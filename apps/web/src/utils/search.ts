export function normalizeText(value: string) {
    return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function matchesSearch(value: string, query: string) {
    const text = normalizeText(value);
    return normalizeText(query).split(/\s+/).every((word) => text.includes(word));
}
