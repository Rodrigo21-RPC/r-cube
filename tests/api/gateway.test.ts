import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import type { OrderDetail } from "@shared/types";
import { api, cardPayment, ids, resetDb, rowsOf, signInAdmin, signUp, withDb } from "./helpers";

let u: Awaited<ReturnType<typeof signUp>>;

beforeEach(async () => {
  await resetDb();
  u = await signUp();
  await addToCart();
});

const addToCart = () => api(`/cart/items/${ids.p10}`, { method: "PUT", cookie: u.cookie, json: { quantity: 1 } });
const confirm = (payment: Record<string, unknown>, cookie = u.cookie) =>
  api("/checkout/orders", { method: "POST", cookie, json: { delivery: { method: "pickup" }, payment, expectedTotalCents: 499900 } });
const card = (over: Record<string, unknown> = {}) =>
  api("/payments/card", {
    method: "POST",
    cookie: u.cookie,
    json: { number: "4009175332806176", holder: "APRO", expMonth: 11, expYear: 2030, cvv: "123", documentType: "DNI", document: "70112233", installments: 1, ...over },
  });
const errorOf = async (res: Response) => ((await res.json()) as { error: { code: string; message: string; fields?: Record<string, string> } }).error;
const count = async (table: "orders" | "payment" | "payment_intent") => (await rowsOf(sql.raw(`select id from ${table}`))).length;
const operationCounter = async () => Number((await rowsOf(sql`select last_value from correlative where name = 'operation'`))[0]!.last_value);
const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

describe("HU-70: datos de la tarjeta", () => {
  it("HU-70: sin sesión responde 401 y los datos mal escritos, 400 por campo", async () => {
    expect((await api("/payments/card", { method: "POST", json: {} })).status).toBe(401);
    const res = await card({ number: "4009175332806177", cvv: "1", document: "12", expYear: 2001 });
    expect(res.status).toBe(400);
    expect(Object.keys((await errorOf(res)).fields!).sort()).toEqual(["cvv", "document", "expMonth", "number"]);
  });

  it("HU-70: devuelve la marca, los 4 dígitos y el código de la pantalla de prueba", async () => {
    const res = await card();
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ brand: "visa", last4: "6176", testCode: expect.stringMatching(/^\d{6}$/) });
  });
});

describe("HU-73, RN-16: solo tarjetas de prueba y nada sensible guardado", () => {
  it("HU-73: un número válido que no está publicado se rechaza sin guardar nada", async () => {
    const res = await card({ number: "4111111111111111" });
    expect(res.status).toBe(400);
    expect((await errorOf(res)).fields!.number).toMatch(/usa una tarjeta de prueba/);
    expect(await count("payment_intent")).toBe(0);
  });

  it("HU-73: ni el número completo, ni el CVV, ni el documento quedan en la base", async () => {
    expect((await confirm(await cardPayment(u.cookie, { cvv: "987", document: "70998877" }))).status).toBe(201);
    const dump = JSON.stringify([
      await rowsOf(sql`select brand, last4, installments, holder, status from payment_intent`),
      await rowsOf(sql`select method, status, card_brand, card_last4, installments, operation_number, operation_code from payment`),
    ]);
    for (const secret of ["4009175332806176", "987", "70998877"]) expect(dump).not.toContain(secret);
  });
});

describe("HU-72, HU-76: resultado y comprobante", () => {
  it("HU-72, HU-76: APRO deja el pedido Pagado con número de operación, medio, cuotas, monto y fecha", async () => {
    const res = await confirm(await cardPayment(u.cookie, { installments: 3 }));
    expect(res.status).toBe(201);
    const { order } = (await res.json()) as { order: OrderDetail };
    expect(order.status).toBe("paid");
    expect(order.payment).toMatchObject({ method: "card", status: "approved", cardBrand: "visa", cardLast4: "6176", installments: 3, operationNumber: "OP-000001" });
    expect(order.payment.paidAt).toBeTruthy();
  });

  it("HU-72: CONT deja el pedido Pendiente de pago y aparece en «Pagos por confirmar»", async () => {
    const res = await confirm(await cardPayment(u.cookie, { holder: "CONT" }));
    expect(res.status).toBe(201);
    const { order } = (await res.json()) as { order: OrderDetail };
    expect(order.status).toBe("pending_payment");
    const admin = await signInAdmin();
    const pending = (await (await api("/admin/payments/pending", { cookie: admin.cookie })).json()) as { number: string }[];
    expect(pending.map((p) => p.number)).toContain(order.number);
  });

  it.each([
    ["OTHE", /rechazado/], ["FUND", /fondos/], ["SECU", /seguridad/], ["EXPI", /vencida/], ["CALL", /autorices/], ["Juan Pérez", /APRO/],
  ])("HU-72: titular %s se rechaza con su motivo, sin pedido y con el carrito intacto", async (holder, message) => {
    const res = await confirm(await cardPayment(u.cookie, { holder }));
    expect(res.status).toBe(402);
    expect((await errorOf(res)).message).toMatch(message);
    expect(await count("orders")).toBe(0);
    expect((await rowsOf(sql`select id from cart_item`)).length).toBe(1);
  });
});

