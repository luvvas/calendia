import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { EmptyArt } from "@/components/brand/empty-art";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface HomePanelProps {
    title: string;
    description: string;
    action?: { label: string; to: string };
    empty?: { icon: LucideIcon; art?: React.ReactNode; title: string; description: string };
    isEmpty?: boolean;
    isLoading?: boolean;
    children?: React.ReactNode;
}

export function HomePanel({ title, description, action, empty, isEmpty, isLoading = false, children }: HomePanelProps) {
    return (
        <div className="flex h-full flex-col rounded-lg border bg-card">
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold">{title}</h2>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>
                </div>
                {action && (
                    <Button variant="ghost" size="sm" className="shrink-0 gap-1.5" asChild>
                        <Link to={action.to}>
                            {action.label}
                            <ArrowRight className="size-3.5" />
                        </Link>
                    </Button>
                )}
            </div>

            {isLoading ? (
                <div className="flex flex-col gap-3 p-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-2/3" />
                </div>
            ) : isEmpty && empty ? (
                <div className="m-4 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/10 px-4 py-8 text-center">
                    <EmptyArt icon={empty.icon} iconClassName="mb-3 size-10 text-muted-foreground opacity-20" art={empty.art} />
                    <h3 className="font-medium">{empty.title}</h3>
                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">{empty.description}</p>
                </div>
            ) : (
                children
            )}
        </div>
    );
}

export function MoreItems({ count, to, label }: { count: number; to: string; label?: string }) {
    const { t } = useTranslation("inicio");
    if (count <= 0) return null;
    return (
        <Link
            to={to}
            className="block border-t px-4 py-2 text-center text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
        >
            {label ?? t("more", { count })}
        </Link>
    );
}
