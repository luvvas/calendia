import { format } from "date-fns";
import { i18n } from "@/i18n";
import type { HomeSession } from "./types";

export function greeting(date: Date) {
    const hour = date.getHours();
    if (hour < 12) return i18n.t("inicio:welcome.morning");
    if (hour < 18) return i18n.t("inicio:welcome.afternoon");
    return i18n.t("inicio:welcome.evening");
}

export function isNight(date: Date) {
    const hour = date.getHours();
    return hour >= 18 || hour < 6;
}

export function daySummary(sessions: HomeSession[], now: Date) {
    const today = format(now, "yyyy-MM-dd");
    const time = format(now, "HH:mm");
    const todaySessions = sessions
        .filter((s) => s.dayKey === today && s.status !== "cancelado")
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (todaySessions.length === 0) return i18n.t("inicio:summary.none");

    const count = i18n.t("inicio:summary.count", { count: todaySessions.length });
    const pending = todaySessions.filter((s) => s.status !== "concluido" && s.status !== "faltou");
    const next = pending.find((s) => s.startTime > time);
    if (next) {
        const nextText = i18n.t("inicio:summary.next", { time: next.startTime, name: next.patientName.split(" ")[0] });
        return `${count} ${nextText}`;
    }
    if (pending.some((s) => s.endTime > time)) return `${count} ${i18n.t("inicio:summary.lastStarted")}`;
    return i18n.t("inicio:summary.finished");
}
