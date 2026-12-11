import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { schema, type Db } from "@db/client";
import { toCsv } from "@shared/csv";
import { docNumber, POS_METHOD_LABEL, SALE_CHANNELS, type SalesReport, type SalesReportRow } from "@shared/pos";
import { PAYMENT_LABEL } from "@shared/types";
import { validationHook, type AppEnv } from "../../middleware";

const { sale, store, user, orders } = schema;
const LIMIT = 2000;
/** Un pedido en línea cuenta como venta desde que está pagado. */
const SOLD = ["paid", "preparing", "shipped", "delivered"] as const;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida.").optional();
const filters = z.object({
  from: date,
  to: date,
  storeId: z.string().min(1).optional(),
  userId: z.string().min(1).optional(),
  channel: z.enum(SALE_CHANNELS).default("all"),
});
type Filters = z.infer<typeof filters>;

const dated = (column: AnyPgColumn, f: Filters) => {
  const where: SQL[] = [];
  if (f.from) where.push(sql`(${column} at time zone 'America/Lima')::date >= ${f.from}::date`);
  if (f.to) where.push(sql`(${column} at time zone 'America/Lima')::date <= ${f.to}::date`);
  return where;
};

/** Ventas presenciales y pedidos pagados juntos; un envío se atribuye al local principal (HU-87). */
async function report(db: Db, f: Filters): Promise<SalesReport> {
  const stores = await db.select({ id: store.id, name: store.name, isMain: store.isMain }).from(store).orderBy(asc(store.sortOrder));
  const main = stores.find((s) => s.isMain);
  const nameOf = (id: string | null) => stores.find((s) => s.id === (id ?? main?.id))?.name ?? "";
  const cashiers = await db.selectDistinct({ id: user.id, name: user.name }).from(sale).innerJoin(user, eq(user.id, sale.userId)).orderBy(asc(user.name));

  const items: SalesReportRow[] = [];
  if (f.channel !== "online") {
    const rows = await db
      .select({ s: sale, cashier: user.name })
      .from(sale)
      .innerJoin(user, eq(user.id, sale.userId))
      .where(and(...dated(sale.createdAt, f), f.storeId ? eq(sale.storeId, f.storeId) : undefined, f.userId ? eq(sale.userId, f.userId) : undefined))
      .orderBy(desc(sale.createdAt))
      .limit(LIMIT);
    for (const { s, cashier } of rows)
      items.push({
        createdAt: s.createdAt.toISOString(), channel: "store", number: docNumber(s.series, s.number), storeName: nameOf(s.storeId),
        cashier, method: POS_METHOD_LABEL[s.paymentMethod], totalCents: s.totalCents,
      });
  }
  // El filtro por cajero deja fuera los pedidos en línea: no los atiende nadie en caja.
  if (f.channel !== "store" && !f.userId) {
    const rows = await db
      .select()
      .from(orders)
      .where(
        and(
          inArray(orders.status, [...SOLD]),
          ...dated(orders.createdAt, f),
          f.storeId ? sql`coalesce(${orders.pickupStoreId}, ${main?.id ?? ""}) = ${f.storeId}` : undefined,
        ),
      )
      .orderBy(desc(orders.createdAt))
      .limit(LIMIT);
    for (const o of rows)
      items.push({
        createdAt: o.createdAt.toISOString(), channel: "online", number: o.number, storeName: nameOf(o.pickupStoreId),
        cashier: null, method: PAYMENT_LABEL[o.paymentMethod], totalCents: o.totalCents,
      });
  }
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items, totalCents: items.reduce((sum, r) => sum + r.totalCents, 0), cashiers, stores: stores.map(({ id, name }) => ({ id, name })) };
}

const when = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });

/** Reporte de ventas del panel y su exportación (HU-87). */
export const salesRoutes = new Hono<AppEnv>()
  .get("/sales", zValidator("query", filters, validationHook), async (c) => c.json(await report(c.get("db"), c.req.valid("query"))))
  .get("/sales.csv", zValidator("query", filters, validationHook), async (c) => {
    const { items } = await report(c.get("db"), c.req.valid("query"));
    const csv = toCsv(
      ["Fecha", "Canal", "Número", "Local", "Cajero", "Medio", "Total"],
      items.map((r) => [when.format(new Date(r.createdAt)), r.channel === "store" ? "Local" : "En línea", r.number, r.storeName, r.cashier ?? "", r.method, (r.totalCents / 100).toFixed(2)]),
    );
    return new Response(csv, {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="ventas-${new Date().toISOString().slice(0, 10)}.csv"` },
    });
  });
