import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, asc, desc, eq } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import { holderResult } from "@shared/gateway";
import { normalizeRepairCode } from "@shared/repair";
import { repairLookupSchema, repairRequestSchema } from "@shared/schemas";
import type { RepairOptions, RepairSummary } from "@shared/types";
import { AppError, requireCustomer, validationHook, type AppEnv } from "../middleware";
import { allowAttempt } from "../services/rate-limit";
import { createRepair, decideRepair, findRepair, payRepair, toDetail, toPublic } from "../services/repairs";
import { verifyIntent } from "../services/payment-intents";

const { repair, store, storeSettings } = schema;

const payBody = z.object({
  intentId: z.string({ error: "Vuelve a escribir tu tarjeta." }).min(1).max(60),
  code: z.string({ error: "Escribe el código de verificación." }).regex(/^\d{6}$/, "El código tiene 6 dígitos."),
});

/** Consultas sin sesión permitidas por dirección y por minuto (FR-006). */
const LOOKUP_LIMIT = 10;
const lookupFailed = () => new AppError(404, "REPAIR_NOT_FOUND", "No encontramos una reparación con esos datos.");

/** La reparación del cliente con sesión; la de otro responde como inexistente (FR-004). */
async function ownRepair(db: Db, userId: string, code: string) {
  const found = await findRepair(db, and(eq(repair.code, normalizeRepairCode(code)), eq(repair.userId, userId)));
  if (!found) throw new AppError(404, "NOT_FOUND", "No encontramos esa reparación.");
  return found;
}

async function options(db: Db): Promise<RepairOptions> {
  const [stores, [settings]] = await Promise.all([
    db
      .select({ id: store.id, name: store.name, address: store.address, district: store.district, hours: store.hours, phone: store.phone })
      .from(store)
      .where(eq(store.active, true))
      .orderBy(asc(store.sortOrder)),
    db.select({ fee: storeSettings.diagnosisFeeCents }).from(storeSettings).where(eq(storeSettings.id, 1)),
  ]);
  return { stores, diagnosisFeeCents: settings?.fee ?? 0 };
}

/** Servicio técnico del cliente y consulta pública (HU-61, HU-62, HU-65, HU-67). */
export const repairRoutes = new Hono<AppEnv>()
  .get("/options", async (c) => c.json(await options(c.get("db"))))
  .post("/", requireCustomer, zValidator("json", repairRequestSchema, validationHook), async (c) => {
    const code = await createRepair(c.get("db"), c.get("user")!.id, c.req.valid("json"));
    return c.json({ code }, 201);
  })
  /** Consulta sin sesión: código y DNI o correo; el mismo error si cualquiera falla (HU-62). */
  .post("/lookup", zValidator("json", repairLookupSchema, validationHook), async (c) => {
    const db = c.get("db");
    const ip = c.req.header("cf-connecting-ip") ?? "local";
    if (!(await allowAttempt(db, `reparacion:${ip}`, LOOKUP_LIMIT, 60_000)))
      throw new AppError(429, "TOO_MANY_REQUESTS", "Demasiados intentos. Espera un minuto y vuelve a probar.");
    const { code, document } = c.req.valid("json");
    const found = await findRepair(db, eq(repair.code, normalizeRepairCode(code)));
    if (!found) throw lookupFailed();
    if (document !== found.row.ownerDni && document.toLowerCase() !== found.owner.email.toLowerCase()) throw lookupFailed();
    return c.json(toPublic(found));
  })
  .get("/", requireCustomer, async (c) => {
    const rows = await c
      .get("db")
      .select()
      .from(repair)
      .where(eq(repair.userId, c.get("user")!.id))
      .orderBy(desc(repair.createdAt), desc(repair.code));
    return c.json(
      rows.map<RepairSummary>((r) => ({ code: r.code, device: `${r.deviceBrand} ${r.deviceModel}`, status: r.status, createdAt: r.createdAt.toISOString() })),
    );
  })
  .get("/:code", requireCustomer, async (c) => c.json(toDetail(await ownRepair(c.get("db"), c.get("user")!.id, c.req.param("code")))))
  .post("/:code/decision", requireCustomer, zValidator("json", z.object({ approve: z.boolean() }), validationHook), async (c) => {
    const db = c.get("db");
    const userId = c.get("user")!.id;
    const { row } = await ownRepair(db, userId, c.req.param("code"));
    await decideRepair(db, row, c.req.valid("json").approve, userId);
    return c.json(toDetail(await ownRepair(db, userId, row.code)));
  })
  /** Pago en línea de una reparación con la pasarela de prueba (HU-67, HU-76). */
  .post("/:code/pay", requireCustomer, zValidator("json", payBody, validationHook), async (c) => {
    const db = c.get("db");
    const userId = c.get("user")!.id;
    const { row } = await ownRepair(db, userId, c.req.param("code"));
    const body = c.req.valid("json");
    const intent = await verifyIntent(db, userId, { purpose: "repair", repairId: row.id }, body.intentId, body.code);
    if (holderResult(intent.holder).outcome !== "approved")
      throw new AppError(402, "CARD_PENDING", "El pago quedó pendiente y no se registró. Intenta con otra tarjeta o paga en el local.");
    await payRepair(db, row, "card", intent);
    return c.json(toDetail(await ownRepair(db, userId, row.code)));
  });
