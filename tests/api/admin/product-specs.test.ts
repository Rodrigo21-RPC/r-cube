import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import type { AdminProduct } from "@shared/admin-types";
import { api, ids, resetDb, rowsOf, signInAdmin, signUp } from "../helpers";

let admin: Awaited<ReturnType<typeof signInAdmin>>;
beforeEach(async () => {
  await resetDb();
  admin = await signInAdmin();
});

const base = {
  name: "Monitor de prueba",
  brandId: ids.brandB,
  categoryId: ids.catPhones,
  description: "Producto para pruebas",
  specs: [{ label: "Resolución", value: "4K" }],
  priceCents: 90000,
  compareAtCents: null,
  stock: 3,
  active: true,
};
const repeated = [{ label: "Resolución", value: "4K" }, { label: "resolucion", value: "FHD" }];
const create = (body: Record<string, unknown>, cookie = admin.cookie) => api("/admin/products", { method: "POST", cookie, json: body });
const edit = (id: string, body: Record<string, unknown>, cookie = admin.cookie) => api(`/admin/products/${id}`, { method: "PATCH", cookie, json: body });
const messageOf = async (res: Response) => ((await res.json()) as { error: { fields: Record<string, string> } }).error.fields.specs;
const specsOf = async (id: string) => (await rowsOf(sql`select specs from product where id = ${id}`))[0]!.specs;
const total = async () => Number((await rowsOf(sql`select count(*) as n from product`))[0]!.n);

describe("HU-91: cargar la ficha técnica desde el panel", () => {
  it("HU-91: crear con un dato repetido responde 400, lo nombra y no crea nada", async () => {
    const before = await total();
    const res = await create({ ...base, specs: repeated });
    expect(res.status).toBe(400);
    expect(await messageOf(res)).toBe("El dato «resolucion» está repetido.");
    expect(await total()).toBe(before);
  });

  it("HU-91: editar con un dato repetido conserva los datos anteriores", async () => {
    const p = (await (await create(base)).json()) as AdminProduct;
    const res = await edit(p.id, { ...base, specs: repeated });
    expect(res.status).toBe(400);
    expect(await specsOf(p.id)).toEqual(base.specs);
  });

  it("HU-91: crear y editar con datos válidos los guarda y queda en la auditoría", async () => {
    const p = (await (await create(base)).json()) as AdminProduct;
    const specs = [...base.specs, { label: "Puertos", value: "2 HDMI" }];
    expect((await edit(p.id, { ...base, specs })).status).toBe(200);
    expect(await specsOf(p.id)).toEqual(specs);
    const log = await rowsOf(sql`select action from audit_log where entity_id = ${p.id}`);
    expect(log.map((l) => l.action).sort()).toEqual(["producto_creado", "producto_editado"]);
  });

  it("HU-91: un cliente no puede cambiar la ficha", async () => {
    const p = (await (await create(base)).json()) as AdminProduct;
    const { cookie } = await signUp();
    expect((await edit(p.id, { ...base, specs: [] }, cookie)).status).toBe(403);
    expect(await specsOf(p.id)).toEqual(base.specs);
  });
});
