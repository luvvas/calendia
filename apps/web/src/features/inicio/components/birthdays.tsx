import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Cake, Phone } from "lucide-react";
import { CalendulaVase } from "@/components/brand/office-objects";
import { HomePanel, MoreItems } from "./home-panel";

export interface HomeBirthday {
    id: string;
    nome: string;
    telefone: string | null;
    daysUntil: number;
    dayMonth: string;
    turningAge: number;
}

interface BirthdaysProps {
    isLoading?: boolean;
    birthdays: HomeBirthday[];
    hiddenCount: number;
}

function whenLabel(daysUntil: number, dayMonth: string, t: TFunction<"inicio">) {
    if (daysUntil === 0) return t("birthdays.today");
    if (daysUntil === 1) return t("birthdays.tomorrow");
    return dayMonth;
}

export function Birthdays({ birthdays, hiddenCount, isLoading }: BirthdaysProps) {
    const { t } = useTranslation("inicio");
    return (
        <HomePanel
            isLoading={isLoading}
            title={t("birthdays.title")}
            description={t("birthdays.description")}
            isEmpty={birthdays.length === 0}
            empty={{
                icon: Cake,
                art: <CalendulaVase className="h-20" />,
                title: t("birthdays.emptyTitle"),
                description: t("birthdays.emptyDescription"),
            }}
        >
            <ul className="flex-1 divide-y">
                {birthdays.map((b) => (
                    <li key={b.id} className="flex items-center gap-3 px-4 py-3">
                        <div
                            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                b.daysUntil === 0 ? "bg-rose-500/10 text-rose-600" : "bg-muted text-muted-foreground"
                            }`}
                        >
                            <Cake className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">{b.nome}</p>
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                {b.telefone ? (
                                    <>
                                        <Phone className="size-3.5" /> {b.telefone}
                                    </>
                                ) : (
                                    t("birthdays.noPhone")
                                )}
                            </p>
                        </div>
                        <div className="shrink-0 text-right">
                            <p className={`text-xs font-semibold ${b.daysUntil === 0 ? "text-rose-600" : "text-foreground"}`}>
                                {whenLabel(b.daysUntil, b.dayMonth, t)}
                            </p>
                            <p className="text-xs text-muted-foreground">{t("birthdays.age", { count: b.turningAge })}</p>
                        </div>
                    </li>
                ))}
            </ul>
            <MoreItems count={hiddenCount} to="/pacientes" />
        </HomePanel>
    );
}
