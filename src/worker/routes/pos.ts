import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { closeSessionSchema, openSessionSchema, saleSchema } from "@shared/pos";
import { AppError, requireStaff, validationHook, type AppEnv } from "../middleware";
import { closeSession, currentSession, loadSale, openSession, registerSale, searchProducts, type Seller } from "../services/pos";

const seller = (c: { get: (k: "user") => AppEnv["Variables"]["user"] }) => c.get("user")! as Seller;

/** Punto de venta (HU-81 a HU-86). */
export const posRoutes = new Hono<AppEnv>()
  .use(requireStaff(["cajero", "administrador"]))
  .get("/session", async (c) => c.json({ session: await currentSession(c.get("db"), seller(c).id) }))
  .post("/session", zValidator("json", openSessionSchema, validationHook), async (c) => {
    await openSession(c.get("db"), seller(c), c.req.valid("json"));
    return c.json({ session: await currentSession(c.get("db"), seller(c).id) }, 201);
  })
  .post("/session/close", zValidator("json", closeSessionSchema, validationHook), async (c) =>
    c.json(await closeSession(c.get("db"), seller(c), c.req.valid("json").countedCents)),
  )
  .get("/products", zValidator("query", z.object({ q: z.string().trim().max(80).default("") }), validationHook), async (c) =>
    c.json({ items: await searchProducts(c.get("db"), seller(c).id, c.req.valid("query").q) }),
  )
  .post("/sales", zValidator("json", saleSchema, validationHook), async (c) => {
    const { id, created } = await registerSale(c.get("db"), seller(c), c.req.valid("json"));
    return c.json((await loadSale(c.get("db"), id))!, created ? 201 : 200);
  })
  .get("/sales/:id", async (c) => {
    const me = seller(c);
    const found = await loadSale(c.get("db"), c.req.param("id"), me.role === "cajero" ? me.id : undefined);
    if (!found) throw new AppError(404, "NOT_FOUND", "La venta no existe.");
    return c.json(found);
  });
