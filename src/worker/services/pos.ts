import { and, asc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import { orderTotals, formatPEN } from "@shared/money";
import { docNumber, documentErrors, seriesFor, type CashSessionDto, type CashSummary, type PosProduct, type SaleDto, type SaleInput } from "@shared/pos";
import { variantLabel } from "@shared/variant";
import { AppError } from "../middleware";
import { audit } from "./audit";
import { nextDocumentNumber, operationNumber } from "./correlative";
import { recordAllocations, type Tx } from "./stock";
import { stockByStore, takeStock, type Allocation } from "./store-stock";
import { lockProduct, syncProductFromVariants } from "./variants";

const { store, cashSession, sale, saleItem, product, productVariant, user } = schema;

export interface Seller {
  id: string;
  role: "cajero" | "administrador";
}

const noSession = () => new AppError(409, "NO_SESSION", "Abre tu caja antes de vender.");

const openSessionOf = (userId: string) => and(eq(cashSession.userId, userId), isNull(cashSession.closedAt));

async function summaryOf(tx: Tx, sessionId: string): Promise<CashSummary[]> {
  return tx
    .select({ method: sale.paymentMethod, count: sql<number>`count(*)::int`, totalCents: sql<number>`coalesce(sum(${sale.totalCents}), 0)::int` })
    .from(sale)
    .where(eq(sale.sessionId, sessionId))
    .groupBy(sale.paymentMethod)
    .orderBy(asc(sale.paymentMethod));
}

const expected = (openingCents: number, summary: CashSummary[]) => openingCents + (summary.find((s) => s.method === "cash")?.totalCents ?? 0);

export async function currentSession(db: Db, userId: string): Promise<CashSessionDto | null> {
  const [row] = await db
    .select({ s: cashSession, storeName: store.name })
    .from(cashSession)
    .innerJoin(store, eq(store.id, cashSession.storeId))
    .where(openSessionOf(userId));
  if (!row) return null;
  const summary = await summaryOf(db, row.s.id);
  return {
    id: row.s.id, storeId: row.s.storeId, storeName: row.storeName, openingCents: row.s.openingCents,
    openedAt: row.s.openedAt.toISOString(), summary, expectedCents: expected(row.s.openingCents, summary),
  };
}

/** Abre la caja en el local del cajero; el administrador indica cuál (HU-81, RN-19). */
export async function openSession(db: Db, seller: Seller, input: { openingCents: number; storeId?: string }): Promise<void> {
  let storeId = input.storeId;
  if (seller.role === "cajero") {
    const [me] = await db.select({ storeId: user.storeId }).from(user).where(eq(user.id, seller.id));
    storeId = me?.storeId ?? undefined;
  }
  const [place] = storeId ? await db.select().from(store).where(and(eq(store.id, storeId), eq(store.active, true))) : [];
  if (!place) {
    const message = seller.role === "cajero" ? "Tu cuenta no tiene un local activo; pide al administrador que te asigne uno." : "Elige el local.";
    throw new AppError(400, "VALIDATION", message, { storeId: message });
  }
  await db.transaction(async (tx) => {
    const opened = await tx
      .insert(cashSession)
      .values({ id: crypto.randomUUID(), storeId: place.id, userId: seller.id, openingCents: input.openingCents })
      .onConflictDoNothing()
      .returning({ id: cashSession.id });
    if (!opened.length) throw new AppError(409, "SESSION_OPEN", "Ya tienes una caja abierta.");
    await audit(tx, seller.id, {
      action: "caja", entityType: "caja", entityId: opened[0]!.id, entityLabel: place.name,
      detail: `Caja abierta en ${place.name} con ${formatPEN(input.openingCents)}`,
    });
  });
}

/** Cierra la caja con el efectivo contado y guarda la diferencia; no se puede deshacer (HU-86). */
export async function closeSession(db: Db, seller: Seller, countedCents: number) {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(cashSession).where(openSessionOf(seller.id)).for("update");
    if (!row) throw noSession();
    const [place] = await tx.select({ name: store.name }).from(store).where(eq(store.id, row.storeId));
    const summary = await summaryOf(tx, row.id);
    const expectedCents = expected(row.openingCents, summary);
    const differenceCents = countedCents - expectedCents;
    await tx.update(cashSession).set({ closedAt: new Date(), countedCents, expectedCents, differenceCents }).where(eq(cashSession.id, row.id));
    await audit(tx, seller.id, {
      action: "caja", entityType: "caja", entityId: row.id, entityLabel: place!.name,
      detail: `Caja cerrada en ${place!.name}: esperado ${formatPEN(expectedCents)}, contado ${formatPEN(countedCents)}`,
    });
    return {
      id: row.id, storeId: row.storeId, storeName: place!.name, openingCents: row.openingCents,
      openedAt: row.openedAt.toISOString(), summary, expectedCents, countedCents, differenceCents,
    };
  });
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

