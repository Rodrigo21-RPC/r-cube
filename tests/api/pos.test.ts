import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import type { CashCloseDto, CashSessionDto, PosProduct, SaleDto, SalesReport } from "@shared/pos";
import { api, ids, iphoneVariants, placeOrder, resetDb, rowsOf, signInAdmin, signUp } from "./helpers";
import { createStaff, createStore, errorCode, moveStock } from "./pos-flow";

let admin: string;
let cashier: string;

beforeEach(async () => {
  await resetDb();
  admin = (await signInAdmin()).cookie;
  cashier = (await createStaff(admin, { role: "cajero", storeId: ids.store })).cookie;
});

const open = (cookie: string, json: Record<string, unknown> = { openingCents: 10_000 }) => api("/pos/session", { method: "POST", cookie, json });
const search = async (cookie: string, q: string) =>
  ((await (await api(`/pos/products?q=${encodeURIComponent(q)}`, { cookie })).json()) as { items: PosProduct[] }).items;
const priceOf = async (id: string) => Number((await rowsOf(sql`select price_cents from product where id = ${id}`))[0]!.price_cents);
const stockOf = async (id: string) => Number((await rowsOf(sql`select stock from product where id = ${id}`))[0]!.stock);

async function ticket(over: Record<string, unknown> = {}, productId = ids.p10, quantity = 1) {
  const total = (await priceOf(productId)) * quantity;
  return {
    requestId: crypto.randomUUID(),
    lines: [{ productId, quantity }],
    payment: { method: "cash", receivedCents: total + 10 },
    document: { type: "boleta", number: "70112233", name: "Ana Díaz" },
    expectedTotalCents: total,
    ...over,
  };
}
const sell = (cookie: string, json: unknown) => api("/pos/sales", { method: "POST", cookie, json });

describe("HU-81: apertura de caja", () => {
  it("HU-81, RN-19: sin caja no se vende y solo hay una abierta por persona", async () => {
    expect(await errorCode(await sell(cashier, await ticket()))).toBe("NO_SESSION");
    expect((await open(cashier)).status).toBe(201);
    expect(await errorCode(await open(cashier))).toBe("SESSION_OPEN");
  });

  it("HU-81: el administrador indica el local y el cajero usa el suyo", async () => {
    expect((await open(admin)).status).toBe(400);
    expect((await open(admin, { openingCents: 0, storeId: ids.store })).status).toBe(201);
    const second = await createStore(admin, "R Cube Lince");
    const res = await open(cashier, { openingCents: 0, storeId: second.id });
    expect(((await res.json()) as { session: CashSessionDto }).session.storeId).toBe(ids.store);
  });

  it("HU-81: la caja abierta no cambia de local si cambia el local del cajero", async () => {
    await open(cashier);
    const second = await createStore(admin, "R Cube Lince");
    await rowsOf(sql`update "user" set store_id = ${second.id} where role = 'cajero'`);
    const dto = (await (await sell(cashier, await ticket())).json()) as SaleDto;
    expect(dto.number).toBe("B001-00000001");
  });
});

