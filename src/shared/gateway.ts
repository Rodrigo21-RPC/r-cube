import { z } from "zod";
import { isValidLuhn, onlyDigits } from "./luhn";

/** Reglas de la pasarela de prueba, comunes a la web y al Worker (HU-70 a HU-76, RN-16). */
export type CardBrand = "visa" | "mastercard" | "amex";
export const BRAND_LABEL: Record<CardBrand, string> = { visa: "Visa", mastercard: "Mastercard", amex: "American Express" };

export const TEST_CARDS = [
  { number: "4009175332806176", brand: "visa", debit: false, label: "Visa crédito", cvv: "123" },
  { number: "5031755734530604", brand: "mastercard", debit: false, label: "Mastercard crédito", cvv: "123" },
  { number: "371180303257522", brand: "amex", debit: false, label: "American Express", cvv: "1234" },
  { number: "4002768694395619", brand: "visa", debit: true, label: "Visa débito", cvv: "123" },
] as const;
export const TEST_EXPIRY = "11/30";

export const INSTALLMENTS = [1, 3, 6, 9, 12] as const;
export const DOCUMENT_TYPES = ["DNI", "CE", "RUC"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];
const DOCUMENT_RULE: Record<DocumentType, [RegExp, string]> = {
  DNI: [/^\d{8}$/, "El DNI tiene 8 dígitos."],
  CE: [/^[0-9A-Za-z]{9,12}$/, "El carné de extranjería tiene de 9 a 12 caracteres."],
  RUC: [/^(10|20)\d{9}$/, "El RUC tiene 11 dígitos y empieza en 10 o 20."],
};

export function cardBrand(input: string): CardBrand | null {
  const n = onlyDigits(input);
  if (/^4/.test(n)) return "visa";
  if (/^(5[0-5]|2[2-7])/.test(n)) return "mastercard"; // 50 es el rango de la Mastercard de prueba
  if (/^3[47]/.test(n)) return "amex";
  return null;
}

export const findTestCard = (input: string) => TEST_CARDS.find((c) => c.number === onlyDigits(input));

/** American Express y débito solo en 1 cuota (HU-71). */
export function installmentOptions(input: string): number[] {
  return cardBrand(input) === "amex" || findTestCard(input)?.debit ? [1] : [...INSTALLMENTS];
}
export const installmentCents = (totalCents: number, installments: number) => Math.round(totalCents / installments);

export const HOLDER_CODES = ["APRO", "CONT", "OTHE", "FUND", "SECU", "EXPI", "CALL", "OTRO"] as const;
export type HolderCode = (typeof HOLDER_CODES)[number];
const HOLDER_RESULT: Record<HolderCode, { outcome: "approved" | "pending" | "rejected"; message: string }> = {
  APRO: { outcome: "approved", message: "Pago aprobado." },
  CONT: { outcome: "pending", message: "El pago quedó pendiente de confirmación." },
  OTHE: { outcome: "rejected", message: "El pago fue rechazado. Prueba con otra tarjeta o elige otro método." },
  FUND: { outcome: "rejected", message: "La tarjeta no tiene fondos suficientes." },
  SECU: { outcome: "rejected", message: "El código de seguridad no es correcto." },
  EXPI: { outcome: "rejected", message: "La tarjeta está vencida o la fecha no es válida." },
  CALL: { outcome: "rejected", message: "Tu banco pide que autorices el pago. Llámalos o usa otra tarjeta." },
  OTRO: { outcome: "rejected", message: "Pago rechazado. Esta pasarela es de prueba: escribe APRO como nombre del titular para aprobar." },
};

/** El nombre del titular decide el resultado, como en los entornos de prueba (HU-72, RN-16). */
export function holderResult(name: string) {
  const upper = name.trim().toUpperCase();
  const code = (HOLDER_CODES as readonly string[]).includes(upper) ? (upper as HolderCode) : "OTRO";
  return { code, ...HOLDER_RESULT[code] };
}

export const paymentMethodLabel = (brand: CardBrand, last4: string) => `${BRAND_LABEL[brand]} •••• ${last4}`;

export const cardFormSchema = z
  .object({
    number: z.string().max(30),
    holder: z.string().trim().min(2, "Escribe el nombre del titular.").max(60),
    expMonth: z.number({ error: "Usa el formato MM/AA." }).int(),
    expYear: z.number({ error: "Usa el formato MM/AA." }).int(),
    cvv: z.string().max(4),
    documentType: z.enum(DOCUMENT_TYPES),
    document: z.string().trim().max(12),
    installments: z.number().int(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (!isValidLuhn(v.number)) issue("number", "El número de tarjeta no es válido.");
    const now = new Date();
    if (v.expMonth < 1 || v.expMonth > 12 || v.expYear * 12 + v.expMonth - 1 < now.getFullYear() * 12 + now.getMonth())
      issue("expMonth", "La tarjeta está vencida o la fecha no es válida.");
    const digits = cardBrand(v.number) === "amex" ? 4 : 3;
    if (!new RegExp(`^\\d{${digits}}$`).test(v.cvv)) issue("cvv", `El CVV tiene ${digits} dígitos.`);
    const [pattern, message] = DOCUMENT_RULE[v.documentType];
    if (!pattern.test(v.document)) issue("document", message);
  });
export type CardForm = z.infer<typeof cardFormSchema>;

/** Detalle del pago con tarjeta para el comprobante; los pagos antiguos solo tienen los 4 dígitos (HU-76). */
export function cardDetail(p: {
  cardBrand: CardBrand | null;
  cardLast4: string | null;
  installments: number | null;
  operationNumber: string | null;
  paidAt: string | null;
}): string {
  if (!p.cardLast4) return "";
  if (!p.cardBrand) return ` terminada en ${p.cardLast4}`;
  const parts = [paymentMethodLabel(p.cardBrand, p.cardLast4), p.installments === 1 ? "1 cuota" : `${p.installments} cuotas`, `Operación ${p.operationNumber}`];
  if (p.paidAt) parts.push(new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(p.paidAt)));
  return ` · ${parts.join(" · ")}`;
}
