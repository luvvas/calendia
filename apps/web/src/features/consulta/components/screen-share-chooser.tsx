import { Bell, Info, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ScreenSurface } from "../hooks/use-webrtc-call";

interface ScreenShareChooserProps {
    onChoose: (surface: ScreenSurface) => void;
    onCancel: () => void;
}

function WindowIllustration() {
    return (
        <div className="relative aspect-video w-full rounded-md border-2 border-zinc-600 bg-zinc-800 p-2">
            <div className="absolute inset-x-2 top-2 h-2 rounded-sm bg-zinc-700" />
            <div className="absolute left-3 top-6 h-8 w-10 rounded-sm bg-zinc-700/70" />
            <div className="absolute right-3 bottom-3 h-7 w-9 rounded-sm bg-zinc-700/70" />
            <div className="absolute left-1/2 top-1/2 h-[62%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-primary bg-zinc-100 shadow-lg">
                <div className="h-1.5 rounded-t-[1px] bg-primary" />
                <div className="mx-1.5 mt-1.5 h-1 w-3/4 rounded bg-zinc-300" />
                <div className="mx-1.5 mt-1 h-1 w-1/2 rounded bg-zinc-300" />
                <div className="mx-1.5 mt-1 h-1 w-2/3 rounded bg-zinc-300" />
            </div>
        </div>
    );
}

function ScreenIllustration() {
    return (
        <div className="relative aspect-video w-full rounded-md border-2 border-amber-400 bg-zinc-100 p-2">
            <div className="absolute inset-x-2 top-2 h-2 rounded-sm bg-zinc-300" />
            <div className="absolute left-3 top-6 h-8 w-10 rounded-sm bg-zinc-300" />
            <div className="absolute left-1/2 top-6 h-10 w-14 -translate-x-1/3 rounded-sm bg-zinc-300" />
            <div className="absolute right-2 top-5 flex items-center gap-0.5 rounded bg-amber-400 px-1 py-0.5 text-[8px] font-semibold text-zinc-900">
                <Bell className="size-2" />
                Mensagem
            </div>
        </div>
    );
}

function ChoiceCard({
    title,
    description,
    badge,
    tone,
    illustration,
    onClick,
}: {
    title: string;
    description: string;
    badge?: string;
    tone: "recommended" | "careful";
    illustration: ReactNode;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "flex flex-col gap-3 rounded-xl border bg-zinc-950/60 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                tone === "recommended" ? "border-primary/70 hover:bg-zinc-800" : "border-zinc-700 hover:bg-zinc-800"
            )}
        >
            {illustration}
            <span className="flex items-center gap-2 font-medium">
                {title}
                {badge && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                        {badge}
                    </span>
                )}
            </span>
            <span className="text-xs text-zinc-400">{description}</span>
        </button>
    );
}

export function ScreenShareChooser({ onChoose, onCancel }: ScreenShareChooserProps) {
    return (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/75 p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="screen-share-title"
                className="w-full max-w-xl space-y-4 rounded-2xl border border-zinc-700 bg-zinc-900 p-5 text-white shadow-2xl"
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                        <h2 id="screen-share-title" className="text-lg font-semibold">
                            O que você quer mostrar?
                        </h2>
                        <p className="text-sm text-zinc-400">
                            Depois de escolher, o navegador abre uma lista. Selecione nela e clique em
                            &ldquo;Compartilhar&rdquo;.
                        </p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Cancelar"
                        onClick={onCancel}
                        className="size-8 shrink-0 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                        <X className="size-4" />
                    </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <ChoiceCard
                        title="Uma janela"
                        badge="Recomendado"
                        tone="recommended"
                        description="O paciente vê só o programa escolhido, como o PDF ou a apresentação. Na lista, procure a aba “Janela”."
                        illustration={<WindowIllustration />}
                        onClick={() => onChoose("window")}
                    />
                    <ChoiceCard
                        title="Tela inteira"
                        tone="careful"
                        description="O paciente vê tudo, inclusive notificações e outros prontuários abertos. Feche o que não deve aparecer."
                        illustration={<ScreenIllustration />}
                        onClick={() => onChoose("monitor")}
                    />
                </div>

                <p className="flex items-center gap-2 text-xs text-zinc-500">
                    <Info className="size-3.5 shrink-0" />
                    A aba do navegador não pode ser compartilhada. Para parar, use o botão da chamada ou o
                    &ldquo;Parar de compartilhar&rdquo; do navegador.
                </p>
            </div>
        </div>
    );
}
