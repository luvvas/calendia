import { format } from "date-fns";
import type { HomeSession } from "./types";

export function greeting(date: Date) {
    const hour = date.getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
}

export function isNight(date: Date) {
    const hour = date.getHours();
    return hour >= 18 || hour < 6;
}

export function daySummary(sessions: HomeSession[], now: Date, place?: string) {
    const where = place ? ` ${place}` : "";
    const today = format(now, "yyyy-MM-dd");
    const time = format(now, "HH:mm");
    const todaySessions = sessions
        .filter((s) => s.dayKey === today && s.status !== "cancelado")
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (todaySessions.length === 0) return `Você não tem sessões hoje${where}.`;

    const count = `Você tem ${todaySessions.length} ${todaySessions.length === 1 ? "sessão" : "sessões"} hoje${where}.`;
    const pending = todaySessions.filter((s) => s.status !== "concluido");
    const next = pending.find((s) => s.startTime > time);
    if (next) return `${count} A próxima é às ${next.startTime}, com ${next.patientName.split(" ")[0]}.`;
    if (pending.some((s) => s.endTime > time)) return `${count} A última já começou.`;
    return `Suas sessões de hoje${where} já terminaram.`;
}
