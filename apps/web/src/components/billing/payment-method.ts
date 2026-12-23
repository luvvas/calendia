import { i18n } from "@/i18n";

const PAYMENT_METHODS = ["pix", "cartao", "transferencia", "dinheiro", "outro"] as const;

export function paymentMethodName(method: string): string {
    const known = PAYMENT_METHODS.find((value) => value === method);
    return known ? i18n.t(`financeiro:paymentMethod.${known}`) : method;
}