/** Productos activos por nombre o SKU con el stock del local de la caja (HU-82). */
export async function searchProducts(db: Db, userId: string, q: string): Promise<PosProduct[]> {
  const [session] = await db.select({ storeId: cashSession.storeId }).from(cashSession).where(openSessionOf(userId));
  if (!session) throw noSession();
  const like = `%${escapeLike(q)}%`;
  const rows = await db
    .select({ p: product, v: productVariant })
    .from(product)
    .leftJoin(productVariant, and(eq(productVariant.productId, product.id), eq(productVariant.active, true)))
    .where(and(eq(product.active, true), or(ilike(product.name, like), ilike(productVariant.sku, like))))
    .orderBy(asc(product.name), asc(productVariant.sku))
    .limit(20);
  const items: PosProduct[] = [];
  for (const { p, v } of rows) {
    if (p.hasVariants && !v) continue;
    const item = { productId: p.id, variantId: v?.id ?? null };
    const at = await stockByStore(db, item, v?.stock ?? p.stock);
    items.push({
      ...item, name: p.name, variantLabel: v ? variantLabel(v) : null, sku: v?.sku ?? null,
      priceCents: v?.priceCents ?? p.priceCents, stock: at(session.storeId),
    });
  }
  return items;
}

interface SoldLine {
  productId: string;
  variantId: string | null;
  name: string;
  variantLabel: string | null;
  sku: string | null;
  unitPriceCents: number;
  quantity: number;
  after: number;
  allocations: Allocation[];
}

/** Descuenta una línea del local de la caja bajo bloqueo; precio y nombre salen de la base. */
async function takeLine(tx: Tx, storeId: string, line: { productId: string; variantId: string | null; quantity: number }): Promise<SoldLine> {
  await lockProduct(tx, line.productId);
  const [p] = await tx.select().from(product).where(eq(product.id, line.productId));
  const [v] = line.variantId
    ? await tx.select().from(productVariant).where(and(eq(productVariant.id, line.variantId), eq(productVariant.productId, line.productId)))
    : [];
  if (!p?.active || (p.hasVariants ? !v?.active : line.variantId !== null))
    throw new AppError(409, "STOCK", `${p?.name ?? "Un producto del ticket"} ya no se vende. Quítalo del ticket.`);
  const label = v ? variantLabel(v) : null;
  const shown = label ? `${p.name} (${label})` : p.name;
  const total = v?.stock ?? p.stock;
  const at = await stockByStore(tx, line, total);
  const available = at(storeId);
  const short = () => new AppError(409, "STOCK", `En este local quedan ${available} de ${shown}.`, undefined, { productId: p.id, variantId: line.variantId });
  if (available < line.quantity) throw short();
  const after = total - line.quantity;
  if (v) {
    await tx.update(productVariant).set({ stock: after }).where(eq(productVariant.id, v.id));
    await syncProductFromVariants(tx, p.id);
  } else await tx.update(product).set({ stock: after }).where(eq(product.id, p.id));
  const allocations = await takeStock(tx, line, line.quantity, after, { storeId });
  if (!allocations) throw short();
  return {
    ...line, name: p.name, variantLabel: label, sku: v?.sku ?? null, unitPriceCents: v?.priceCents ?? p.priceCents, after, allocations,
  };
}

/**
 * Registra la venta presencial: stock, número de comprobante, venta, líneas e historial en una sola
 * transacción (HU-82 a HU-84, RN-19). Un envío repetido devuelve la venta ya registrada.
 */
