import { Hono } from "hono";
import { and, asc, eq, inArray } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import type { WorkshopOptions } from "@shared/types";
import { requireStaff, type AppEnv } from "../middleware";

const { store, storeSettings, user } = schema;

async function options(db: Db): Promise<WorkshopOptions> {
  const [stores, technicians, [settings]] = await Promise.all([
    db.select({ id: store.id, name: store.name }).from(store).where(eq(store.active, true)).orderBy(asc(store.sortOrder)),
    db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(and(inArray(user.role, ["tecnico", "administrador"]), eq(user.blocked, false)))
      .orderBy(asc(user.name)),
    db.select({ fee: storeSettings.diagnosisFeeCents }).from(storeSettings).where(eq(storeSettings.id, 1)),
  ]);
  return { stores, technicians, parts: [], diagnosisFeeCents: settings?.fee ?? 0 };
}

/** Taller (HU-66): solo técnico y administrador; el resto del panel sigue siendo solo del administrador. */
export const workshopRoutes = new Hono<AppEnv>()
  .use(requireStaff(["tecnico", "administrador"]))
  .get("/options", async (c) => c.json(await options(c.get("db"))));
