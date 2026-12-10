import { beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { api, resetDb, rowsOf, signInTechnician, signUp, withDb } from "./helpers";
import { request } from "./repair-request";

const lookup = (code: string, document: string, ip = "190.0.0.1") =>
  api("/repairs/lookup", { method: "POST", json: { code, document }, headers: { "cf-connecting-ip": ip } });

describe("HU-62: consultar sin sesión", () => {
  const email = "titular@prueba.pe";

  beforeAll(async () => {
    await resetDb();
    const owner = await signUp({ email, name: "Rosa Quispe" });
    await api("/repairs", { method: "POST", cookie: owner.cookie, json: request });
    const tech = await signInTechnician("Técnico Secreto");
    const [{ id } = { id: "" }] = (await rowsOf(sql`select id from repair`)) as { id: string }[];
    await withDb((db) => db.execute(sql`insert into repair_event (id, repair_id, from_status, to_status, actor_type, actor_user_id, note)
      values ('ev-2', ${id}, 'requested', 'received', 'tecnico', ${tech.user.id}, 'Llegó con cargador')`));
    await withDb((db) => db.execute(sql`update repair set status = 'received'`));
  });

  it("HU-62: con el DNI correcto ve estado, línea de tiempo y local, sin datos personales", async () => {
    const res = await lookup("RS-000001", request.dni);
    expect(res.status).toBe(200);
    const text = await res.text();
    for (const secret of [request.dni, email, "Rosa", "Quispe", "Secreto", "987654321", request.issue]) expect(text).not.toContain(secret);
    const body = JSON.parse(text) as { status: string; timeline: { status: string; author: string; note: string | null }[]; store: { name: string } };
    expect(body.status).toBe("received");
    expect(body.store.name).toBe("R Cube Miraflores");
    expect(body.timeline.map((e) => [e.status, e.author, e.note])).toEqual([
      ["requested", "Cliente", null],
      ["received", "Taller", "Llegó con cargador"],
    ]);
  });

  it("HU-62: acepta el correo y el código escrito en minúsculas o con espacios", async () => {
    expect((await lookup("rs-000001", "TITULAR@prueba.pe", "190.0.0.2")).status).toBe(200);
    expect((await lookup(" RS 000001 ".replace("RS ", "RS-"), request.dni, "190.0.0.2")).status).toBe(200);
  });

  it("HU-62: un dato errado y un código inexistente responden lo mismo", async () => {
    const wrong = await lookup("RS-000001", "11111111", "190.0.0.3");
    const missing = await lookup("RS-999999", request.dni, "190.0.0.3");
    expect(wrong.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(await wrong.json()).toEqual(await missing.json());
  });

  it("HU-62: tras 10 intentos en un minuto pide esperar", async () => {
    for (let i = 0; i < 10; i++) expect((await lookup("RS-000001", "11111111", "190.0.0.9")).status).toBe(404);
    const res = await lookup("RS-000001", request.dni, "190.0.0.9");
    expect(res.status).toBe(429);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("TOO_MANY_REQUESTS");
    // Otra dirección sigue pudiendo consultar.
    expect((await lookup("RS-000001", request.dni, "190.0.0.10")).status).toBe(200);
  });
});
