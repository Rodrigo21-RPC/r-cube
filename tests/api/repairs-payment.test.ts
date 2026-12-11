import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { warrantyUntil } from "@shared/repair";
import { api, cardPayment, ids, resetDb, rowsOf, signInTechnician, signUp, withDb } from "./helpers";
import { decide, errorCode, move, newRepair, quote, repairRow, toDiagnosing } from "./repair-flow";
import { request } from "./repair-request";

const confirm = (cookie: string, code: string, body: { intentId: string; code: string }) =>
  api(`/repairs/${code}/pay`, { method: "POST", cookie, json: { intentId: body.intentId, code: body.code } });
/** Pasa la tarjeta por la pasarela para esa reparación y confirma el pago. */
const pay = async (cookie: string, code: string, over: Record<string, unknown> = {}) =>
  confirm(cookie, code, await cardPayment(cookie, { repairCode: code, ...over }));
/** Solo el primer paso, para los casos que la pasarela rechaza antes de la verificación. */
const gateway = (cookie: string, code: string, over: Record<string, unknown> = {}) =>
  api("/payments/card", {
    method: "POST",
    cookie,
    json: { repairCode: code, number: "4009175332806176", holder: "APRO", expMonth: 11, expYear: 2030, cvv: "123", documentType: "DNI", document: "70112233", installments: 1, ...over },
  });
const collect = (cookie: string, code: string) => api(`/workshop/repairs/${code}/collect`, { method: "POST", cookie, json: {} });

let technician: string;

/** Reparación cotizada (S/ 80.00 de mano de obra), decidida y lista para recoger. */
async function ready(approve = true) {
  const { code, customer } = await newRepair();
  await toDiagnosing(technician, code);
  await quote(technician, code);
  await decide(customer.cookie, code, approve);
  if (approve) {
    await move(technician, code, "approved", "repairing");
    await move(technician, code, "repairing", "ready");
  } else await move(technician, code, "rejected", "ready");
  return { code, owner: customer.cookie };
}

beforeEach(async () => {
  await resetDb();
  technician = (await signInTechnician()).cookie;
});

describe("HU-67: pagar la reparación", () => {
  it("HU-67, HU-76: paga en línea con la pasarela y guarda el comprobante con solo 4 dígitos", async () => {
    const { code, owner } = await ready();
    const res = await pay(owner, code, { installments: 6 });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      paid: true,
      payment: { method: "card", amountCents: 8000, cardBrand: "visa", cardLast4: "6176", installments: 6, operationNumber: "OP-000001" },
    });
    const text = JSON.stringify(await rowsOf(sql`select * from repair`));
    expect(text).not.toContain("4009175332806176");
    expect(text).not.toContain('"123"');
  });

  it("HU-67, HU-72: rechazada, pendiente o mal escrita no registra el pago", async () => {
    const { code, owner } = await ready();
    const rejected = await pay(owner, code, { holder: "FUND" });
    expect(rejected.status).toBe(402);
    expect(await errorCode(rejected)).toBe("CARD_REJECTED");
    expect(await errorCode(await pay(owner, code, { holder: "CONT" }))).toBe("CARD_PENDING");
    for (const [over, field] of [[{ number: "1234" }, "number"], [{ expYear: 2001 }, "expMonth"], [{ cvv: "1" }, "cvv"]] as const) {
      const res = await gateway(owner, code, over);
      expect(res.status, field).toBe(400);
      expect(((await res.json()) as { error: { fields: Record<string, string> } }).error.fields[field]).toBeDefined();
    }
    expect((await repairRow(code)).paid_at).toBeNull();
  });

  it("HU-74: la verificación de un pedido o de otra reparación no sirve para pagar esta, ni al revés", async () => {
    const { code, owner } = await ready();
    const other = (await (await api("/repairs", { method: "POST", cookie: owner, json: request })).json()) as { code: string };
    await toDiagnosing(technician, other.code);
    await quote(technician, other.code);
    await decide(owner, other.code, true);
    await move(technician, other.code, "approved", "repairing");
    await move(technician, other.code, "repairing", "ready");

    for (const target of [{}, { repairCode: other.code }])
      expect(await errorCode(await confirm(owner, code, await cardPayment(owner, target)))).toBe("VERIFICATION_FAILED");

    await api(`/cart/items/${ids.p10}`, { method: "PUT", cookie: owner, json: { quantity: 1 } });
    const forRepair = await cardPayment(owner, { repairCode: code });
    const order = await api("/checkout/orders", {
      method: "POST",
      cookie: owner,
      json: { delivery: { method: "pickup" }, payment: forRepair, expectedTotalCents: 499900 },
    });
    expect(await errorCode(order)).toBe("VERIFICATION_FAILED");
    expect((await repairRow(code)).paid_at).toBeNull();
    expect((await confirm(owner, code, forRepair)).status).toBe(200);
  });

  it("HU-67: solo se paga cuando está lista, una vez, y solo el dueño", async () => {
    const { code, customer } = await newRepair();
    expect(await errorCode(await gateway(customer.cookie, code))).toBe("NOTHING_TO_PAY");
    const other = await ready();
    expect((await gateway((await signUp()).cookie, other.code)).status).toBe(404);
    await pay(other.owner, other.code);
    const again = await gateway(other.owner, other.code);
    expect(again.status).toBe(409);
    expect(await errorCode(again)).toBe("NOTHING_TO_PAY");
  });

  it("HU-67: sin pago no se puede entregar; el personal registra el cobro en el local", async () => {
    const { code } = await ready();
    expect(await errorCode(await move(technician, code, "ready", "delivered"))).toBe("PAYMENT_PENDING");
    const res = await collect(technician, code);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ paid: true, payment: { method: "local", amountCents: 8000, cardLast4: null } });
    expect(await errorCode(await collect(technician, code))).toBe("NOTHING_TO_PAY");
    expect((await move(technician, code, "ready", "delivered")).status).toBe(200);
  });

  it("HU-67: dos cobros a la vez dejan un solo pago", async () => {
    const { code, owner } = await ready();
    const intent = await cardPayment(owner, { repairCode: code });
    const results = await Promise.all([confirm(owner, code, intent), collect(technician, code)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it("HU-67: si rechazó y el diagnóstico es S/ 0.00 no hay nada que pagar", async () => {
    await withDb((db) => db.execute(sql`update store_settings set diagnosis_fee_cents = 0`));
    const { code, owner } = await ready(false);
    expect(await errorCode(await gateway(owner, code))).toBe("NOTHING_TO_PAY");
    expect((await move(technician, code, "ready", "delivered")).status).toBe(200);
  });
});

describe("HU-68: garantía", () => {
  it("HU-68: al entregar un equipo reparado fija 90 días desde la fecha de Lima", async () => {
    const { code, owner } = await ready();
    await pay(owner, code);
    const before = warrantyUntil(new Date());
    const res = await move(technician, code, "ready", "delivered");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { warrantyUntil: string; deliveredAt: string; status: string };
    expect(body.status).toBe("delivered");
    expect(body.deliveredAt).toBeTruthy();
    expect([before, warrantyUntil(new Date())]).toContain(body.warrantyUntil);
  });

  it("HU-68: un equipo devuelto sin reparar no tiene garantía", async () => {
    const { code, owner } = await ready(false);
    expect(await (await pay(owner, code)).json()).toMatchObject({ payment: { amountCents: 3000 } });
    const body = (await (await move(technician, code, "ready", "delivered")).json()) as { warrantyUntil: string | null; status: string };
    expect(body).toMatchObject({ status: "delivered", warrantyUntil: null });
  });
});
