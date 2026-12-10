import { Hono, type Context } from "hono";
import { zValidator } from "@hono/zod-validator";
import { and, asc, eq, inArray } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import { repairQuoteSchema, repairStatusSchema } from "@shared/schemas";
import type { WorkshopOptions } from "@shared/types";
import { normalizeRepairCode } from "@shared/repair";
import { AppError, requireStaff, validationHook, type AppEnv } from "../middleware";
import { findRepair, moveRepair, quoteRepair, toWorkshop, type StaffActor } from "../services/repairs";

const { repair, store, storeSettings, user, product } = schema;

const codeParam = (c: Context<AppEnv>) => normalizeRepairCode(c.req.param("code") ?? "");
const actorOf = (c: Context<AppEnv>): StaffActor => {
  const me = c.get("user")!;
  return { type: me.role === "tecnico" ? "tecnico" : "administrador", userId: me.id };
};

async function detail(db: Db, code: string) {
  const found = await findRepair(db, eq(repair.code, code));
  if (!found) throw new AppError(404, "NOT_FOUND", "No encontramos esa reparación.");
  return toWorkshop(found);
}

async function options(db: Db): Promise<WorkshopOptions> {
  const [stores, technicians, [settings], parts] = await Promise.all([
    db.select({ id: store.id, name: store.name }).from(store).where(eq(store.active, true)).orderBy(asc(store.sortOrder)),
    db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(and(inArray(user.role, ["tecnico", "administrador"]), eq(user.blocked, false)))
      .orderBy(asc(user.name)),
    db.select({ fee: storeSettings.diagnosisFeeCents }).from(storeSettings).where(eq(storeSettings.id, 1)),
    // Repuestos: productos activos sin variantes (research R5).
    db
      .select({ id: product.id, name: product.name, priceCents: product.priceCents, stock: product.stock })
      .from(product)
      .where(and(eq(product.active, true), eq(product.hasVariants, false)))
      .orderBy(asc(product.name)),
  ]);
  return { stores, technicians, parts, diagnosisFeeCents: settings?.fee ?? 0 };
}

/** Taller (HU-66): solo técnico y administrador; el resto del panel sigue siendo solo del administrador. */
export const workshopRoutes = new Hono<AppEnv>()
  .use(requireStaff(["tecnico", "administrador"]))
  .get("/options", async (c) => c.json(await options(c.get("db"))))
  .post("/repairs/:code/status", zValidator("json", repairStatusSchema, validationHook), async (c) => {
    await moveRepair(c.get("db"), codeParam(c), c.req.valid("json"), actorOf(c));
    return c.json(await detail(c.get("db"), codeParam(c)));
  })
  .put("/repairs/:code/quote", zValidator("json", repairQuoteSchema, validationHook), async (c) => {
    await quoteRepair(c.get("db"), codeParam(c), c.req.valid("json"), actorOf(c));
    return c.json(await detail(c.get("db"), codeParam(c)));
  });
