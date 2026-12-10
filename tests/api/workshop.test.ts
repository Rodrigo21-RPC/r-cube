import { beforeAll, describe, expect, it } from "vitest";
import { api, resetDb, signInAdmin, signInTechnician, signUp } from "./helpers";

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
