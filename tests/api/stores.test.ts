import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import type { ProductStoreStock, StoreRow } from "@shared/pos";
import type { CheckoutOptions } from "@shared/types";
import { api, ids, resetDb, rowsOf, signIn, signInAdmin, signInTechnician, signUp } from "./helpers";
import { createStore, createStaff, errorCode, moveStock } from "./pos-flow";
import { decide, move, newRepair, quote, toDiagnosing } from "./repair-flow";

let admin: string;

beforeEach(async () => {
  await resetDb();
  admin = (await signInAdmin()).cookie;
});

const stockOf = async (productId: string) => Number((await rowsOf(sql`select stock from product where id = ${productId}`))[0]!.stock);
const byStore = async (productId: string) => {
  const res = await api(`/admin/products/${productId}/store-stock`, { cookie: admin });
  const body = (await res.json()) as ProductStoreStock;
  return Object.fromEntries(body.stores.map((s, i) => [s.id, body.rows[0]!.quantities[i]]));
};
const buy = async (productId: string, quantity: number, delivery: Record<string, unknown>) => {
  const customer = await signUp();
  await api(`/cart/items/${productId}`, { method: "PUT", cookie: customer.cookie, json: { quantity } });
  const options = (await (await api("/checkout/options", { cookie: customer.cookie })).json()) as CheckoutOptions;
  const shipping = delivery.method === "delivery" ? 1500 : 0;
  const quote = (await (await api("/cart", { cookie: customer.cookie })).json()) as { totals: { subtotalCents: number } };
  const res = await api("/checkout/orders", {
    method: "POST",
    cookie: customer.cookie,
    json: { delivery, payment: { method: "whatsapp" }, expectedTotalCents: quote.totals.subtotalCents + shipping },
  });
  return { res, customer, options };
};
const delivery = { method: "delivery", zoneId: ids.zone, name: "Ana Díaz", phone: "987654321", address: "Av. Uno 123", district: "Lince" };

describe("HU-77: locales", () => {
  it("HU-77: alta con errores por campo, serie correlativa y edición", async () => {
    const bad = await api("/admin/stores", { method: "POST", cookie: admin, json: { name: "", address: "", district: "", hours: "", phone: "1" } });
    expect(bad.status).toBe(400);
    expect(Object.keys(((await bad.json()) as { error: { fields: object } }).error.fields)).toEqual(["name", "address", "district", "hours", "phone"]);
    const second = await createStore(admin, "R Cube Lince");
    expect(second.seriesNumber).toBe(2);
    expect(second.isMain).toBe(false);
  });

  it("HU-77: el principal no se desactiva y un local con stock tampoco", async () => {
    const second = await createStore(admin, "R Cube Lince");
    const off = (s: StoreRow) =>
      api(`/admin/stores/${s.id}`, { method: "PATCH", cookie: admin, json: { name: s.name, address: s.address, district: s.district, hours: s.hours, phone: s.phone, active: false } });
    const main = ((await (await api("/admin/stores", { cookie: admin })).json()) as { items: StoreRow[] }).items[0]!;
    expect(await errorCode(await off(main))).toBe("MAIN_STORE");
    await moveStock(admin, ids.p10, second.id, 2);
    expect(await errorCode(await off(second))).toBe("STORE_IN_USE");
    await moveStock(admin, ids.p10, second.id, -2);
    expect((await off(second)).status).toBe(200);
  });

  it("HU-77: un cliente no administra locales", async () => {
    const customer = await signUp();
    expect((await api("/admin/stores", { cookie: customer.cookie })).status).toBe(403);
  });
});

describe("HU-78: stock por local", () => {
  it("HU-78, RN-17: el total es la suma y ningún local queda en negativo", async () => {
    const second = await createStore(admin, "R Cube Lince");
    expect(await byStore(ids.p10)).toEqual({ [ids.store]: 10, [second.id]: 0 });
    await moveStock(admin, ids.p10, second.id, 5);
    expect(await stockOf(ids.p10)).toBe(15);
    expect(await byStore(ids.p10)).toEqual({ [ids.store]: 10, [second.id]: 5 });
    expect((await moveStock(admin, ids.p10, second.id, -6)).status).toBe(409);
    expect((await moveStock(admin, ids.p10, ids.store, -11)).status).toBe(409);
    expect(await stockOf(ids.p10)).toBe(15);
  });

  it("HU-78: un envío que supera al principal toma de otro local y la cancelación lo devuelve", async () => {
    const second = await createStore(admin, "R Cube Lince");
    await moveStock(admin, ids.p3, second.id, 4);
    const { res, customer } = await buy(ids.p3, 5, delivery);
    expect(res.status).toBe(201);
    expect(await stockOf(ids.p3)).toBe(2);
    expect(await byStore(ids.p3)).toEqual({ [ids.store]: 0, [second.id]: 2 });
    const { order } = (await res.json()) as { order: { number: string } };
    expect((await api(`/orders/${order.number}/cancel`, { method: "POST", cookie: customer.cookie, json: { reason: "no_lo_necesito" } })).status).toBe(200);
    expect(await byStore(ids.p3)).toEqual({ [ids.store]: 3, [second.id]: 4 });
  });

  it("HU-78: la devolución a un local desactivado vuelve al principal", async () => {
    const second = await createStore(admin, "R Cube Lince");
    await moveStock(admin, ids.p3, second.id, 2);
    const { res, customer } = await buy(ids.p3, 5, delivery);
    const { order } = (await res.json()) as { order: { number: string } };
    const off = await api(`/admin/stores/${second.id}`, {
      method: "PATCH",
      cookie: admin,
      json: { name: second.name, address: second.address, district: second.district, hours: second.hours, phone: second.phone, active: false },
    });
    expect(off.status).toBe(200);
    await api(`/orders/${order.number}/cancel`, { method: "POST", cookie: customer.cookie, json: { reason: "no_lo_necesito" } });
    expect(await stockOf(ids.p3)).toBe(5);
    expect(await byStore(ids.p3)).toEqual({ [ids.store]: 5, [second.id]: 0 });
    expect((await moveStock(admin, ids.p3, second.id, 1)).status).toBe(404);
  });

  it("HU-78: el repuesto de una reparación sale primero de su local", async () => {
    const second = await createStore(admin, "R Cube Lince");
    await moveStock(admin, ids.p10, second.id, 2);
    const technician = (await signInTechnician()).cookie;
    const { code, customer } = await newRepair({ storeId: second.id });
    await toDiagnosing(technician, code);
    expect((await quote(technician, code, { parts: [{ productId: ids.p10, quantity: 3 }] })).status).toBe(200);
    expect((await decide(customer.cookie, code, true)).status).toBe(200);
    expect((await move(technician, code, "approved", "repairing")).status).toBe(200);
    expect(await byStore(ids.p10)).toEqual({ [ids.store]: 9, [second.id]: 0 });
  });
});

