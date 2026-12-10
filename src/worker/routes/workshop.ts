import { Hono, type Context } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { schema, type Db } from "@db/client";
import { repairQuoteSchema, repairStatusSchema } from "@shared/schemas";
import type { WorkshopOptions, WorkshopPage } from "@shared/types";
import { normalizeRepairCode, REPAIR_STATUSES } from "@shared/repair";
import { AppError, requireStaff, validationHook, type AppEnv } from "../middleware";
import { findRepair, moveRepair, payRepair, quoteRepair, repairByCode, toWorkshop, type StaffActor } from "../services/repairs";

const { repair, store, storeSettings, user, product } = schema;
const PAGE = 20;
const STAFF = ["tecnico", "administrador"] as const;

const listQuery = z.object({
  status: z.enum(REPAIR_STATUSES).optional(),
  store: z.string().max(60).optional(),
  technician: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

async function list(db: Db, q: z.infer<typeof listQuery>): Promise<WorkshopPage> {
  const owner = alias(user, "owner");
  const technician = alias(user, "technician");
  const where = and(
    q.status ? eq(repair.status, q.status) : undefined,
    q.store ? eq(repair.storeId, q.store) : undefined,
    q.technician ? eq(repair.technicianId, q.technician) : undefined,
  );
  const [[{ total } = { total: 0 }], rows] = await Promise.all([
    db.select({ total: count() }).from(repair).where(where),
    db
      .select({ r: repair, store: store.name, customer: owner.name, technician: technician.name })
      .from(repair)
      .innerJoin(store, eq(store.id, repair.storeId))
      .innerJoin(owner, eq(owner.id, repair.userId))
      .leftJoin(technician, eq(technician.id, repair.technicianId))
      .where(where)
      .orderBy(desc(repair.createdAt), desc(repair.code))
      .limit(PAGE)
      .offset((q.page - 1) * PAGE),
  ]);
  return {
    items: rows.map(({ r, store: place, customer, technician: assigned }) => ({
      code: r.code,
      device: `${r.deviceBrand} ${r.deviceModel}`,
      status: r.status,
      store: place,
      customer,
      technician: assigned,
      createdAt: r.createdAt.toISOString(),
    })),
    total,
    page: q.page,
    pageSize: PAGE,
  };
}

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
      .where(and(inArray(user.role, STAFF), eq(user.blocked, false)))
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
  .get("/repairs", zValidator("query", listQuery, validationHook), async (c) => c.json(await list(c.get("db"), c.req.valid("query"))))
  .get("/repairs/:code", async (c) => c.json(await detail(c.get("db"), codeParam(c))))
  /** La asignación es informativa: cualquiera del taller puede actuar (FR-019). */
  .put("/repairs/:code/technician", zValidator("json", z.object({ technicianId: z.string().min(1).max(100).nullable() }), validationHook), async (c) => {
    const db = c.get("db");
    const { technicianId } = c.req.valid("json");
    const row = await repairByCode(db, codeParam(c));
    if (technicianId) {
      const [staff] = await db.select({ id: user.id }).from(user).where(and(eq(user.id, technicianId), inArray(user.role, STAFF), eq(user.blocked, false)));
      if (!staff) {
        const message = "Elige una persona del taller.";
        throw new AppError(400, "VALIDATION", message, { technicianId: message });
      }
    }
    await db.update(repair).set({ technicianId }).where(eq(repair.id, row.id));
    return c.json(await detail(db, row.code));
  })
  .post("/repairs/:code/status", zValidator("json", repairStatusSchema, validationHook), async (c) => {
    await moveRepair(c.get("db"), codeParam(c), c.req.valid("json"), actorOf(c));
    return c.json(await detail(c.get("db"), codeParam(c)));
  })
  .put("/repairs/:code/quote", zValidator("json", repairQuoteSchema, validationHook), async (c) => {
    await quoteRepair(c.get("db"), codeParam(c), c.req.valid("json"), actorOf(c));
    return c.json(await detail(c.get("db"), codeParam(c)));
  })
  /** Cobro en el local antes de entregar (HU-67). */
  .post("/repairs/:code/collect", async (c) => {
    await payRepair(c.get("db"), await repairByCode(c.get("db"), codeParam(c)), "local");
    return c.json(await detail(c.get("db"), codeParam(c)));
  });
