import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CalendarDays, DollarSign, FileText, Users, type LucideIcon } from "lucide-react";
import { HomePanel } from "./home-panel";

interface QuickLink {
    titleKey: string;
    descriptionKey: string;
    url: string;
    icon: LucideIcon;
    color: string;
}

const LINKS = [
    {
        titleKey: "common:nav.appointments",
        descriptionKey: "quickLinks.appointments",
        url: "/agendamento",
        icon: CalendarDays,
        color: "text-accent-foreground bg-accent",
    },
    {
        titleKey: "common:nav.patients",
        descriptionKey: "quickLinks.patients",
        url: "/pacientes",
        icon: Users,
        color: "text-muted-foreground bg-secondary",
    },
    {
        titleKey: "common:nav.financial",
        descriptionKey: "quickLinks.financial",
        url: "/financeiro",
        icon: DollarSign,
        color: "text-highlight-foreground bg-highlight",
    },
    {
        titleKey: "common:nav.documents",
        descriptionKey: "quickLinks.documents",
        url: "/documentos",
        icon: FileText,
        color: "text-primary bg-primary/10",
    },
] as const satisfies QuickLink[];

export function QuickLinks() {
    const { t } = useTranslation(["inicio", "common"]);
    return (
        <HomePanel title={t("quickLinks.title")} description={t("quickLinks.description")}>
            <ul className="divide-y">
                {LINKS.map((link) => (
                    <li key={link.url}>
                        <Link
                            to={link.url}
                            className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                        >
                            <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${link.color}`}>
                                <link.icon className="size-4" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground">{t(link.titleKey)}</p>
                                <p className="truncate text-xs text-muted-foreground">{t(link.descriptionKey)}</p>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </HomePanel>
    );
}
