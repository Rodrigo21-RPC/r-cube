import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { api, ids, iphoneVariants, resetDb, rowsOf, signInAdmin, signInTechnician, signUp, withDb } from "./helpers";
import { decide, errorCode, move, newRepair, quote, repairRow, toDiagnosing } from "./repair-flow";

describe("HU-66: acceso al taller", () => {
  let customer: string;
  let technician: string;
  let admin: string;

  beforeAll(async () => {
    await resetDb();
    customer = (await signUp()).cookie;
    technician = (await signInTechnician()).cookie;
    admin = (await signInAdmin()).cookie;
  });

  it("HU-66: sin sesión responde 401 y a un cliente 403", async () => {
    expect((await api("/workshop/options")).status).toBe(401);
    expect((await api("/workshop/options", { cookie: customer })).status).toBe(403);
  });

  it("HU-66: el técnico y el administrador entran al taller", async () => {
    for (const cookie of [technician, admin]) {
      const res = await api("/workshop/options", { cookie });
      expect(res.status).toBe(200);
      const body = (await res.json()) as { diagnosisFeeCents: number; stores: { id: string }[] };
      expect(body.diagnosisFeeCents).toBe(3000);
      expect(body.stores.map((s) => s.id)).toEqual(["local-miraflores"]);
    }
  });

  it("HU-66: el técnico no entra al resto del panel ni puede comprar", async () => {
    for (const path of ["/admin/summary", "/admin/orders", "/admin/customers", "/admin/settings", "/checkout/options", "/favorites", "/notifications/summary"]) {
      expect((await api(path, { cookie: technician })).status, path).toBe(403);
    }
  });
});

describe("HU-63: estados desde el taller", () => {
  let technician: string;

  beforeEach(async () => {
    await resetDb();
    technician = (await signInTechnician("Ana Soto")).cookie;
  });

  it("HU-63: recibe y pasa a diagnóstico, con autor, rol y nota en la línea de tiempo", async () => {
    const { code } = await newRepair();
    const res = await move(technician, code, "requested", "received", "Llegó con cargador");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "received", timeline: [{ status: "requested" }, { status: "received", author: "Ana Soto", note: "Llegó con cargador" }] });
    expect((await move(technician, code, "received", "diagnosing")).status).toBe(200);
    const events = await rowsOf(sql`select from_status, to_status, actor_type from repair_event order by created_at`);
    expect(events.at(-1)).toEqual({ from_status: "received", to_status: "diagnosing", actor_type: "tecnico" });
  });

  it("HU-63: rechaza las transiciones que no existen, también cotizar o aprobar por esta vía", async () => {
    const { code } = await newRepair();
    for (const to of ["ready", "delivered", "approved", "repairing"]) {
      const res = await move(technician, code, "requested", to);
      expect(res.status, to).toBe(409);
      expect(await errorCode(res)).toBe("INVALID_TRANSITION");
    }
    await toDiagnosing(technician, code);
    expect(await errorCode(await move(technician, code, "diagnosing", "quoted"))).toBe("INVALID_TRANSITION");
    expect((await repairRow(code)).status).toBe("diagnosing");
  });

  it("HU-63: si el estado ya cambió responde STALE_STATUS y no registra nada", async () => {
    const { code } = await newRepair();
    await move(technician, code, "requested", "received");
    const res = await move(technician, code, "requested", "received");
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe("STALE_STATUS");
    expect(await rowsOf(sql`select 1 from repair_event`)).toHaveLength(2);
  });

  it("HU-63: si el local no acepta el equipo, la reparación termina ahí", async () => {
    const { code } = await newRepair();
    expect((await move(technician, code, "requested", "rejected", "No reparamos ese modelo")).status).toBe(200);
    expect(await errorCode(await move(technician, code, "rejected", "ready"))).toBe("INVALID_TRANSITION");
  });

  it("HU-63: una nota de más de 300 caracteres se rechaza y un código inexistente es 404", async () => {
    const { code } = await newRepair();
    expect((await move(technician, code, "requested", "received", "x".repeat(301))).status).toBe(400);
    expect((await move(technician, "RS-999999", "requested", "received")).status).toBe(404);
  });
});

