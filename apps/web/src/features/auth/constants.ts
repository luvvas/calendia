import type { TFunction } from "i18next";
import * as z from "zod/v3";

export const createEmailSchema = (t: TFunction<"auth">) =>
    z.string().min(1, t("validation.emailRequired")).email(t("validation.emailInvalid"));

export const createPasswordSchema = (t: TFunction<"auth">) => z.string().min(8, t("validation.passwordMin"));