describe("HU-82 a HU-84: venta presencial", () => {
  beforeEach(async () => {
    await open(cashier);
  });

  it("HU-82: busca por nombre con el stock del local de la caja", async () => {
    const second = await createStore(admin, "R Cube Lince");
    await moveStock(admin, ids.p10, second.id, 7);
    const [{ name } = { name: "" }] = await rowsOf(sql`select name from product where id = ${ids.p10}`);
    const found = (await search(cashier, name as string)).find((p) => p.productId === ids.p10)!;
    expect(found.stock).toBe(10);
  });

  it("HU-82: busca una variante por su SKU", async () => {
    await iphoneVariants();
    const found = await search(cashier, "IP15-256-AZ");
    expect(found.map((p) => [p.sku, p.stock, p.priceCents])).toEqual([["IP15-256-AZ", 1, 519900]]);
  });

  it("HU-83, HU-84: una venta sin stock no consume número y la caja no vende lo que ya salió en línea", async () => {
    const customer = await signUp();
    expect((await placeOrder(customer.cookie, [{ productId: ids.p3, quantity: 3 }])).res.status).toBe(201);
    expect(await errorCode(await sell(cashier, await ticket({}, ids.p3)))).toBe("STOCK");
    expect(((await (await sell(cashier, await ticket())).json()) as SaleDto).number).toBe("B001-00000001");
  });

  it("HU-82, HU-84: descuenta el local, calcula el vuelto y deja historial", async () => {
    const res = await sell(cashier, await ticket({}, ids.p10, 2));
    expect(res.status).toBe(201);
    const saleDto = (await res.json()) as SaleDto;
    expect(saleDto).toMatchObject({ number: "B001-00000001", changeCents: 10, paymentMethod: "cash" });
    expect(saleDto.taxableBaseCents + saleDto.igvCents).toBe(saleDto.totalCents);
    expect(await stockOf(ids.p10)).toBe(8);
    const [movement] = await rowsOf(sql`select * from stock_movement where product_id = ${ids.p10}`);
    expect(movement).toMatchObject({ delta: -2, source: "venta", actor_type: "cajero", reason: "Venta B001-00000001" });
  });

  it("HU-82: sin stock en el local, con precio cambiado o desactivado no vende", async () => {
    expect(await errorCode(await sell(cashier, await ticket({}, ids.p3, 4)))).toBe("STOCK");
    expect(await errorCode(await sell(cashier, await ticket({ expectedTotalCents: 1 })))).toBe("PRICE_CHANGED");
    expect(await errorCode(await sell(cashier, await ticket({}, ids.pOff)))).toBe("STOCK");
    expect(await stockOf(ids.p3)).toBe(3);
  });

  it("HU-83: valida factura y boleta, y los números no tienen huecos aunque una venta falle", async () => {
    const wrong = await sell(cashier, await ticket({ document: { type: "factura", number: "20600000014" } }));
    expect(wrong.status).toBe(400);
    expect(Object.keys(((await wrong.json()) as { error: { fields: object } }).error.fields)).toEqual(["document.number", "document.name", "document.address"]);
    expect(await stockOf(ids.p10)).toBe(10);
    const factura = { type: "factura", number: "20600000013", name: "Ejemplo SAC", address: "Av. Uno 1" };
    const first = (await (await sell(cashier, await ticket({ document: factura }))).json()) as SaleDto;
    const second = (await (await sell(cashier, await ticket({ document: factura }))).json()) as SaleDto;
    expect([first.number, second.number]).toEqual(["F001-00000001", "F001-00000002"]);
  });

  it("HU-83: otro local usa su propia serie", async () => {
    const place = await createStore(admin, "R Cube Lince");
    await moveStock(admin, ids.p10, place.id, 1);
    await open(admin, { openingCents: 0, storeId: place.id });
    const dto = (await (await sell(admin, await ticket())).json()) as SaleDto;
    expect(dto.number).toBe("B002-00000001");
  });

  it("HU-84: efectivo insuficiente se rechaza; tarjeta y Yape guardan su referencia", async () => {
    const short = await sell(cashier, await ticket({ payment: { method: "cash", receivedCents: 1 } }));
    expect(short.status).toBe(400);
    const card = (await (await sell(cashier, await ticket({ payment: { method: "card" } }))).json()) as SaleDto;
    expect(card.reference).toBe("OP-000001");
    const yape = (await (await sell(cashier, await ticket({ payment: { method: "yape", yapeCode: "123456" } }))).json()) as SaleDto;
    expect(yape.reference).toBe("123456");
  });

  it("HU-84: un envío repetido no vende dos veces y la última unidad se vende una sola vez", async () => {
    const body = await ticket();
    const [a, b] = await Promise.all([sell(cashier, body), sell(cashier, body)]);
    expect([a.status, b.status].sort()).toEqual([200, 201]);
    expect(await stockOf(ids.p10)).toBe(9);
    await open(admin, { openingCents: 0, storeId: ids.store });
    const last = await Promise.all([sell(cashier, await ticket({}, ids.p3, 3)), sell(admin, await ticket({}, ids.p3, 3))]);
    expect(last.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await stockOf(ids.p3)).toBe(0);
  });

  it("HU-85: el comprobante trae emisor, cliente y líneas, y un cajero no ve ventas ajenas", async () => {
    const dto = (await (await sell(cashier, await ticket())).json()) as SaleDto;
    expect(dto).toMatchObject({ store: { name: "R Cube Miraflores" }, customer: { document: "70112233", name: "Ana Díaz" } });
    expect(dto.items).toHaveLength(1);
    const other = (await createStaff(admin, { role: "cajero", storeId: ids.store })).cookie;
    expect((await api(`/pos/sales/${dto.id}`, { cookie: other })).status).toBe(404);
    expect((await api(`/pos/sales/${dto.id}`, { cookie: admin })).status).toBe(200);
  });
});