describe("HU-64: diagnóstico y cotización", () => {
  let technician: string;
  let code: string;

  beforeEach(async () => {
    await resetDb();
    technician = (await signInTechnician()).cookie;
    code = (await newRepair()).code;
    await toDiagnosing(technician, code);
  });

  const parts = [{ productId: ids.p3, quantity: 1 }];
  const setSql = (q: ReturnType<typeof sql>) => withDb((db) => db.execute(q));
  const stockOf = async () => Number((await rowsOf(sql`select stock from product where id = ${ids.p3}`))[0]!.stock);
  /** La decisión del cliente se prueba en HU-65; aquí solo se necesita la reparación aprobada. */
  const approve = () => setSql(sql`update repair set status = 'approved', approved = true where code = ${code}`);

  it("HU-64: calcula los montos en el servidor y pasa a «Cotizada»", async () => {
    const res = await quote(technician, code, { parts });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; quote: Record<string, unknown> };
    expect(body.status).toBe("quoted");
    expect(body.quote).toMatchObject({ partsCents: 299900, laborCents: 8000, totalCents: 307900, diagnosisFeeCents: 3000, estimatedDays: 3,
      parts: [{ name: "Galaxy S23", unitPriceCents: 299900, quantity: 1, lineTotalCents: 299900 }] });
    expect(await stockOf()).toBe(3);
  });

  it("HU-64: el precio del repuesto queda fijo y la cotización enviada no se edita", async () => {
    await quote(technician, code, { parts });
    await setSql(sql`update product set price_cents = 100000 where id = ${ids.p3}`);
    const again = await quote(technician, code, { laborCents: 1 });
    expect(again.status).toBe(409);
    expect(await errorCode(again)).toBe("INVALID_TRANSITION");
    expect(await repairRow(code)).toMatchObject({ parts_cents: 299900, total_cents: 307900 });
  });

  it("HU-64: avisa cuántas unidades quedan y no guarda nada", async () => {
    const res = await quote(technician, code, { parts: [{ productId: ids.p3, quantity: 4 }] });
    expect(res.status).toBe(409);
    const { error } = (await res.json()) as { error: { code: string; message: string } };
    expect(error.code).toBe("NOT_ENOUGH_STOCK");
    expect(error.message).toContain("Quedan 3 de Galaxy S23");
    expect((await repairRow(code)).status).toBe("diagnosing");
    expect(await rowsOf(sql`select 1 from repair_part`)).toHaveLength(0);
  });

  it("HU-64: pide al menos un repuesto o mano de obra y un diagnóstico", async () => {
    const empty = await quote(technician, code, { laborCents: 0 });
    expect(empty.status).toBe(400);
    expect(((await empty.json()) as { error: { fields: Record<string, string> } }).error.fields.laborCents).toBeDefined();
    expect((await quote(technician, code, { diagnosis: "corto" })).status).toBe(400);
    expect((await quote(technician, code, { estimatedDays: 61 })).status).toBe(400);
  });

  it("HU-64: no admite como repuesto un producto con variantes o desactivado", async () => {
    await iphoneVariants();
    for (const productId of [ids.p10, ids.pOff]) {
      const res = await quote(technician, code, { parts: [{ productId, quantity: 1 }] });
      expect(res.status, productId).toBe(400);
    }
    const options = (await (await api("/workshop/options", { cookie: technician })).json()) as { parts: { id: string }[] };
    expect(options.parts.map((p) => p.id).sort()).toEqual([ids.p0, ids.p3].sort());
  });

  it("HU-64: el stock del repuesto se descuenta al pasar a «En reparación»", async () => {
    await quote(technician, code, { parts });
    await approve();
    expect((await move(technician, code, "approved", "repairing")).status).toBe(200);
    expect(await stockOf()).toBe(2);
    const [movement] = await rowsOf(sql`select delta, source, actor_type, repair_id is not null as linked from stock_movement`);
    expect(movement).toEqual({ delta: -1, source: "reparacion", actor_type: "tecnico", linked: true });
  });

  it("HU-64: si el repuesto se agotó no se puede empezar y dice cuál falta", async () => {
    await quote(technician, code, { parts });
    await approve();
    await setSql(sql`update product set stock = 0 where id = ${ids.p3}`);
    const res = await move(technician, code, "approved", "repairing");
    expect(res.status).toBe(409);
    const { error } = (await res.json()) as { error: { code: string; message: string } };
    expect(error.code).toBe("NEGATIVE_STOCK");
    expect(error.message).toContain("Galaxy S23");
    expect((await repairRow(code)).status).toBe("approved");
  });

  it("HU-64: el administrador cambia el costo del diagnóstico, queda en la auditoría y no altera lo ya cotizado", async () => {
    await quote(technician, code);
    const admin = (await signInAdmin()).cookie;
    const current = (await (await api("/admin/settings", { cookie: admin })).json()) as Record<string, unknown>;
    expect(current.diagnosisFeeCents).toBe(3000);
    const res = await api("/admin/settings", { method: "PATCH", cookie: admin, json: { ...current, diagnosisFeeCents: 5000 } });
    expect(res.status).toBe(200);
    expect((await rowsOf(sql`select detail from audit_log`))[0]!.detail).toContain("Costo del diagnóstico");
    expect((await repairRow(code)).diagnosis_fee_cents).toBe(3000);
    const next = (await newRepair()).code;
    await toDiagnosing(technician, next);
    await quote(technician, next);
    expect((await repairRow(next)).diagnosis_fee_cents).toBe(5000);
    expect((await api("/admin/settings", { method: "PATCH", cookie: admin, json: { ...current, diagnosisFeeCents: 100001 } })).status).toBe(400);
  });
});

