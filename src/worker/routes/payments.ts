import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { schema } from "@db/client";
import { cardFormSchema } from "@shared/gateway";
import { normalizeRepairCode } from "@shared/repair";
import { AppError, requireCustomer, validationHook, type AppEnv } from "../middleware";
import { testGateway } from "../services/gateway";
import { createIntent, type Purpose } from "../services/payment-intents";
import { findRepair, pendingCents } from "../services/repairs";

const { repair } = schema;

/** Paso 1 de la pasarela: valida la tarjeta de prueba y abre la verificación (HU-70 a HU-74). */
export const paymentGatewayRoutes = new Hono<AppEnv>().post(
  "/card",
  requireCustomer,
  zValidator("json", z.object({ repairCode: z.string().max(20).optional() }).and(cardFormSchema), validationHook),
  async (c) => {
    const db = c.get("db");
    const userId = c.get("user")!.id;
    const { repairCode, ...card } = c.req.valid("json");
    let target: Purpose = { purpose: "order" };
    if (repairCode) {
      const found = await findRepair(db, and(eq(repair.code, normalizeRepairCode(repairCode)), eq(repair.userId, userId)));
      if (!found) throw new AppError(404, "NOT_FOUND", "No encontramos esa reparación.");
      if (found.row.status !== "ready" || found.row.paidAt !== null || pendingCents(found.row) <= 0)
        throw new AppError(409, "NOTHING_TO_PAY", "Esta reparación no tiene un pago pendiente.");
      target = { purpose: "repair", repairId: found.row.id };
    }
    const auth = testGateway.authorize(card);
    const intent = await createIntent(db, userId, target, auth);
    // El código se devuelve porque es una pasarela de prueba y la pantalla lo muestra (HU-74).
    return c.json({ intentId: intent.intentId, brand: auth.brand, last4: auth.last4, testCode: intent.code }, 201);
  },
);
