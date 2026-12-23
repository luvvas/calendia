const DAY_MS = 24 * 60 * 60 * 1000;

export interface UpcomingBirthday {
    daysUntil: number;
    dayMonth: string;
    turningAge: number;
}

export function upcomingBirthday(birthDate: Date, today: string, windowDays: number): UpcomingBirthday | null {
    if (Number.isNaN(birthDate.getTime())) return null;
    const start = new Date(`${today}T00:00:00Z`);
    const inYear = (year: number) => new Date(Date.UTC(year, birthDate.getUTCMonth(), birthDate.getUTCDate()));
    let next = inYear(start.getUTCFullYear());
    if (next < start) next = inYear(start.getUTCFullYear() + 1);
    const daysUntil = Math.round((next.getTime() - start.getTime()) / DAY_MS);
    if (daysUntil > windowDays) return null;
    const [, month, day] = next.toISOString().slice(0, 10).split("-");
    return {
        daysUntil,
        dayMonth: `${day}/${month}`,
        turningAge: next.getUTCFullYear() - birthDate.getUTCFullYear(),
    };
}
