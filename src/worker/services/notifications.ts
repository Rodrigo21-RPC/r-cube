import { schema } from "@db/client";
import { orderStatusMessage, type OrderStatus } from "@shared/order-status";
import { repairMessage, type RepairStatus } from "@shared/repair";
import type { Tx } from "./stock";

/**
 * Crea el aviso del cliente dentro de la transacción que cambia el estado del pedido: si el cambio se revierte,
 * el aviso también. Solo se llama cuando cambia el administrador o el sistema, nunca por una acción del propio
 * cliente (FR-029).
 */
export async function notifyOrderStatus(
  tx: Tx,
  order: { id: string; userId: string; number: string },
  to: OrderStatus,
  reason?: string | null,
): Promise<void> {
  await tx.insert(schema.notification).values({
    id: crypto.randomUUID(),
    userId: order.userId,
    orderId: order.id,
    orderNumber: order.number,
    message: orderStatusMessage(order.number, to, reason),
  });
}

/** Aviso de cada cambio que hace el personal en una reparación, en la misma transacción (HU-69, FR-018). */
export async function notifyRepairStatus(tx: Tx, repair: { id: string; userId: string; code: string }, to: RepairStatus): Promise<void> {
  await tx.insert(schema.notification).values({
    id: crypto.randomUUID(),
    userId: repair.userId,
    repairId: repair.id,
    repairCode: repair.code,
    message: repairMessage(repair.code, to),
  });
}
