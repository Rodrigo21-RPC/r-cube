import { sql } from "drizzle-orm";
import { schema, type Db } from "@db/client";

const { rateLimit } = schema;

/**
 * Cuenta un intento en una ventana fija y dice si aún está permitido (HU-62, FR-006). Usa la tabla `rate_limit`
 * de Better Auth con un prefijo propio; `last_request` guarda el inicio de la ventana.
 */
export async function allowAttempt(db: Db, key: string, max: number, windowMs: number, now = Date.now()): Promise<boolean> {
  const expired = sql`${now}::bigint - ${rateLimit.lastRequest} >= ${windowMs}::bigint`;
  const [row] = await db
    .insert(rateLimit)
    .values({ id: crypto.randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now}::bigint else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });
  return row!.count <= max;
}
