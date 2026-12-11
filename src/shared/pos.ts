import { z } from "zod";

/** Reglas de locales, caja y comprobantes, comunes a la web y al Worker (HU-77 a HU-86, RN-18, RN-19). */
export const ISSUER = { name: "R Cube", legalName: "R Cube S.A.C.", ruc: "20600000013" } as const;
export const DNI_REQUIRED_OVER_CENTS = 70_000;

export const DOC_TYPES = ["boleta", "factura"] as const;
export type DocType = (typeof DOC_TYPES)[number];
export const DOC_LABEL: Record<DocType, string> = { boleta: "Boleta de venta", factura: "Factura" };
export const POS_METHODS = ["cash", "card", "yape"] as const;
export type PosMethod = (typeof POS_METHODS)[number];
export const POS_METHOD_LABEL: Record<PosMethod, string> = { cash: "Efectivo", card: "Tarjeta", yape: "Yape" };

/** RUC de 11 dígitos que empieza en 10 o 20, con dígito verificador módulo 11. */
export function isValidRuc(ruc: string): boolean {
  if (!/^(10|20)\d{9}$/.test(ruc)) return false;
  const sum = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((acc, weight, i) => acc + weight * Number(ruc[i]), 0);
  return (11 - (sum % 11)) % 10 === Number(ruc[10]);
}

export const seriesFor = (type: DocType, seriesNumber: number) => `${type === "boleta" ? "B" : "F"}${String(seriesNumber).padStart(3, "0")}`;
export const docNumber = (series: string, number: number) => `${series}-${String(number).padStart(8, "0")}`;

const documentSchema = z.object({
  type: z.enum(DOC_TYPES),
  number: z.string().trim().max(11).default(""),
  name: z.string().trim().max(120).default(""),
  address: z.string().trim().max(200).default(""),
});
export type DocumentInput = z.infer<typeof documentSchema>;

/** Errores por campo del comprobante según su tipo y el total (RN-18). */
export function documentErrors(doc: DocumentInput, totalCents: number): Record<string, string> {
  const errors: Record<string, string> = {};
  if (doc.type === "factura") {
    if (!isValidRuc(doc.number)) errors["document.number"] = "Escribe un RUC válido de 11 dígitos.";
    if (!doc.name) errors["document.name"] = "Escribe la razón social.";
    if (!doc.address) errors["document.address"] = "Escribe la dirección.";
    return errors;
  }
  const required = totalCents > DNI_REQUIRED_OVER_CENTS;
  if ((required || doc.number) && !/^\d{8}$/.test(doc.number)) errors["document.number"] = "El DNI tiene 8 dígitos.";
  if (required && !doc.name) errors["document.name"] = "Escribe el nombre del cliente.";
  return errors;
}

export const saleSchema = z.object({
  requestId: z.uuid(),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1).nullable().default(null),
        quantity: z.number().int().min(1, "La cantidad mínima es 1.").max(999),
      }),
    )
    .min(1, "Agrega al menos un producto.")
    .max(50),
  payment: z.discriminatedUnion("method", [
    z.object({ method: z.literal("cash"), receivedCents: z.number({ error: "Escribe el monto recibido." }).int().min(0) }),
    z.object({ method: z.literal("card") }),
    z.object({ method: z.literal("yape"), yapeCode: z.string().trim().regex(/^\d{6,12}$/, "Escribe el código de operación (6 a 12 dígitos).") }),
  ]),
  document: documentSchema,
  expectedTotalCents: z.number().int().min(0),
});
export type SaleInput = z.infer<typeof saleSchema>;

const cents = z.number({ error: "Escribe el monto." }).int().min(0, "El monto no puede ser negativo.").max(100_000_000);
export const openSessionSchema = z.object({ openingCents: cents, storeId: z.string().min(1).optional() });
export const closeSessionSchema = z.object({ countedCents: cents });

const text = (message: string, max = 120) => z.string().trim().min(1, message).max(max);
export const storeSchema = z.object({
  name: text("Escribe el nombre."),
  address: text("Escribe la dirección.", 200),
  district: text("Escribe el distrito."),
  hours: text("Escribe el horario."),
  phone: z.string().trim().regex(/^\d{9}$/, "El teléfono tiene 9 dígitos."),
  active: z.boolean().default(true),
});
export type StoreInput = z.infer<typeof storeSchema>;

