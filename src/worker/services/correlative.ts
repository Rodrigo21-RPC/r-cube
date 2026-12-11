import { eq, sql } from "drizzle-orm";
import { schema } from "@db/client";
import { AppError } from "../middleware";
import type { Tx } from "./stock";

const { correlative } = schema;

/** Número siguiente de una serie, sin saltos: la fila queda bloqueada hasta el commit (principio VII). */
export async function nextNumber(tx: Tx, name: "order" | "repair" | "operation"): Promise<number> {
  const [row] = await tx
    .update(correlative)
    .set({ lastValue: sql`${correlative.lastValue} + 1` })
    .where(eq(correlative.name, name))
    .returning({ value: correlative.lastValue });
  if (!row) throw new AppError(503, "NOT_CONFIGURED", "La tienda aún no está configurada.");
  return row.value;
}

/** Correlativo de una serie de comprobantes de caja: la fila nace con el primero y no deja huecos (HU-83). */
export async function nextDocumentNumber(tx: Tx, series: string): Promise<number> {
  const [row] = await tx
    .insert(correlative)
    .values({ name: `doc:${series}`, lastValue: 1 })
    .onConflictDoUpdate({ target: correlative.name, set: { lastValue: sql`${correlative.lastValue} + 1` } })
    .returning({ value: correlative.lastValue });
  return row!.value;
}

/** Número de operación del comprobante: OP-000001 (HU-76). */
export const operationNumber = async (tx: Tx) => `OP-${String(await nextNumber(tx, "operation")).padStart(6, "0")}`;
