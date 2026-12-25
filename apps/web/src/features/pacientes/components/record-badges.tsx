import {
    ClipboardPenLine,
    FileCheck,
    FileText,
    Lock,
    NotebookPen,
    Paperclip,
    PencilLine,
    Puzzle,
    ScrollText,
    type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL_KEYS } from "../record-title";

const NEUTRAL = "bg-secondary text-muted-foreground";

const CATEGORY_STYLES: Record<string, { icon: LucideIcon; className: string }> = {
    evolucao: { icon: NotebookPen, className: "bg-accent text-accent-foreground" },
    contrato: { icon: FileCheck, className: "bg-primary/10 text-primary" },
    atestado: { icon: ClipboardPenLine, className: "bg-primary/10 text-primary" },
    laudo: { icon: ScrollText, className: "bg-highlight text-highlight-foreground" },
    teste_psicologico: { icon: Puzzle, className: "bg-highlight text-highlight-foreground" },
    documento_externo: { icon: Paperclip, className: NEUTRAL },
};

export function CategoryBadge({ category }: { category: string }) {
    const { t } = useTranslation("pacientes");
    const { icon: Icon, className } = CATEGORY_STYLES[category] ?? { icon: FileText, className: NEUTRAL };
    const labelKey = CATEGORY_LABEL_KEYS[category];
    return (
        <Badge className={cn("gap-1.5", className)}>
            <Icon />
            {labelKey ? t(labelKey) : category}
        </Badge>
    );
}

export function StatusBadge({ status }: { status: string }) {
    const { t } = useTranslation("pacientes");
    return status === "finalized" ? (
        <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <Lock />
            {t("timeline.signed")}
        </Badge>
    ) : (
        <Badge className="bg-amber-500/15 text-amber-800 dark:text-amber-300">
            <PencilLine />
            {t("timeline.draft")}
        </Badge>
    );
}