describe("HU-66: lista, filtros y asignación", () => {
  let technician: string;
  let techId: string;

  beforeAll(async () => {
    await resetDb();
    const tech = await signInTechnician("Ana Soto");
    technician = tech.cookie;
    techId = tech.user.id;
    await withDb((db) => db.execute(sql`insert into store (id, name, address, district, hours, phone, sort_order, series_number)
      values ('local-2', 'R Cube Los Olivos', 'Av. Dos 200', 'Los Olivos', '10 a 20', '987000333', 2, 2)`));
    for (let i = 0; i < 21; i++) await newRepair({ storeId: i < 3 ? "local-2" : ids.store });
    await move(technician, "RS-000001", "requested", "received");
  });

  const list = async (qs = "", cookie = technician) =>
    (await (await api(`/workshop/repairs${qs}`, { cookie })).json()) as {
      items: { code: string; status: string; store: string; technician: string | null; customer: string; device: string }[];
      total: number;
      pageSize: number;
    };

  it("HU-66: un cliente recibe 403 en cada ruta del taller", async () => {
    const { cookie } = await signUp();
    const calls: [string, string][] = [
      ["GET", "/workshop/repairs"],
      ["GET", "/workshop/repairs/RS-000001"],
      ["PUT", "/workshop/repairs/RS-000001/technician"],
      ["POST", "/workshop/repairs/RS-000001/status"],
      ["PUT", "/workshop/repairs/RS-000001/quote"],
      ["POST", "/workshop/repairs/RS-000001/collect"],
    ];
    for (const [method, path] of calls) expect((await api(path, { method, cookie, json: method === "GET" ? undefined : {} })).status, path).toBe(403);
  });

  it("HU-66: pagina de 20 en 20, de la más nueva a la más antigua", async () => {
    const first = await list();
    expect([first.total, first.pageSize, first.items.length]).toEqual([21, 20, 20]);
    expect(first.items[0]!.code).toBe("RS-000021");
    expect((await list("?page=2")).items.map((r) => r.code)).toEqual(["RS-000001"]);
  });

  it("HU-66: filtra por estado, local y técnico", async () => {
    expect((await list("?status=received")).items.map((r) => r.code)).toEqual(["RS-000001"]);
    expect((await list("?store=local-2")).total).toBe(3);
    expect((await list(`?technician=${techId}`)).total).toBe(0);
    expect((await api("/workshop/repairs?status=perdida", { cookie: technician })).status).toBe(400);
  });

  it("HU-66: asigna un técnico, que aparece en la lista y el detalle", async () => {
    const res = await api("/workshop/repairs/RS-000002/technician", { method: "PUT", cookie: technician, json: { technicianId: techId } });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ technician: { id: techId, name: "Ana Soto" }, customer: { dni: "45879632" } });
    expect((await list(`?technician=${techId}`)).items.map((r) => [r.code, r.technician, r.store])).toEqual([["RS-000002", "Ana Soto", "R Cube Los Olivos"]]);
    const cleared = await api("/workshop/repairs/RS-000002/technician", { method: "PUT", cookie: technician, json: { technicianId: null } });
    expect(await cleared.json()).toMatchObject({ technician: null });
  });

  it("HU-66: no se puede asignar a un cliente", async () => {
    const { user } = await signUp();
    expect((await api("/workshop/repairs/RS-000002/technician", { method: "PUT", cookie: technician, json: { technicianId: user.id } })).status).toBe(400);
  });

  it("HU-66: la reparación de un cliente bloqueado se sigue atendiendo", async () => {
    await withDb((db) => db.execute(sql`update "user" set blocked = true where id = (select user_id from repair where code = 'RS-000003')`));
    expect((await api("/workshop/repairs/RS-000003", { cookie: technician })).status).toBe(200);
    expect((await move(technician, "RS-000003", "requested", "received")).status).toBe(200);
  });
});

describe("HU-69: avisos de la reparación", () => {
  let technician: string;

  beforeAll(async () => {
    await resetDb();
    technician = (await signInTechnician()).cookie;
  });

  const notices = async (cookie: string) =>
    ((await (await api("/notifications/summary", { cookie })).json()) as {
      unread: number;
      latest: { repairCode: string | null; orderNumber: string | null; message: string }[];
    });

  it("HU-69: avisa con el código cada cambio del personal y nada por las acciones del cliente", async () => {
    const { code, customer } = await newRepair();
    expect((await notices(customer.cookie)).unread).toBe(0);

    await toDiagnosing(technician, code);
    expect((await notices(customer.cookie)).unread).toBe(2);
    expect((await quote(technician, code)).status).toBe(200);
    expect((await notices(customer.cookie)).unread).toBe(3);
    await decide(customer.cookie, code, true);
    expect((await notices(customer.cookie)).unread).toBe(3);
    await move(technician, code, "approved", "repairing");
    await move(technician, code, "repairing", "ready");
    await api(`/workshop/repairs/${code}/collect`, { method: "POST", cookie: technician });
    await move(technician, code, "ready", "delivered");

    const { unread, latest } = await notices(customer.cookie);
    expect(unread).toBe(6);
    expect(latest[0]).toMatchObject({ repairCode: code, orderNumber: null, message: `Tu reparación ${code} está Entregada` });
  });

  it("HU-69: un cambio rechazado no deja aviso", async () => {
    const { code, customer } = await newRepair();
    expect((await move(technician, code, "requested", "ready")).status).toBe(409);
    expect((await notices(customer.cookie)).unread).toBe(0);
  });
});
