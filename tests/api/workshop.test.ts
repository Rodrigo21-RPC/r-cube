import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { api, resetDb, rowsOf, signInAdmin, signInTechnician, signUp } from "./helpers";
import { errorCode, move, newRepair, repairRow, toDiagnosing } from "./repair-flow";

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