export const STAFF_ROLES = ["cajero", "tecnico"] as const;
export const staffSchema = z.object({
  name: text("Escribe el nombre."),
  email: z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido.")),
  password: z.string().min(8, "La contraseña tiene al menos 8 caracteres.").max(128),
  role: z.enum(STAFF_ROLES, { error: "Elige el rol." }),
  storeId: z.string({ error: "Elige el local." }).min(1, "Elige el local."),
});
export type StaffInput = z.infer<typeof staffSchema>;

const UNITS = ["", "UNO", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE", "DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE", "DIECISÉIS", "DIECISIETE", "DIECIOCHO", "DIECINUEVE", "VEINTE", "VEINTIUNO", "VEINTIDÓS", "VEINTITRÉS", "VEINTICUATRO", "VEINTICINCO", "VEINTISÉIS", "VEINTISIETE", "VEINTIOCHO", "VEINTINUEVE"];
const TENS = ["", "", "", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
const HUNDREDS = ["", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS", "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"];

function below1000(n: number): string {
  if (n === 100) return "CIEN";
  const rest = n % 100;
  const low = rest < 30 ? UNITS[rest]! : TENS[Math.floor(rest / 10)]! + (rest % 10 ? ` Y ${UNITS[rest % 10]}` : "");
  return [HUNDREDS[Math.floor(n / 100)], low].filter(Boolean).join(" ");
}

/** «VEINTIUNO» y «UNO» se apocopan delante de MIL y de MILLONES. */
const apocope = (words: string) => words.replace(/VEINTIUNO$/, "VEINTIÚN").replace(/UNO$/, "UN");

function integerWords(n: number): string {
  if (n === 0) return "CERO";
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const parts = [
    millions === 1 ? "UN MILLÓN" : millions ? `${apocope(below1000(millions))} MILLONES` : "",
    thousands === 1 ? "MIL" : thousands ? `${apocope(below1000(thousands))} MIL` : "",
    below1000(n % 1000),
  ];
  return parts.filter(Boolean).join(" ");
}

/** Total en letras como en los comprobantes peruanos (HU-85). */
export function amountInWords(totalCents: number): string {
  const soles = Math.floor(totalCents / 100);
  const cent = String(totalCents % 100).padStart(2, "0");
  return `SON: ${integerWords(soles)} CON ${cent}/100 ${soles === 1 ? "SOL" : "SOLES"}`;
}

export interface StoreRow {
  id: string;
  name: string;
  address: string;
  district: string;
  hours: string;
  phone: string;
  active: boolean;
  isMain: boolean;
  seriesNumber: number;
}
export interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: (typeof STAFF_ROLES)[number];
  storeId: string | null;
  blocked: boolean;
}
export interface ProductStoreStock {
  stores: { id: string; name: string; isMain: boolean; active: boolean }[];
  rows: { variantId: string | null; label: string | null; total: number; quantities: number[] }[];
}
export interface CashSummary {
  method: PosMethod;
  count: number;
  totalCents: number;
}
export interface CashSessionDto {
  id: string;
  storeId: string;
  storeName: string;
  openingCents: number;
  openedAt: string;
  summary: CashSummary[];
  /** Apertura más las ventas en efectivo. */
  expectedCents: number;
}
export interface CashCloseDto extends CashSessionDto {
  countedCents: number;
  differenceCents: number;
}
export interface PosProduct {
  productId: string;
  variantId: string | null;
  name: string;
  variantLabel: string | null;
  sku: string | null;
  priceCents: number;
  stock: number;
}
export interface SaleDto {
  id: string;
  docType: DocType;
  number: string;
  createdAt: string;
  store: { name: string; address: string; district: string; phone: string };
  cashier: string;
  customer: { document: string; name: string; address: string };
  items: { name: string; variantLabel: string | null; sku: string | null; unitPriceCents: number; quantity: number; lineTotalCents: number }[];
  totalCents: number;
  taxableBaseCents: number;
  igvCents: number;
  paymentMethod: PosMethod;
  receivedCents: number | null;
  changeCents: number | null;
  reference: string | null;
}
export const SALE_CHANNELS = ["all", "store", "online"] as const;
export interface SalesReportRow {
  createdAt: string;
  channel: "store" | "online";
  number: string;
  storeName: string;
  cashier: string | null;
  method: string;
  totalCents: number;
}
export interface SalesReport {
  items: SalesReportRow[];
  totalCents: number;
  cashiers: { id: string; name: string }[];
  stores: { id: string; name: string }[];
}
