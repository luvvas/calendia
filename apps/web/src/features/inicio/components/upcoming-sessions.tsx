import { format, parseISO } from "date-fns";
import type { TFunction } from "i18next";
import { CalendarCheck, MapPin, Video } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/features/agendamento/components/status-badge";
import { dateFnsLocale } from "@/i18n/date-fns-locale";
import type { HomeSession } from "../types";
import { BooksAndTea } from "@/components/brand/office-objects";
import { HomePanel } from "./home-panel";

interface UpcomingSessionsProps {
    isLoading?: boolean;
    sessions: HomeSession[];
    todayKey: string;
}

function dayLabel(dayKey: string, todayKey: string, t: TFunction<"inicio">) {
    if (dayKey === todayKey) return t("upcoming.today");
    return format(parseISO(dayKey), t("upcoming.datePattern"), { locale: dateFnsLocale() });
}

export function UpcomingSessions({ sessions, todayKey, isLoading }: UpcomingSessionsProps) {
    const { t } = useTranslation("inicio");
    return (
        <HomePanel
            isLoading={isLoading}
            title={t("upcoming.title")}
            description={t("upcoming.description")}
            action={{ label: t("upcoming.action"), to: "/agendamento" }}
            isEmpty={sessions.length === 0}
            empty={{
                icon: CalendarCheck,
                art: <BooksAndTea className="h-20" />,
                title: t("upcoming.emptyTitle"),
                description: t("upcoming.emptyDescription"),
            }}
        >
            <ul className="divide-y">
                {sessions.map((s) => (
                    <li key={s.id} className="flex items-center gap-4 px-4 py-3">
                        <div className="w-24 shrink-0">
                            <p className="text-sm font-semibold tabular-nums">{s.startTime}</p>
                            <p className="text-xs capitalize text-muted-foreground">{dayLabel(s.dayKey, todayKey, t)}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">{s.patientName}</p>
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                {s.sessionType === "in_person" ? (
                                    <>
                                        <MapPin className="size-3.5" /> {t("upcoming.inPerson")}
                                    </>
                                ) : (
                                    <>
                                        <Video className="size-3.5" /> {t("upcoming.online")}
                                    </>
                                )}
                                <span>· {t("upcoming.until", { time: s.endTime })}</span>
                            </p>
                        </div>
                        <StatusBadge status={s.status} />
                    </li>
                ))}
            </ul>
        </HomePanel>
    );
}
