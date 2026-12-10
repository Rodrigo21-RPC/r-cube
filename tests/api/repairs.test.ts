import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { api, ids, resetDb, rowsOf, signInAdmin, signInTechnician, signUp } from "./helpers";
import { request } from "./repair-request";

const create = (cookie: string | undefined, over: Partial<typeof request> = {}) =>
  api("/repairs", { method: "POST", cookie, json: { ...request, ...over } });
const codeOf = async (res: Response) => ((await res.json()) as { code: string }).code;

describe("HU-61: solicitar una reparación", () => {
  beforeEach(resetDb);

  it("HU-61: las opciones públicas traen los locales activos y el costo del diagnóstico", async () => {
    const res = await api("/repairs/options");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      diagnosisFeeCents: 3000,
      stores: [expect.objectContaining({ id: ids.store, name: "R Cube Miraflores", district: "Miraflores" })],
    });
  });

  it("HU-61: sin sesión responde 401 y al personal 403", async () => {
    expect((await create(undefined)).status).toBe(401);
    expect((await create((await signInTechnician()).cookie)).status).toBe(403);
    expect((await create((await signInAdmin()).cookie)).status).toBe(403);
  });

  it("HU-61: muestra un error por cada campo y no crea nada", async () => {
    const { cookie } = await signUp();
    const res = await api("/repairs", { method: "POST", cookie, json: { deviceType: "nevera", brand: "", model: "x", issue: "corta", dni: "1234567", storeId: "" } });
    expect(res.status).toBe(400);
    const { error } = (await res.json()) as { error: { code: string; fields: Record<string, string> } };
    expect(error.code).toBe("VALIDATION");
    expect(Object.keys(error.fields).sort()).toEqual(["brand", "deviceType", "dni", "issue", "model", "storeId"]);
    expect(error.fields.dni).toBe("El DNI tiene 8 dígitos.");
    expect(await rowsOf(sql`select 1 from repair`)).toHaveLength(0);
  });

  it("HU-61: un local que no existe se rechaza y no consume un número", async () => {
    const { cookie } = await signUp();
    expect((await create(cookie, { storeId: "otro" })).status).toBe(400);
    expect(await codeOf(await create(cookie))).toBe("RS-000001");
  });

  it("HU-61: entrega el código, el estado «Solicitada» y el primer evento", async () => {
    const { cookie } = await signUp();
    const res = await create(cookie);
    expect(res.status).toBe(201);
    expect(await codeOf(res)).toBe("RS-000001");
    const [row] = await rowsOf(sql`select r.status, r.owner_dni, e.to_status, e.from_status, e.actor_type
      from repair r join repair_event e on e.repair_id = r.id`);
    expect(row).toEqual({ status: "requested", owner_dni: "45879632", to_status: "requested", from_status: null, actor_type: "cliente" });
  });

  it("HU-61: dos solicitudes a la vez reciben códigos correlativos distintos", async () => {
    const [a, b] = await Promise.all([signUp(), signUp()]);
    const codes = await Promise.all([create(a.cookie).then(codeOf), create(b.cookie).then(codeOf)]);
    expect(codes.sort()).toEqual(["RS-000001", "RS-000002"]);
  });
});

describe("HU-62: mis reparaciones", () => {
  beforeEach(resetDb);

  it("HU-62: lista las propias de la más nueva a la más antigua", async () => {
    const { cookie } = await signUp();
    await create(cookie);
    await create(cookie, { brand: "Apple", model: "iPhone 13" });
    await create((await signUp()).cookie);
    const res = await api("/repairs", { cookie });
    expect(res.status).toBe(200);
    const items = (await res.json()) as { code: string; device: string; status: string }[];
    expect(items.map((r) => [r.code, r.device, r.status])).toEqual([
      ["RS-000002", "Apple iPhone 13", "requested"],
      ["RS-000001", "Samsung Galaxy S23", "requested"],
    ]);
  });

  it("HU-62: el dueño ve el detalle y otro cliente recibe 404", async () => {
    const owner = await signUp({ name: "Rosa Quispe" });
    await create(owner.cookie);
    const mine = await api("/repairs/RS-000001", { cookie: owner.cookie });
    expect(mine.status).toBe(200);
    expect(await mine.json()).toMatchObject({
      code: "RS-000001",
      status: "requested",
      issue: request.issue,
      accessories: "Cargador",
      quote: null,
      approved: null,
      amountDueCents: 0,
      paid: false,
      payment: null,
      warrantyUntil: null,
      timeline: [{ status: "requested", author: "Rosa Quispe", note: null }],
    });
    expect((await api("/repairs/RS-000001", { cookie: (await signUp()).cookie })).status).toBe(404);
    expect((await api("/repairs/RS-000001")).status).toBe(401);
  });
});
