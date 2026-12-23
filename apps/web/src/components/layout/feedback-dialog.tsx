import { useTranslation } from "react-i18next";
import { lazy, Suspense, useState } from "react";
import { Loader2 } from "lucide-react";
import { AppSheet } from "@/components/layout/app-sheet";

const FeedbackForm = lazy(() => import("./feedback-form"));

interface FeedbackDialogProps {
    children: React.ReactNode;
}

export function FeedbackDialog({ children }: FeedbackDialogProps) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    return (
        <AppSheet open={open} onOpenChange={setOpen} title={t("nav.feedback")} trigger={children}>
            <Suspense
                fallback={
                    <div className="flex justify-center py-10">
                        <Loader2 className="size-5 animate-spin text-muted-foreground" />
                    </div>
                }
            >
                <FeedbackForm onClose={() => setOpen(false)} />
            </Suspense>
        </AppSheet>
    );
}
