import { and, eq, sql } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import { holderResult } from "@shared/gateway";
import { AppError } from "../middleware";
import type { Authorization } from "./gateway";
import type { Tx } from "./stock";

const { paymentIntent } = schema;
const MAX_ATTEMPTS = 3;
const LIFE_MS = 10 * 60_000;
const failed = () => new AppError(409, "VERIFICATION_FAILED", "La verificación ya no es válida. Vuelve a escribir tu tarjeta; no se cobró nada.");

export type Purpose = { purpose: "order" } | { purpose: "repair"; repairId: string };
export type PaymentIntent = typeof paymentIntent.$inferSelect;

/** Guarda la tarjeta ya autorizada (solo marca y 4 dígitos) y genera el código de 6 dígitos (HU-74). */
export async function createIntent(db: Db, userId: string, target: Purpose, auth: Authorization) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, "0");
  const id = crypto.randomUUID();
  await db.insert(paymentIntent).values({
    id, userId, purpose: target.purpose, repairId: target.purpose === "repair" ? target.repairId : null,
    brand: auth.brand, last4: auth.last4, installments: auth.installments, holder: auth.holder, code,
    expiresAt: new Date(Date.now() + LIFE_MS),
  });
  return { intentId: id, code };
}

/**
 * Comprueba el código (3 intentos, 10 minutos). Si el titular de prueba pide un rechazo, gasta la
 * verificación y responde con su motivo; si no, la devuelve para cobrar dentro de la transacción.
 */
export async function verifyIntent(db: Db, userId: string, target: Purpose, intentId: string, code: string): Promise<PaymentIntent> {
  const [intent] = await db.select().from(paymentIntent).where(and(eq(paymentIntent.id, intentId), eq(paymentIntent.userId, userId)));
  if (
    !intent || intent.status !== "open" || intent.expiresAt.getTime() < Date.now() || intent.purpose !== target.purpose ||
    (target.purpose === "repair" && intent.repairId !== target.repairId)
  )
    throw failed();
  if (intent.code !== code) {
    const [row] = await db
      .update(paymentIntent)
      .set({ attempts: sql`${paymentIntent.attempts} + 1`, status: sql`case when ${paymentIntent.attempts} + 1 >= ${MAX_ATTEMPTS} then 'cancelled' else 'open' end` })
      .where(and(eq(paymentIntent.id, intentId), eq(paymentIntent.status, "open")))
      .returning({ attempts: paymentIntent.attempts });
    const left = row ? MAX_ATTEMPTS - row.attempts : 0;
    if (left <= 0) throw failed();
    const message = `Código incorrecto. Te ${left === 1 ? "queda 1 intento" : `quedan ${left} intentos`}.`;
    throw new AppError(400, "VALIDATION", message, { "payment.code": message });
  }
  const result = holderResult(intent.holder);
  if (result.outcome === "rejected") {
    await db.update(paymentIntent).set({ status: "used" }).where(eq(paymentIntent.id, intentId));
    throw new AppError(402, "CARD_REJECTED", result.message);
  }
  return intent;
}

/** Marca la verificación como usada dentro de la transacción del cobro: un doble envío no cobra dos veces. */
export async function consumeIntent(tx: Tx, id: string): Promise<void> {
  const [row] = await tx
    .update(paymentIntent)
    .set({ status: "used" })
    .where(and(eq(paymentIntent.id, id), eq(paymentIntent.status, "open")))
    .returning({ id: paymentIntent.id });
  if (!row) throw failed();
}
