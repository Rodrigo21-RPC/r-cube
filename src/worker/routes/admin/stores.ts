import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import { storeSchema } from "@shared/pos";
import { AppError, validationHook, type AppEnv } from "../../middleware";
import { audit } from "../../services/audit";

const { store, storeStock, cashSession } = schema;

const list = (db: Db) =>
  db
    .select({
      id: store.id, name: store.name, address: store.address, district: store.district, hours: store.hours, phone: store.phone,
      active: store.active, isMain: store.isMain, seriesNumber: store.seriesNumber,
    })
    .from(store)
    .orderBy(sql`${store.isMain} desc`, asc(store.sortOrder), asc(store.name));

/** Locales de R Cube (HU-77). */
export const storeRoutes = new Hono<AppEnv>()
  .get("/stores", async (c) => c.json({ items: await list(c.get("db")) }))
  .post("/stores", zValidator("json", storeSchema, validationHook), async (c) => {
    const body = c.req.valid("json");
    await c.get("db").transaction(async (tx) => {
      const [{ series, order } = { series: 0, order: 0 }] = await tx
        .select({ series: sql<number>`coalesce(max(${store.seriesNumber}), 0)::int`, order: sql<number>`coalesce(max(${store.sortOrder}), 0)::int` })
        .from(store);
      const id = crypto.randomUUID();
      await tx.insert(store).values({ ...body, id, seriesNumber: series + 1, sortOrder: order + 1 });
      await audit(tx, c.get("user")!.id, { action: "local", entityType: "local", entityId: id, entityLabel: body.name, detail: `Local creado: ${body.name}`, after: body });
    });
    return c.json({ items: await list(c.get("db")) }, 201);
  })
  .patch("/stores/:id", zValidator("json", storeSchema, validationHook), async (c) => {
    const body = c.req.valid("json");
    const id = c.req.param("id");
    await c.get("db").transaction(async (tx) => {
      const [current] = await tx.select().from(store).where(eq(store.id, id)).for("update");
      if (!current) throw new AppError(404, "NOT_FOUND", "El local no existe.");
      if (current.active && !body.active) {
        if (current.isMain) throw new AppError(409, "MAIN_STORE", "El local principal no se puede desactivar.");
        const [stock] = await tx.select({ id: storeStock.id }).from(storeStock).where(and(eq(storeStock.storeId, id), sql`${storeStock.quantity} > 0`)).limit(1);
        if (stock) throw new AppError(409, "STORE_IN_USE", "El local todavía tiene stock: ajústalo a cero antes de desactivarlo.");
        const [open] = await tx.select({ id: cashSession.id }).from(cashSession).where(and(eq(cashSession.storeId, id), isNull(cashSession.closedAt))).limit(1);
        if (open) throw new AppError(409, "STORE_IN_USE", "El local tiene una caja abierta: ciérrala antes de desactivarlo.");
      }
      await tx.update(store).set(body).where(eq(store.id, id));
      await audit(tx, c.get("user")!.id, { action: "local", entityType: "local", entityId: id, entityLabel: body.name, detail: `Local editado: ${body.name}`, before: current, after: body });
    });
    return c.json({ items: await list(c.get("db")) });
  });
