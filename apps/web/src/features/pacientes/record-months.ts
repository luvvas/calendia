import { format } from "date-fns";

export function groupByMonth<T extends { dateOfService: Date }>(records: T[]): { month: string; records: T[] }[] {
    const groups: { month: string; records: T[] }[] = [];
    for (const record of records) {
        const month = format(record.dateOfService, "yyyy-MM");
        const last = groups.at(-1);
        if (last?.month === month) last.records.push(record);
        else groups.push({ month, records: [record] });
    }
    return groups;
}
