import type { StoreRow } from "@shared/pos";
import { api, cookieFrom, signIn } from "./helpers";

export const errorCode = async (res: Response) => ((await res.json()) as { error: { code: string } }).error.code;

/** Crea un local desde el panel y lo devuelve. */
export async function createStore(admin: string, name: string): Promise<StoreRow> {
  const res = await api("/admin/stores", {
    method: "POST",
    cookie: admin,
    json: { name, address: "Av. Arequipa 2450", district: "Lince", hours: "Lunes a sábado", phone: "987000111" },
  });
  if (res.status !== 201) throw new Error(`local ${res.status}: ${await res.text()}`);
  return ((await res.json()) as { items: StoreRow[] }).items.find((s) => s.name === name)!;
}

/** Ajusta el stock de un producto en un local. */
export const moveStock = (admin: string, productId: string, storeId: string, delta: number) =>
  api(`/admin/products/${productId}/stock-adjustments`, { method: "POST", cookie: admin, json: { delta, reason: "Prueba", storeId } });

let staff = 0;

/** Crea una cuenta del personal desde el panel e ingresa con ella. */
export async function createStaff(admin: string, over: { role: "cajero" | "tecnico"; storeId: string; email?: string }) {
  staff += 1;
  const email = over.email ?? `personal${staff}@rcube.pe`;
  const password = "clave-segura-1";
  const res = await api("/admin/staff", { method: "POST", cookie: admin, json: { name: `Personal ${staff}`, email, password, role: over.role, storeId: over.storeId } });
  if (res.status !== 201) throw new Error(`personal ${res.status}: ${await res.text()}`);
  const { items } = (await res.json()) as { items: { id: string; email: string }[] };
  const session = await signIn(email, password);
  return { id: items.find((s) => s.email === email)!.id, email, password, cookie: cookieFrom(session) };
}