export async function registerSale(db: Db, seller: Seller, input: SaleInput): Promise<{ id: string; created: boolean }> {
  return db.transaction(async (tx) => {
    // La fila de la caja bloqueada ordena las ventas de un mismo cajero, también un doble envío.
    const [session] = await tx.select().from(cashSession).where(openSessionOf(seller.id)).for("update");
    const [done] = await tx.select({ id: sale.id }).from(sale).where(and(eq(sale.requestId, input.requestId), eq(sale.userId, seller.id)));
    if (done) return { id: done.id, created: false };
    if (!session) throw noSession();

    const merged = new Map<string, { productId: string; variantId: string | null; quantity: number }>();
    for (const l of input.lines) {
      const key = `${l.productId}:${l.variantId ?? ""}`;
      merged.set(key, { ...l, quantity: l.quantity + (merged.get(key)?.quantity ?? 0) });
    }
    const lines: SoldLine[] = [];
    // Orden estable: dos ventas con los mismos productos no se bloquean entre sí.
    for (const key of [...merged.keys()].sort()) lines.push(await takeLine(tx, session.storeId, merged.get(key)!));

    const { totalCents } = orderTotals(lines, 0, 0);
    if (totalCents !== input.expectedTotalCents)
      throw new AppError(409, "PRICE_CHANGED", "El total cambió. Revísalo antes de cobrar.", undefined, { totalCents });
    const errors = documentErrors(input.document, totalCents);
    if (input.payment.method === "cash" && input.payment.receivedCents < totalCents)
      errors["payment.receivedCents"] = `Faltan ${formatPEN(totalCents - input.payment.receivedCents)}.`;
    if (Object.keys(errors).length) throw new AppError(400, "VALIDATION", "Revisa los datos ingresados.", errors);

    const [place] = await tx.select({ seriesNumber: store.seriesNumber }).from(store).where(eq(store.id, session.storeId));
    const series = seriesFor(input.document.type, place!.seriesNumber);
    const number = await nextDocumentNumber(tx, series);
    const id = crypto.randomUUID();
    const cash = input.payment.method === "cash" ? input.payment.receivedCents : null;
    await tx.insert(sale).values({
      id, requestId: input.requestId, sessionId: session.id, storeId: session.storeId, userId: seller.id, totalCents,
      paymentMethod: input.payment.method,
      receivedCents: cash,
      changeCents: cash === null ? null : cash - totalCents,
      reference: input.payment.method === "card" ? await operationNumber(tx) : input.payment.method === "yape" ? input.payment.yapeCode : null,
      docType: input.document.type, series, number,
      customerDocument: input.document.number, customerName: input.document.name, customerAddress: input.document.address,
    });
    await tx.insert(saleItem).values(
      lines.map((l) => ({
        id: crypto.randomUUID(), saleId: id, productId: l.productId, variantId: l.variantId, name: l.name,
        variantLabel: l.variantLabel, sku: l.sku, unitPriceCents: l.unitPriceCents, quantity: l.quantity,
      })),
    );
    for (const l of lines)
      await recordAllocations(
        tx,
        {
          productId: l.productId, variantId: l.variantId, delta: -l.quantity, source: "venta",
          reason: `Venta ${docNumber(series, number)}`, actor: { type: seller.role, userId: seller.id },
        },
        l.after + l.quantity,
        l.allocations,
      );
    return { id, created: true };
  });
}

/** Comprobante de una venta; con `userId` solo las propias (HU-85). */
export async function loadSale(db: Db, id: string, userId?: string): Promise<SaleDto | null> {
  const [row] = await db
    .select({ s: sale, store, cashier: user.name })
    .from(sale)
    .innerJoin(store, eq(store.id, sale.storeId))
    .innerJoin(user, eq(user.id, sale.userId))
    .where(and(eq(sale.id, id), userId ? eq(sale.userId, userId) : undefined));
  if (!row) return null;
  const items = await db.select().from(saleItem).where(eq(saleItem.saleId, id)).orderBy(asc(saleItem.name), asc(saleItem.sku));
  const totals = orderTotals(items, 0, 0);
  const { s } = row;
  return {
    id: s.id, docType: s.docType, number: docNumber(s.series, s.number), createdAt: s.createdAt.toISOString(),
    store: { name: row.store.name, address: row.store.address, district: row.store.district, phone: row.store.phone },
    cashier: row.cashier,
    customer: { document: s.customerDocument, name: s.customerName, address: s.customerAddress },
    items: items.map((i) => ({
      name: i.name, variantLabel: i.variantLabel, sku: i.sku, unitPriceCents: i.unitPriceCents, quantity: i.quantity,
      lineTotalCents: i.unitPriceCents * i.quantity,
    })),
    totalCents: s.totalCents, taxableBaseCents: totals.taxableBaseCents, igvCents: totals.igvCents,
    paymentMethod: s.paymentMethod, receivedCents: s.receivedCents, changeCents: s.changeCents, reference: s.reference,
  };
}
