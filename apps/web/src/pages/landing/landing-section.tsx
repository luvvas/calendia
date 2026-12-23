import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LandingSectionProps {
    tone: "linen" | "coral";
    left?: ReactNode;
    right?: ReactNode;
    shelf?: ReactNode;
    className?: string;
    children: ReactNode;
}

const tones = {
    linen: "bg-background text-foreground [--decor-ground:var(--background)] [--decor-mug:var(--card)] [--decor-soft:var(--brand-petal-light)] [--decor:var(--primary)]",
    coral: "bg-primary text-primary-foreground [--ring:var(--primary-foreground)] [&_:focus-visible]:outline-ring [--decor-ground:var(--primary)] [--decor-mug:var(--card)] [--decor-soft:var(--brand-petal-light)] [--decor:var(--highlight)]",
};

export function LandingSection({ tone, left, right, shelf, className, children }: LandingSectionProps) {
    return (
        <section className={cn("relative overflow-hidden", tones[tone])}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden min-[1360px]:block">
                <div className="absolute top-0 right-[calc(50%+32rem)]">{left}</div>
                <div className="absolute top-0 left-[calc(50%+32rem)]">{right}</div>
            </div>
            <div className={cn("relative mx-auto max-w-5xl px-6 py-20", className)}>{children}</div>
            {shelf && (
                <div aria-hidden="true" className="relative mx-auto -mt-6 flex max-w-6xl items-end justify-between gap-4 px-6">
                    {shelf}
                </div>
            )}
        </section>
    );
}

export function SectionHeading({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <div className="mb-12 text-center">
            <h2 className="mb-2 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
            {children && <p className="mx-auto max-w-xl leading-relaxed">{children}</p>}
        </div>
    );
}
