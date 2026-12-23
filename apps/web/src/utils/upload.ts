import { i18n } from "@/i18n";

type UploadTarget = {
    uploadUrl: string;
    method: "PUT";
    headers: Record<string, string>;
};

export async function uploadFileToTarget(file: File, target: UploadTarget) {
    const response = await fetch(target.uploadUrl, {
        method: target.method,
        headers: target.headers,
        body: file,
    });

    if (!response.ok) {
        throw new Error(i18n.t("errors.upload"));
    }
}