describe("HU-74: verificación de seguridad", () => {
  it("HU-74: tres intentos; al tercero se cancela y el código correcto ya no sirve", async () => {
    const pay = await cardPayment(u.cookie);
    for (const text of [/2 intentos/, /1 intento/]) {
      const res = await confirm({ ...pay, code: wrong(pay.code) });
      expect(res.status).toBe(400);
      expect((await errorOf(res)).fields!["payment.code"]).toMatch(text);
    }
    expect((await confirm({ ...pay, code: wrong(pay.code) })).status).toBe(409);
    const late = await confirm(pay);
    expect(late.status).toBe(409);
    expect((await errorOf(late)).code).toBe("VERIFICATION_FAILED");
    expect(await count("orders")).toBe(0);
  });

  it("HU-74: vencida o de otro cliente no sirve", async () => {
    const pay = await cardPayment(u.cookie);
    const other = await signUp();
    await api(`/cart/items/${ids.p10}`, { method: "PUT", cookie: other.cookie, json: { quantity: 1 } });
    expect((await confirm(pay, other.cookie)).status).toBe(409);
    await withDb((db) => db.execute(sql`update payment_intent set expires_at = now() - interval '1 second'`));
    expect((await confirm(pay)).status).toBe(409);
  });

  it("HU-74: un código ya usado no cobra otra vez y un doble envío crea un solo pedido", async () => {
    const pay = await cardPayment(u.cookie);
    const both = await Promise.all([confirm(pay), confirm(pay)]);
    expect(both.filter((r) => r.status === 201)).toHaveLength(1);
    expect(await count("orders")).toBe(1);
    await addToCart();
    expect((await confirm(pay)).status).toBe(409);
  });

  it("HU-74, HU-76: si el pedido falla, no se gasta la verificación ni el número de operación", async () => {
    const pay = await cardPayment(u.cookie);
    await withDb(async (db) => {
      await db.execute(sql`create or replace function fail_payment() returns trigger language plpgsql as $$ begin raise exception 'fallo de prueba'; end $$`);
      await db.execute(sql`create trigger fail_payment before insert on payment for each row execute function fail_payment()`);
    });
    try {
      expect((await confirm(pay)).status).toBe(500);
    } finally {
      await withDb((db) => db.execute(sql`drop function fail_payment() cascade`));
    }
    expect(await operationCounter()).toBe(0);
    expect((await confirm(pay)).status).toBe(201);
    expect(await operationCounter()).toBe(1);
  });
});

describe("HU-71: cuotas", () => {
  it("HU-71: American Express y débito solo admiten 1 cuota; crédito admite 12", async () => {
    for (const over of [{ number: "371180303257522", cvv: "1234", installments: 3 }, { number: "4002768694395619", installments: 6 }, { installments: 2 }]) {
      const res = await card(over);
      expect(res.status).toBe(400);
      expect((await errorOf(res)).fields!.installments).toBeDefined();
    }
    expect((await card({ number: "5031755734530604", installments: 12 })).status).toBe(201);
  });
});

describe("HU-75: Yape dentro de la pasarela", () => {
  it("HU-75: celular de 9 dígitos y código de 6 dejan el pedido Pendiente de pago, sin guardar el celular", async () => {
    expect((await confirm({ method: "yape_plin", phone: "123", operationCode: "123456" })).status).toBe(400);
    expect((await confirm({ method: "yape_plin", phone: "912345678", operationCode: "12345678" })).status).toBe(400);
    const res = await confirm({ method: "yape_plin", phone: "912345678", operationCode: "123456" });
    expect(res.status).toBe(201);
    const { order } = (await res.json()) as { order: OrderDetail };
    expect(order).toMatchObject({ status: "pending_payment", payment: { method: "yape_plin", operationCode: "123456", operationNumber: null } });
    expect(JSON.stringify(await rowsOf(sql`select * from payment`))).not.toContain("912345678");
  });
});