describe("HU-86: cierre de caja", () => {
  it("HU-86: espera la apertura más el efectivo, guarda la diferencia y no se repite", async () => {
    await open(cashier);
    const cash = (await (await sell(cashier, await ticket())).json()) as SaleDto;
    await sell(cashier, await ticket({ payment: { method: "card" } }));
    const res = await api("/pos/session/close", { method: "POST", cookie: cashier, json: { countedCents: 10_000 + cash.totalCents - 90 } });
    const closed = (await res.json()) as CashCloseDto;
    expect(closed.expectedCents).toBe(10_000 + cash.totalCents);
    expect(closed.differenceCents).toBe(-90);
    expect(closed.summary.map((s) => [s.method, s.count])).toEqual([["card", 1], ["cash", 1]]);
    expect(await errorCode(await api("/pos/session/close", { method: "POST", cookie: cashier, json: { countedCents: 0 } }))).toBe("NO_SESSION");
    expect(await errorCode(await sell(cashier, await ticket()))).toBe("NO_SESSION");
  });
});

describe("HU-87: reporte de ventas", () => {
  it("HU-87: junta locales y pedidos pagados, filtra y exporta", async () => {
    await open(cashier);
    await sell(cashier, await ticket());
    const report = async (query = "") => (await (await api(`/admin/sales${query}`, { cookie: admin })).json()) as SalesReport;
    const all = await report();
    expect(all.items.map((r) => r.channel)).toEqual(["store"]);
    expect(all.totalCents).toBe(await priceOf(ids.p10));
    expect((await report("?channel=online")).items).toEqual([]);
    expect((await report(`?storeId=${ids.store}&userId=${all.cashiers[0]!.id}`)).items).toHaveLength(1);
    expect((await report("?from=2000-01-01&to=2000-01-02")).items).toEqual([]);
    const csv = await (await api("/admin/sales.csv", { cookie: admin })).text();
    expect(csv).toContain("B001-00000001");
    expect((await api("/admin/sales", { cookie: cashier })).status).toBe(403);
  });

  it("HU-87: excluye pedidos pendientes y cancelados, filtra por la fecha de Lima y el CSV no lleva fórmulas", async () => {
    await open(cashier);
    await sell(cashier, await ticket());
    const customer = await signUp();
    const pending = await placeOrder(customer.cookie, [{ productId: ids.p3 }]);
    expect(pending.res.status).toBe(201);
    const report = async (query: string) => (await (await api(`/admin/sales${query}`, { cookie: admin })).json()) as SalesReport;
    expect((await report("?channel=online")).items).toEqual([]);
    await rowsOf(sql`update orders set status = 'cancelled'`);
    expect((await report("?channel=online")).items).toEqual([]);
    // Las 03:00 UTC del 2 de enero todavía son 1 de enero en Lima.
    await rowsOf(sql`update sale set created_at = '2026-01-02T03:00:00Z'`);
    expect((await report("?from=2026-01-01&to=2026-01-01")).items).toHaveLength(1);
    expect((await report("?from=2026-01-02&to=2026-01-02")).items).toEqual([]);
    await rowsOf(sql`update "user" set name = '=1+1' where role = 'cajero'`);
    expect(await (await api("/admin/sales.csv", { cookie: admin })).text()).toContain("'=1+1");
  });
});
