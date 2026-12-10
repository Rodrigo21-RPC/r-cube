import { sql } from "drizzle-orm";
import { api, rowsOf, signUp } from "./helpers";
import { request } from "./repair-request";

/** Crea una solicitud de un cliente nuevo y devuelve su código y su cookie. */
export async function newRepair(over: Partial<typeof request> = {}) {
  const customer = await signUp();
  const res = await api("/repairs", { method: "POST", cookie: customer.cookie, json: { ...request, ...over } });
  if (res.status !== 201) throw new Error(`reparación ${res.status}: ${await res.text()}`);
  return { code: ((await res.json()) as { code: string }).code, customer };
}

export const move = (cookie: string, code: string, expectedStatus: string, to: string, note?: string) =>
  api(`/workshop/repairs/${code}/status`, { method: "POST", cookie, json: { to, expectedStatus, note } });

export const errorCode = async (res: Response) => ((await res.json()) as { error: { code: string } }).error.code;

export const repairRow = async (code: string) => (await rowsOf(sql`select * from repair where code = ${code}`))[0]!;

/** Deja la reparación en «En diagnóstico». */
export async function toDiagnosing(cookie: string, code: string) {
  await move(cookie, code, "requested", "received");
  await move(cookie, code, "received", "diagnosing");
}

export const quote = (cookie: string, code: string, over: Record<string, unknown> = {}) =>
  api(`/workshop/repairs/${code}/quote`, {
    method: "PUT",
    cookie,
    json: { diagnosis: "El puerto de carga está dañado.", parts: [], laborCents: 8000, estimatedDays: 3, ...over },
  });

export const decide = (cookie: string, code: string, approve: boolean) =>
  api(`/repairs/${code}/decision`, { method: "POST", cookie, json: { approve } });