describe("HU-88: recojo en el local elegido", () => {
  it("HU-88: ofrece solo los locales con todo el carrito y descuenta el elegido", async () => {
    const second = await createStore(admin, "R Cube Lince");
    await moveStock(admin, ids.p10, second.id, 2);
    const { res, options } = await buy(ids.p10, 2, { method: "pickup", storeId: second.id });
    expect(options.pickupStores.map((s) => s.id)).toEqual([ids.store, second.id]);
    expect(res.status).toBe(201);
    const { order } = (await res.json()) as { order: { pickupAddress: string } };
    expect(order.pickupAddress).toContain("R Cube Lince");
    expect(await byStore(ids.p10)).toEqual({ [ids.store]: 10, [second.id]: 0 });
  });

  it("HU-88: un local que no alcanza se rechaza sin vender y sin local se usa el principal", async () => {
    const second = await createStore(admin, "R Cube Lince");
    await moveStock(admin, ids.p10, second.id, 1);
    const short = await buy(ids.p10, 2, { method: "pickup", storeId: second.id });
    expect(short.options.pickupStores.map((s) => s.id)).toEqual([ids.store]);
    expect(await errorCode(short.res)).toBe("STOCK");
    expect(await stockOf(ids.p10)).toBe(11);
    const main = await buy(ids.p10, 2, { method: "pickup" });
    expect(main.res.status).toBe(201);
    expect(await byStore(ids.p10)).toEqual({ [ids.store]: 8, [second.id]: 1 });
  });

  it("HU-88: el detalle del producto cuenta los locales con unidades", async () => {
    const second = await createStore(admin, "R Cube Lince");
    const detail = async () => {
      const [{ slug } = { slug: "" }] = await rowsOf(sql`select slug from product where id = ${ids.p10}`);
      return ((await (await api(`/catalog/products/${slug as string}`)).json()) as { storesAvailable: number }).storesAvailable;
    };
    expect(await detail()).toBe(1);
    await moveStock(admin, ids.p10, second.id, 1);
    expect(await detail()).toBe(2);
  });
});

describe("HU-80: cuentas del personal", () => {
  it("HU-80: crea un cajero que ingresa, no ve el panel ni el taller, y se puede bloquear", async () => {
    const cashier = await createStaff(admin, { role: "cajero", storeId: ids.store });
    expect((await api("/admin/stores", { cookie: cashier.cookie })).status).toBe(403);
    expect((await api("/workshop/repairs", { cookie: cashier.cookie })).status).toBe(403);
    expect((await api("/pos/session", { cookie: cashier.cookie })).status).toBe(200);
    const blocked = await api(`/admin/staff/${cashier.id}`, { method: "PATCH", cookie: admin, json: { role: "cajero", storeId: ids.store, blocked: true } });
    expect(blocked.status).toBe(200);
    expect((await api("/pos/session", { cookie: cashier.cookie })).status).toBe(401);
    expect((await signIn(cashier.email, cashier.password)).status).not.toBe(200);
  });

  it("HU-80: correo repetido en su campo; un técnico o un cliente no entran a la caja", async () => {
    await createStaff(admin, { role: "cajero", storeId: ids.store, email: "caja@rcube.pe" });
    const again = await api("/admin/staff", {
      method: "POST",
      cookie: admin,
      json: { name: "Otra", email: "caja@rcube.pe", password: "clave-segura-1", role: "cajero", storeId: ids.store },
    });
    expect(again.status).toBe(409);
    expect(((await again.json()) as { error: { fields: { email: string } } }).error.fields.email).toBeDefined();
    const technician = await signInTechnician();
    expect((await api("/pos/session", { cookie: technician.cookie })).status).toBe(403);
    const customer = await signUp();
    expect((await api("/pos/session", { cookie: customer.cookie })).status).toBe(403);
    expect((await api("/pos/session")).status).toBe(401);
  });
});
