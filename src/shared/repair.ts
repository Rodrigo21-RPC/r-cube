/** Reglas puras del servicio técnico, compartidas por el Worker y la web (HU-61 a HU-69, RN-15). */
import { limaToday } from "./coupon";
import type { Cents } from "./money";

export const REPAIR_STATUSES = [
  "requested",
  "received",
  "diagnosing",
  "quoted",
  "approved",
  "rejected",
  "repairing",
  "ready",
  "delivered",
] as const;
export type RepairStatus = (typeof REPAIR_STATUSES)[number];

export const repairStatusLabel: Record<RepairStatus, string> = {
  requested: "Solicitada",
  received: "Recibida",
  diagnosing: "En diagnóstico",
  quoted: "Cotizada",
  approved: "Aprobada",
  rejected: "Rechazada",
  repairing: "En reparación",
  ready: "Lista para recoger",
  delivered: "Entregada",
};

export const DEVICE_TYPES = ["celular", "laptop", "tablet", "smartwatch", "otro"] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

export const deviceTypeLabel: Record<DeviceType, string> = {
  celular: "Celular",
  laptop: "Laptop",
  tablet: "Tablet",
  smartwatch: "Smartwatch",
  otro: "Otro",
};

export type RepairActor = "cliente" | "taller";

const WORKSHOP: Record<RepairStatus, readonly RepairStatus[]> = {
  requested: ["received", "rejected"],
  received: ["diagnosing"],
  diagnosing: ["quoted"],
  quoted: [],
  approved: ["repairing"],
  rejected: ["ready"],
  repairing: ["ready"],
  ready: ["delivered"],
  delivered: [],
};

/** Estados a los que puede pasar. Una reparación rechazada antes de cotizar (el local no la aceptó) termina ahí. */
export function nextStatuses(from: RepairStatus, actor: RepairActor, quoted: boolean): readonly RepairStatus[] {
  if (actor === "cliente") return from === "quoted" ? ["approved", "rejected"] : [];
  if (from === "rejected" && !quoted) return [];
  return WORKSHOP[from];
}

export function canMove(from: RepairStatus, to: RepairStatus, actor: RepairActor, quoted: boolean): boolean {
  return nextStatuses(from, actor, quoted).includes(to);
}

/** Total si aprobó; solo el diagnóstico si rechazó la cotización; cero antes de decidir o sin cotización. */
export function amountDue(r: { totalCents: Cents; diagnosisFeeCents: Cents; quoted: boolean; approved: boolean | null }): Cents {
  if (!r.quoted || r.approved === null) return 0;
  return r.approved ? r.totalCents : r.diagnosisFeeCents;
}

export const WARRANTY_DAYS = 90;

/** Fecha (YYYY-MM-DD) hasta la que dura la garantía, contada desde el día de entrega en Lima (HU-68). */
export function warrantyUntil(deliveredAt: Date): string {
  const day = new Date(`${limaToday(deliveredAt)}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + WARRANTY_DAYS);
  return day.toISOString().slice(0, 10);
}

export const repairMessage = (code: string, to: RepairStatus) => `Tu reparación ${code} está ${repairStatusLabel[to]}`;

export const formatRepairCode = (n: number) => `RS-${String(n).padStart(6, "0")}`;

/** Acepta el código escrito en minúsculas o con espacios en la consulta pública (HU-62). */
export const normalizeRepairCode = (input: string) => input.replace(/\s+/g, "").toUpperCase();
