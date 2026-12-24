import { useId } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MoreOptionsProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    summary: string;
    children: React.ReactNode;
}

export function MoreOptions({ open, onOpenChange, summary, children }: MoreOptionsProps) {
    const { t } = useTranslation("agendamento");
    const contentId = useId();
    return (
        <div className="rounded-lg border">
            <button
                type="button"
                aria-expanded={open}
                aria-controls={contentId}
                onClick={() => onOpenChange(!open)}
                className="flex w-full items-center justify-between gap-3 rounded-lg p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
            >
                <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-medium">{t("form.moreOptions")}</span>
                    {!open && <span className="block text-xs text-muted-foreground">{summary}</span>}
                </span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
            </button>
            <div id={contentId} hidden={!open} className="space-y-4 border-t p-3">
                {children}
            </div>
        </div>
    );
}
