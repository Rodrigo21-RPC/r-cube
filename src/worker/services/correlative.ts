import { eq, sql } from "drizzle-orm";
import { schema } from "@db/client";
import { AppError } from "../middleware";
import type { Tx } from "./stock";

const { correlative } = schema;

/** Número siguiente de una serie, sin saltos: la fila queda bloqueada hasta el commit (principio VII). */
export async function nextNumber(tx: Tx, name: "order" | "repair"): Promise<number> {
  const [row] = await tx
    .update(correlative)
    .set({ lastValue: sql`${correlative.lastValue} + 1` })
    .where(eq(correlative.name, name))
    .returning({ value: correlative.lastValue });
  if (!row) throw new AppError(503, "NOT_CONFIGURED", "La tienda aún no está configurada.");
  return row.value;
}
