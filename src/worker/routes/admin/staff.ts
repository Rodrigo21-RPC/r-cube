import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, asc, eq, inArray } from "drizzle-orm";
import { schema, type Db } from "@db/client";
import { STAFF_ROLES, staffSchema, type StaffRow } from "@shared/pos";
import { AppError, validationHook, type AppEnv } from "../../middleware";
import { hashPassword } from "../../password";
import { audit } from "../../services/audit";
import type { Tx } from "../../services/stock";

const { user, account, session, store } = schema;
const staffRoles = [...STAFF_ROLES];

const list = async (db: Db) =>
  (await db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, storeId: user.storeId, blocked: user.blocked })
    .from(user)
    .where(inArray(user.role, staffRoles))
    .orderBy(asc(user.name))) as StaffRow[];

async function assertStore(tx: Tx, storeId: string) {
  const [place] = await tx.select({ id: store.id }).from(store).where(and(eq(store.id, storeId), eq(store.active, true)));
  if (!place) throw new AppError(400, "VALIDATION", "Elige un local activo.", { storeId: "Elige un local activo." });
}

const changes = z.object({ role: z.enum(STAFF_ROLES), storeId: z.string().min(1, "Elige el local."), blocked: z.boolean() });

/** Cuentas de cajeros y técnicos (HU-80). */
export const staffRoutes = new Hono<AppEnv>()
  .get("/staff", async (c) => c.json({ items: await list(c.get("db")) }))
  .post("/staff", zValidator("json", staffSchema, validationHook), async (c) => {
    const body = c.req.valid("json");
    const password = await hashPassword(body.password);
    await c.get("db").transaction(async (tx) => {
      await assertStore(tx, body.storeId);
      const id = crypto.randomUUID();
      const created = await tx
        .insert(user)
        .values({ id, name: body.name, email: body.email, role: body.role, storeId: body.storeId, emailVerified: true })
        .onConflictDoNothing({ target: user.email })
        .returning({ id: user.id });
      if (!created.length) throw new AppError(409, "EMAIL_TAKEN", "Ese correo ya está en uso.", { email: "Ese correo ya está en uso." });
      await tx.insert(account).values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password });
      await audit(tx, c.get("user")!.id, { action: "personal", entityType: "personal", entityId: id, entityLabel: body.name, detail: `Cuenta de ${body.role} creada: ${body.name}` });
    });
    return c.json({ items: await list(c.get("db")) }, 201);
  })
  .patch("/staff/:id", zValidator("json", changes, validationHook), async (c) => {
    const body = c.req.valid("json");
    const id = c.req.param("id");
    await c.get("db").transaction(async (tx) => {
      const [target] = await tx.select().from(user).where(and(eq(user.id, id), inArray(user.role, staffRoles)));
      if (!target) throw new AppError(404, "NOT_FOUND", "La cuenta no existe.");
      await assertStore(tx, body.storeId);
      await tx.update(user).set(body).where(eq(user.id, id));
      // Bloquear o cambiar de rol cierra las sesiones abiertas.
      if (body.blocked || body.role !== target.role) await tx.delete(session).where(eq(session.userId, id));
      await audit(tx, c.get("user")!.id, {
        action: "personal", entityType: "personal", entityId: id, entityLabel: target.name, detail: `Cuenta de ${target.name} actualizada`,
        before: { role: target.role, storeId: target.storeId, blocked: target.blocked }, after: body,
      });
    });
    return c.json({ items: await list(c.get("db")) });
  });
