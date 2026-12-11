import { and, asc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import { amountDue, canMove, formatRepairCode, warrantyUntil, type RepairStatus } from "@shared/repair";
import type { RepairQuoteInput, RepairRequestInput } from "@shared/schemas";
import type { PublicRepair, RepairDetail, RepairEventDto, WorkshopRepair } from "@shared/types";
import { AppError } from "../middleware";
import { nextNumber, operationNumber } from "./correlative";
import { consumeIntent, type PaymentIntent } from "./payment-intents";
import { notifyRepairStatus } from "./notifications";
import { applyStockChange, type Tx } from "./stock";

const { repair, repairEvent, repairPart, store, user, product, storeSettings } = schema;

/** Crea la solicitud con su código y el primer evento en una sola transacción (HU-61, FR-001 a FR-003). */
export async function createRepair(db: Db, userId: string, input: RepairRequestInput): Promise<string> {
  const [place] = await db.select({ id: store.id }).from(store).where(and(eq(store.id, input.storeId), eq(store.active, true)));
  if (!place) {
    const message = "Ese local no está disponible; elige otro.";
    throw new AppError(400, "VALIDATION", message, { storeId: message });
  }
  return db.transaction(async (tx) => {
    const id = crypto.randomUUID();
    const code = formatRepairCode(await nextNumber(tx, "repair"));
    await tx.insert(repair).values({
      id,
      code,
      userId,
      storeId: input.storeId,
      deviceType: input.deviceType,
      deviceBrand: input.brand,
      deviceModel: input.model,
      issue: input.issue,
      accessories: input.accessories,
      ownerDni: input.dni,
    });
    await tx.insert(repairEvent).values({
      id: crypto.randomUUID(),
      repairId: id,
      toStatus: "requested",
      actorType: "cliente",
      actorUserId: userId,
    });
    return code;
  });
}

export type RepairRow = typeof repair.$inferSelect;

/** Reparación con su local, dueño, técnico, repuestos y eventos; null si no cumple la condición. */
export async function findRepair(db: Tx, where: SQL | undefined) {
  const [row] = await db.select().from(repair).where(where);
  if (!row) return null;
  const [[place], [owner], technician, parts, events] = await Promise.all([
    db.select().from(store).where(eq(store.id, row.storeId)),
    db.select({ name: user.name, email: user.email, phone: user.phone }).from(user).where(eq(user.id, row.userId)),
    row.technicianId
      ? db.select({ id: user.id, name: user.name }).from(user).where(eq(user.id, row.technicianId))
      : Promise.resolve([]),
    db.select().from(repairPart).where(eq(repairPart.repairId, row.id)).orderBy(asc(repairPart.productName)),
    db
      .select({ e: repairEvent, author: user.name })
      .from(repairEvent)
      .innerJoin(user, eq(user.id, repairEvent.actorUserId))
      .where(eq(repairEvent.repairId, row.id))
      .orderBy(asc(repairEvent.createdAt), asc(repairEvent.id)),
  ]);
  return { row, store: place!, owner: owner!, technician: technician[0] ?? null, parts, events };
}
export type LoadedRepair = NonNullable<Awaited<ReturnType<typeof findRepair>>>;

/** Lo que ve quien consulta sin sesión: sin nombres ni datos personales (HU-62, FR-005). */
export function toPublic({ row, store: place, parts, events }: LoadedRepair): PublicRepair {
  const timeline: RepairEventDto[] = events.map(({ e }) => ({
    status: e.toStatus,
    at: e.createdAt.toISOString(),
    author: e.actorType === "cliente" ? "Cliente" : "Taller",
    note: e.note,
  }));
  const quoted = row.quotedAt !== null;
  return {
    code: row.code,
    deviceType: row.deviceType,
    brand: row.deviceBrand,
    model: row.deviceModel,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    store: { id: place.id, name: place.name, address: place.address, district: place.district, hours: place.hours, phone: place.phone },
    timeline,
    quote: quoted
      ? {
          diagnosis: row.diagnosis,
          parts: parts.map((p) => ({ name: p.productName, unitPriceCents: p.unitPriceCents, quantity: p.quantity, lineTotalCents: p.unitPriceCents * p.quantity })),
          partsCents: row.partsCents,
          laborCents: row.laborCents,
          totalCents: row.totalCents,
          diagnosisFeeCents: row.diagnosisFeeCents,
          estimatedDays: row.estimatedDays,
        }
      : null,
    approved: row.approved,
    amountDueCents: amountDue({ totalCents: row.totalCents, diagnosisFeeCents: row.diagnosisFeeCents, quoted, approved: row.approved }),
    paid: row.paidAt !== null,
    warrantyUntil: row.warrantyUntil,
  };
}

/** Detalle del dueño: agrega la descripción, el pago y el nombre de cada autor (HU-63). */
export function toDetail(loaded: LoadedRepair): RepairDetail {
  const { row, events } = loaded;
  const base = toPublic(loaded);
  return {
    ...base,
    timeline: base.timeline.map((t, i) => ({ ...t, author: events[i]!.author })),
    issue: row.issue,
    accessories: row.accessories,
    payment: row.paidAt ? { method: row.payMethod!, amountCents: row.paidCents, cardLast4: row.cardLast4, paidAt: row.paidAt.toISOString(), cardBrand: row.cardBrand, installments: row.installments, operationNumber: row.operationNumber } : null,
    deliveredAt: row.deliveredAt?.toISOString() ?? null,
  };
}

/** Detalle del taller: agrega con quién comunicarse y el técnico asignado (HU-66). */
export function toWorkshop(loaded: LoadedRepair): WorkshopRepair {
  const { row, owner, technician } = loaded;
  return {
    ...toDetail(loaded),
    customer: { name: owner.name, email: owner.email, phone: owner.phone ?? "", dni: row.ownerDni },
    technician,
  };
}

export type StaffActor = { type: "tecnico" | "administrador"; userId: string };
export type RepairActorDb = StaffActor | { type: "cliente"; userId: string };

const stale = (status: RepairStatus) =>
  new AppError(409, "STALE_STATUS", "La reparación cambió mientras la mirabas. Revisa su estado actual.", undefined, { status });
const invalid = () => new AppError(409, "INVALID_TRANSITION", "Ese cambio de estado no está permitido.");

/**
 * Cambia el estado con un UPDATE condicional (FR-009) y registra el evento en la misma transacción (FR-008).
 * `set` agrega las columnas que acompañan al cambio.
 */
async function transition(
  tx: Tx,
  row: RepairRow,
  to: RepairStatus,
  actor: RepairActorDb,
  opts: { note?: string | null; set?: Partial<typeof repair.$inferInsert> } = {},
) {
  const [updated] = await tx
    .update(repair)
    .set({ ...opts.set, status: to })
    .where(and(eq(repair.id, row.id), eq(repair.status, row.status)))
    .returning({ id: repair.id });
  if (!updated) throw stale(row.status);
  await tx.insert(repairEvent).values({
    id: crypto.randomUUID(),
    repairId: row.id,
    fromStatus: row.status,
    toStatus: to,
    actorType: actor.type,
    actorUserId: actor.userId,
    note: opts.note || null,
    createdAt: new Date(),
  });
}

/** La reparación por su código, o 404. */
export async function repairByCode(db: Tx, code: string): Promise<RepairRow> {
  const [row] = await db.select().from(repair).where(eq(repair.code, code));
  if (!row) throw new AppError(404, "NOT_FOUND", "No encontramos esa reparación.");
  return row;
}

/** Cambio de estado hecho por el taller (HU-63, RN-15). La cotización y la decisión tienen su propia vía. */
export async function moveRepair(
  db: Db,
  code: string,
  input: { to: RepairStatus; expectedStatus: RepairStatus; note?: string },
  actor: StaffActor,
): Promise<void> {
  await db.transaction(async (tx) => {
    const row = await repairByCode(tx, code);
    if (row.status !== input.expectedStatus) throw stale(row.status);
    if (input.to === "quoted" || !canMove(row.status, input.to, "taller", row.quotedAt !== null)) throw invalid();
    let set: Partial<typeof repair.$inferInsert> | undefined;
    if (input.to === "delivered") {
      if (row.paidAt === null && pendingCents(row) > 0)
        throw new AppError(409, "PAYMENT_PENDING", "Registra el cobro antes de entregar el equipo.");
      const deliveredAt = new Date();
      // La garantía es solo para lo que se reparó (HU-68, FR-017).
      set = { deliveredAt, warrantyUntil: row.approved ? warrantyUntil(deliveredAt) : null };
    }
    await transition(tx, row, input.to, actor, { note: input.note, set });
    if (input.to === "repairing") await consumeParts(tx, row.id, actor, row.storeId);
    await notifyRepairStatus(tx, row, input.to);
  });
}

/** Descuenta los repuestos al empezar la reparación; si falta alguno, no cambia nada (HU-64, FR-012). */
async function consumeParts(tx: Tx, repairId: string, actor: StaffActor, preferStoreId: string) {
  const parts = await tx.select().from(repairPart).where(eq(repairPart.repairId, repairId));
  for (const part of parts) {
    try {
      await applyStockChange(tx, { productId: part.productId, delta: -part.quantity, source: "reparacion", repairId, actor, preferStoreId });
    } catch (e) {
      if (e instanceof AppError && e.code === "NEGATIVE_STOCK")
        throw new AppError(409, "NEGATIVE_STOCK", `No hay stock suficiente de ${part.productName} para empezar la reparación.`);
      throw e;
    }
  }
}

/**
 * Guarda diagnóstico, repuestos y mano de obra y pasa a «Cotizada» (HU-64, FR-010, FR-011). El servidor calcula
 * los montos y congela el precio de cada repuesto y el costo del diagnóstico; una cotización enviada no se edita.
 */
export async function quoteRepair(db: Db, code: string, input: RepairQuoteInput, actor: StaffActor): Promise<void> {
  const quantities = new Map<string, number>();
  for (const p of input.parts) quantities.set(p.productId, (quantities.get(p.productId) ?? 0) + p.quantity);

  await db.transaction(async (tx) => {
    const row = await repairByCode(tx, code);
    if (!canMove(row.status, "quoted", "taller", false)) throw invalid();
    const found = quantities.size
      ? await tx
          .select({ id: product.id, name: product.name, priceCents: product.priceCents, stock: product.stock })
          .from(product)
          .where(and(inArray(product.id, [...quantities.keys()]), eq(product.active, true), eq(product.hasVariants, false)))
      : [];
    if (found.length !== quantities.size) {
      const message = "Uno de los repuestos ya no está disponible; quítalo y elige otro.";
      throw new AppError(400, "VALIDATION", message, { parts: message });
    }
    const lines = found.map((p) => {
      const quantity = quantities.get(p.id)!;
      if (quantity > p.stock) throw new AppError(409, "NOT_ENOUGH_STOCK", `Quedan ${p.stock} de ${p.name}.`);
      return { id: crypto.randomUUID(), repairId: row.id, productId: p.id, productName: p.name, unitPriceCents: p.priceCents, quantity };
    });
    const partsCents = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
    const [settings] = await tx.select({ fee: storeSettings.diagnosisFeeCents }).from(storeSettings).where(eq(storeSettings.id, 1));
    if (lines.length) await tx.insert(repairPart).values(lines);
    await transition(tx, row, "quoted", actor, {
      set: {
        diagnosis: input.diagnosis,
        estimatedDays: input.estimatedDays,
        laborCents: input.laborCents,
        partsCents,
        totalCents: partsCents + input.laborCents,
        diagnosisFeeCents: settings?.fee ?? 0,
        quotedAt: new Date(),
      },
    });
    await notifyRepairStatus(tx, row, "quoted");
  });
}

/** El cliente dueño aprueba o rechaza la cotización (HU-65). Es su propia acción: no genera aviso. */
export async function decideRepair(db: Db, row: RepairRow, approve: boolean, userId: string): Promise<void> {
  const to = approve ? "approved" : "rejected";
  if (!canMove(row.status, to, "cliente", true)) throw stale(row.status);
  await db.transaction(async (tx) => {
    await transition(tx, row, to, { type: "cliente", userId }, { set: { approved: approve } });
  });
}

/** Lo que corresponde cobrar según la decisión del cliente (FR-014). */
export const pendingCents = (r: RepairRow) =>
  amountDue({ totalCents: r.totalCents, diagnosisFeeCents: r.diagnosisFeeCents, quoted: r.quotedAt !== null, approved: r.approved });

const nothingToPay = () => new AppError(409, "NOTHING_TO_PAY", "Esta reparación no tiene un pago pendiente.");

/**
 * Registra el pago de una reparación lista (HU-67). El UPDATE condicional deja un solo pago aunque el cliente
 * pague en línea mientras el personal cobra en el local.
 */
export async function payRepair(db: Db, row: RepairRow, method: "card" | "local", card?: PaymentIntent): Promise<void> {
  const cents = pendingCents(row);
  if (row.status !== "ready" || row.paidAt !== null || cents <= 0) throw nothingToPay();
  await db.transaction(async (tx) => {
    // Verificación, número de operación y cobro juntos: si algo falla no queda nada (principio VII).
    if (card) await consumeIntent(tx, card.id);
    const [updated] = await tx
      .update(repair)
      .set({
        paidAt: new Date(), paidCents: cents, payMethod: method, cardLast4: card?.last4 ?? null,
        cardBrand: card?.brand ?? null, installments: card?.installments ?? null,
        operationNumber: card ? await operationNumber(tx) : null,
      })
      .where(and(eq(repair.id, row.id), eq(repair.status, "ready"), isNull(repair.paidAt)))
      .returning({ id: repair.id });
    if (!updated) throw nothingToPay();
  });
}
