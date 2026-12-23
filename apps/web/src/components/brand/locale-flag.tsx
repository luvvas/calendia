import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

const FLAGS: Record<Locale, ReactNode> = {
    "pt-BR": (
        <>
            <path fill="#009739" d="M0 0h20v14H0z" />
            <path fill="#FEDD00" d="m10 1.8 7.8 5.2-7.8 5.2L2.2 7z" />
            <circle cx="10" cy="7" r="2.9" fill="#012169" />
            <path d="M7.3 6.3c2-.3 4 .3 5.4 1.7" fill="none" stroke="#fff" strokeWidth=".6" />
        </>
    ),
    en: (
        <>
            <path fill="#fff" d="M0 0h20v14H0z" />
            <path stroke="#B22234" strokeWidth="1.08" d="M0 .54h20M0 2.7h20M0 4.85h20M0 7h20M0 9.15h20M0 11.3h20M0 13.46h20" />
            <path fill="#3C3B6E" d="M0 0h9v7.54H0z" />
            <path
                stroke="#fff"
                strokeWidth=".9"
                strokeLinecap="round"
                strokeDasharray="0 2"
                d="M1.5 1.6h7M1.5 3.8h7M1.5 6h7"
            />
        </>
    ),
    es: (
        <>
            <path fill="#AA151B" d="M0 0h20v14H0z" />
            <path fill="#F1BF00" d="M0 3.5h20v7H0z" />
            <path fill="#AA151B" d="M5 5.4h2.6v2.2a1.3 1.3 0 0 1-2.6 0z" />
        </>
    ),
};

export function LocaleFlag({ locale, className }: { locale: Locale; className?: string }) {
    return (
        <svg
            viewBox="0 0 20 14"
            aria-hidden="true"
            className={cn("h-3.5! w-5! shrink-0 rounded-[3px] ring-1 ring-foreground/10", className)}
        >
            {FLAGS[locale]}
        </svg>
    );
}
