import { CalendiaMark } from "@/components/brand/calendia-mark";

export function PageLoader() {
    return (
        <div role="status" className="flex min-h-svh items-center justify-center">
            <CalendiaMark className="size-14 motion-safe:animate-pulse" />
            <span className="sr-only">Carregando…</span>
        </div>
    );
}
