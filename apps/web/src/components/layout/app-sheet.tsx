import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AppSheetChangeContext } from "./app-sheet-context";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

interface AppSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    trigger?: React.ReactNode;
    isSaving?: boolean;
    children: React.ReactNode;
}

export function AppSheet({
    open,
    onOpenChange,
    title,
    description,
    trigger,
    isSaving = false,
    children,
}: AppSheetProps) {
    const { t } = useTranslation();
    const changedRef = useRef(false);
    const markChanged = useCallback(() => {
        changedRef.current = true;
    }, []);

    useEffect(() => {
        changedRef.current = false;
    }, [open]);

    const handleOpenChange = (next: boolean) => {
        if (!next && isSaving) return;
        if (!next && changedRef.current && !window.confirm(t("discardChanges"))) return;
        onOpenChange(next);
    };

    const handleFieldChange = (event: React.FormEvent<HTMLDivElement>) => {
        const field = event.target as HTMLElement;
        if (!event.currentTarget.contains(field) || field.closest("[data-autosave]")) return;
        markChanged();
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
            <DialogContent
                showCloseButton={false}
                className="flex h-[min(85dvh,48rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
            >
                <DialogHeader className="border-b px-6 py-4">
                    <div className="flex items-center justify-between gap-4">
                        <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
                        <DialogClose asChild>
                            <Button variant="ghost" size="icon-sm" className="-mr-2 shrink-0">
                                <XIcon />
                                <span className="sr-only">{t("close")}</span>
                            </Button>
                        </DialogClose>
                    </div>
                    {description && (
                        <DialogDescription className="text-xs text-muted-foreground">
                            {description}
                        </DialogDescription>
                    )}
                </DialogHeader>
                <div
                    className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-5 *:flex-1"
                    onChange={handleFieldChange}
                >
                    <AppSheetChangeContext value={markChanged}>{children}</AppSheetChangeContext>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export function AppSheetFooter({ className, children }: { className?: string; children: React.ReactNode }) {
    return (
        <div
            className={cn(
                "sticky bottom-0 z-10 -mx-6 mt-auto flex justify-end gap-2 border-t bg-popover px-6 py-4",
                className,
            )}
        >
            {children}
        </div>
    );
}
