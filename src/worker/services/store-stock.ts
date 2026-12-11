import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { schema } from "@db/client";
import type { Tx } from "./stock";

const { store, storeStock } = schema;

/** Producto simple o variante cuyo stock se reparte entre locales. */
export interface Item {
  productId: string;
  variantId?: string | null;
}

/** Unidades tomadas de un local; `null` es el principal, que no tiene fila propia. */
export interface Allocation {
  storeId: string | null;
  quantity: number;
}

const rowsOf = (item: Item) =>
  and(eq(storeStock.productId, item.productId), item.variantId ? eq(storeStock.variantId, item.variantId) : isNull(storeStock.variantId));

async function storeFlags(tx: Tx, storeId: string) {
  const [row] = await tx.select({ isMain: store.isMain, active: store.active }).from(store).where(eq(store.id, storeId));
  return row;
}

/** Suma de lo que hay fuera del principal. */
export async function heldElsewhere(tx: Tx, item: Item): Promise<number> {
  const [row] = await tx.select({ total: sql<number>`coalesce(sum(${storeStock.quantity}), 0)::int` }).from(storeStock).where(rowsOf(item));
  return row?.total ?? 0;
}

/** Baja la fila de un local no principal solo si alcanza. */
async function takeFromRow(tx: Tx, item: Item, storeId: string, quantity: number): Promise<boolean> {
  const rows = await tx
    .update(storeStock)
    .set({ quantity: sql`${storeStock.quantity} - ${quantity}::int` })
    .where(and(rowsOf(item), eq(storeStock.storeId, storeId), sql`${storeStock.quantity} >= ${quantity}::int`))
    .returning({ id: storeStock.id });
  return rows.length > 0;
}

/**
 * Reparte entre los locales unidades que ya se descontaron del total (la fila del producto está bloqueada).
 * Con `storeId` salen de ese local o devuelve null si no le alcanza; sin él, salen primero de `preferStoreId`,
 * después del principal y al final de los demás en su orden (RN-17).
 */
export async function takeStock(
  tx: Tx,
  item: Item,
  quantity: number,
  totalAfter: number,
  from: { storeId?: string | null; preferStoreId?: string | null } = {},
): Promise<Allocation[] | null> {
  if (from.storeId) {
    if ((await storeFlags(tx, from.storeId))?.isMain)
      return (await heldElsewhere(tx, item)) <= totalAfter ? [{ storeId: null, quantity }] : null;
    return (await takeFromRow(tx, item, from.storeId, quantity)) ? [{ storeId: from.storeId, quantity }] : null;
  }
  const taken: Allocation[] = [];
  const rows = await tx
    .select({ storeId: storeStock.storeId, quantity: storeStock.quantity })
    .from(storeStock)
    .innerJoin(store, eq(store.id, storeStock.storeId))
    .where(rowsOf(item))
    .orderBy(sql`(${store.id} = ${from.preferStoreId ?? ""}) desc`, asc(store.sortOrder), asc(store.id));
  let held = rows.reduce((sum, r) => sum + r.quantity, 0);
  let pending = quantity;
  for (const r of rows) {
    const preferred = r.storeId === from.preferStoreId;
    // Los demás solo ponen lo que el principal no puede cubrir.
    const wanted = preferred ? pending : held - totalAfter;
    const take = Math.min(r.quantity, Math.max(0, wanted), pending);
    if (take === 0) continue;
    await takeFromRow(tx, item, r.storeId, take);
    taken.push({ storeId: r.storeId, quantity: take });
    held -= take;
    pending -= take;
  }
  if (pending > 0) taken.unshift({ storeId: null, quantity: pending });
  return taken;
}

/** Suma unidades a un local; devuelve su id, o null si se quedan en el principal (también si está desactivado). */
export async function giveStock(tx: Tx, item: Item, storeId: string | null | undefined, quantity: number): Promise<string | null> {
  if (!storeId) return null;
  const flags = await storeFlags(tx, storeId);
  if (!flags || flags.isMain || !flags.active) return null;
  const updated = await tx
    .update(storeStock)
    .set({ quantity: sql`${storeStock.quantity} + ${quantity}::int` })
    .where(and(rowsOf(item), eq(storeStock.storeId, storeId)))
    .returning({ id: storeStock.id });
  if (!updated.length)
    await tx.insert(storeStock).values({ id: crypto.randomUUID(), storeId, productId: item.productId, variantId: item.variantId ?? null, quantity });
  return storeId;
}

/** Locales activos, con el principal primero. */
export const activeStores = (tx: Tx) =>
  tx.select().from(store).where(eq(store.active, true)).orderBy(sql`${store.isMain} desc`, asc(store.sortOrder), asc(store.name));

/** Unidades de un producto o variante en cada local: el principal es el total menos los demás (HU-78). */
export async function stockByStore(tx: Tx, item: Item, total: number): Promise<(storeId: string) => number> {
  const rows = await tx.select({ storeId: storeStock.storeId, quantity: storeStock.quantity }).from(storeStock).where(rowsOf(item));
  const [main] = await tx.select({ id: store.id }).from(store).where(eq(store.isMain, true));
  const held = rows.reduce((sum, r) => sum + r.quantity, 0);
  return (storeId) => (storeId === main?.id ? Math.max(0, total - held) : (rows.find((r) => r.storeId === storeId)?.quantity ?? 0));
}

/** Locales activos que tienen todas las líneas pedidas (HU-88). */
export async function storesWithAll(tx: Tx, lines: (Item & { quantity: number; total: number })[]) {
  let stores = await activeStores(tx);
  for (const line of lines) {
    const at = await stockByStore(tx, line, line.total);
    stores = stores.filter((s) => at(s.id) >= line.quantity);
  }
  return stores;
}
