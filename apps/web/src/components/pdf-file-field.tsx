import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useState, type ChangeEvent } from "react";
import { CheckCircle2, FileText, FileUp, X } from "lucide-react";
import { FileInput } from "@/components/file-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const PDF_MIME_TYPE = "application/pdf";
const MAX_PDF_SIZE = 10 * 1024 * 1024;

function validatePdfFile(file: File, t: TFunction): string | null {
    if (file.type !== PDF_MIME_TYPE) return t("file.pdfOnly");
    if (file.size > MAX_PDF_SIZE) return t("file.pdfTooLarge");
    return null;
}

interface PdfFileFieldProps {
    id?: string;
    label?: string;
    file: File | null;
    error: string | null;
    hint?: string;
    onChange: (file: File | null, error: string | null) => void;
}

export function PdfFileField({
    id = "pdfFile",
    label,
    file,
    error,
    hint,
    onChange,
}: PdfFileFieldProps) {
    const { t } = useTranslation();
    const [inputKey, setInputKey] = useState(0);
    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0];
        if (!selected) {
            onChange(null, null);
            return;
        }
        const validationError = validatePdfFile(selected, t);
        onChange(validationError ? null : selected, validationError);
    };

    return (
        <div className="space-y-1.5">
            <Label htmlFor={id} className="flex items-center gap-1.5">
                <FileUp className="size-3.5" />
                {label ?? t("file.pdf")}
            </Label>
            <div className="flex items-center gap-2">
                <FileInput key={inputKey} id={id} accept={PDF_MIME_TYPE} onChange={handleChange} />
                {(file || error) && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("file.clear")}
                        title={t("file.clear")}
                        onClick={() => {
                            setInputKey((key) => key + 1);
                            onChange(null, null);
                        }}
                    >
                        <X />
                    </Button>
                )}
            </div>
            {file ? (
                <p className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                    <CheckCircle2 className="size-3" />
                    {`${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`}
                </p>
            ) : hint ? (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <FileText className="size-3" />
                    {hint}
                </p>
            ) : null}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
