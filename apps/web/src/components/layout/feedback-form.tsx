import { AppSheetFooter } from "@/components/layout/app-sheet";
import { useMarkSheetChanged } from "@/components/layout/app-sheet-context";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useLocation } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/v3";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { fitScreenshot } from "./feedback-image";

const CATEGORIES = [
    { value: "confuso", labelKey: "feedback.confusing" },
    { value: "nao_funciona", labelKey: "feedback.broken" },
    { value: "sugestao", labelKey: "feedback.suggestion" },
    { value: "outro", labelKey: "feedback.other" },
] as const;

const createFeedbackSchema = (t: TFunction<"perfil">) =>
    z.object({
        category: z.enum(["confuso", "nao_funciona", "sugestao", "outro"], {
            required_error: t("feedback.categoryRequired"),
        }),
        message: z.string().min(5, t("feedback.messageMin")).max(1000, t("feedback.messageMax")),
        screenshotBase64: z.string().optional(),
    });

type FeedbackFormValues = z.infer<ReturnType<typeof createFeedbackSchema>>;

function compressImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();
        reader.onload = (e) => {
            img.src = e.target?.result as string;
            img.onload = () => {
                try {
                    resolve(
                        fitScreenshot((maxSide, quality) => {
                            const ratio = Math.min(maxSide / img.width, maxSide / img.height, 1);
                            const canvas = document.createElement("canvas");
                            canvas.width = Math.round(img.width * ratio);
                            canvas.height = Math.round(img.height * ratio);
                            canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
                            return canvas.toDataURL("image/jpeg", quality);
                        })
                    );
                } catch (error) {
                    reject(error);
                }
            };
            img.onerror = reject;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

interface FeedbackFormProps {
    onClose: () => void;
}

export default function FeedbackForm({ onClose }: FeedbackFormProps) {
    const { t } = useTranslation("perfil");
    const schema = useMemo(() => createFeedbackSchema(t), [t]);
    const location = useLocation();
    const markSheetChanged = useMarkSheetChanged();
    const [preview, setPreview] = useState<string | null>(null);
    const [isCompressing, setIsCompressing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const {
        register,
        handleSubmit,
        setValue,
        control,
        formState: { errors, isSubmitting },
    } = useForm<FeedbackFormValues>({
        resolver: zodResolver(schema),
    });

    const selectedCategory = useWatch({ control, name: "category" });

    const submit = trpc.feedback.submit.useMutation({
        onSuccess: () => {
            toast.success(t("feedback.sent"));
            onClose();
        },
        onError: (error) => {
            toast.error(error.data?.code === "TOO_MANY_REQUESTS" ? error.message : t("feedback.sendError"));
        },
    });

    const handleImageFile = async (file: File) => {
        if (!file.type.startsWith("image/")) return;
        setIsCompressing(true);
        try {
            const base64 = await compressImage(file);
            setValue("screenshotBase64", base64);
            setPreview(base64);
            markSheetChanged();
        } catch {
            toast.error(t("feedback.imageError"));
        } finally {
            setIsCompressing(false);
        }
    };

    const removeImage = () => {
        setValue("screenshotBase64", undefined);
        setPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handlePaste = useEffectEvent((e: ClipboardEvent) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
            if (item.type.startsWith("image/")) {
                const file = item.getAsFile();
                if (file) handleImageFile(file);
                break;
            }
        }
    });

    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => handlePaste(e);
        window.addEventListener("paste", onPaste);
        return () => window.removeEventListener("paste", onPaste);
    }, []);

    const onSubmit = async (data: FeedbackFormValues) => {
        try {
            await submit.mutateAsync({ ...data, page: location.pathname });
        } catch {
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col space-y-4 pt-1">
            <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map((c) => (
                        <button
                            key={c.value}
                            type="button"
                            onClick={() => {
                                markSheetChanged();
                                setValue("category", c.value, { shouldValidate: true });
                            }}
                            className={cn(
                                "rounded-lg border px-3 py-2 text-sm font-medium transition-colors text-left",
                                selectedCategory === c.value
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                            )}
                        >
                            {t(c.labelKey)}
                        </button>
                    ))}
                </div>
                {errors.category && (
                    <p className="text-xs text-destructive">{errors.category.message}</p>
                )}
            </div>

            <div className="space-y-1.5">
                <Textarea
                    placeholder={t("feedback.messagePlaceholder")}
                    rows={4}
                    className="resize-none"
                    disabled={isSubmitting}
                    {...register("message")}
                />
                {errors.message && (
                    <p className="text-xs text-destructive">{errors.message.message}</p>
                )}
            </div>

            <div className="space-y-1.5">
                {preview ? (
                    <div className="relative">
                        <img
                            src={preview}
                            alt={t("feedback.imageAlt")}
                            className="w-full rounded-lg border object-cover max-h-40"
                        />
                        <button
                            type="button"
                            onClick={removeImage}
                            aria-label={t("feedback.removeImage")}
                            className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-background/80 border shadow-sm hover:bg-background"
                        >
                            <X className="size-3" />
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isCompressing}
                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors disabled:opacity-50"
                    >
                        {isCompressing ? (
                            <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                            <ImagePlus className="size-3.5" />
                        )}
                        {isCompressing ? t("feedback.processing") : t("feedback.attach")}
                    </button>
                )}
                <p className="text-xs text-muted-foreground">{t("feedback.screenshotHint")}</p>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageFile(file);
                    }}
                />
            </div>

            <AppSheetFooter>
                <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    disabled={isSubmitting}
                >
                    {t("cancel")}
                </Button>
                <Button type="submit" disabled={isSubmitting || isCompressing}>
                    {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("feedback.submit")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
