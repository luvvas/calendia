export const CARD_FIELDS = [
    "status",
    "type",
    "room",
    "weekly",
    "notes",
    "confirm",
    "outcome",
    "reschedule",
    "video",
] as const;

export type CardField = (typeof CARD_FIELDS)[number];

export type HiddenCardFields = ReadonlySet<CardField>;

export function parseHiddenFields(raw: string | null): HiddenCardFields {
    if (!raw) return new Set();
    try {
        const saved: unknown = JSON.parse(raw);
        return new Set(Array.isArray(saved) ? CARD_FIELDS.filter((field) => saved.includes(field)) : []);
    } catch {
        return new Set();
    }
}

export function withFieldVisible(hidden: HiddenCardFields, field: CardField, visible: boolean): HiddenCardFields {
    const next = new Set(hidden);
    if (visible) next.delete(field);
    else next.add(field);
    return next;
}
