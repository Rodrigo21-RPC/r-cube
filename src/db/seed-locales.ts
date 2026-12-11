/**
 * npm run db:seed:locales: agrega a una base con datos un cajero por local, reparte parte del stock y registra
 * ventas de demostración con boleta y factura. No borra nada y repetirlo no duplica (HU-80, HU-84).
 */
import { and, asc, eq, sql } from "drizzle-orm";
import { hashPassword } from "../worker/password";
import { closeSession, currentSession, openSession, registerSale, type Seller } from "../worker/services/pos";
import { giveStock, heldElsewhere } from "../worker/services/store-stock";
import { createDb } from "./client";
import * as s from "./schema";

const url = process.env.DATABASE_URL;
const staff = process.env.SEED_STAFF_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD;
if (!url || !staff) {
  console.error("Faltan DATABASE_URL o SEED_STAFF_PASSWORD (ver .env.example).");
  process.exit(1);
}

const slug = (name: string) => name.replace("R Cube ", "").toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");

const { db, close } = createDb(url);
try {
  const stores = await db.select().from(s.store).where(eq(s.store.active, true)).orderBy(asc(s.store.sortOrder));
  if (!stores.length) throw new Error("No hay locales: ejecuta antes npm run db:seed:servicio.");

  const cashiers: Seller[] = [];
  for (const place of stores) {
    const id = `user-caja-${place.id}`;
    const [created] = await db
      .insert(s.user)
      .values({ id, name: `Caja ${place.name.replace("R Cube ", "")}`, email: `caja.${slug(place.name)}@rcube.pe`, role: "cajero", storeId: place.id, emailVerified: true })
      .onConflictDoNothing()
      .returning({ id: s.user.id });
    if (created)
      await db.insert(s.account).values({ id: `acc-${id}`, accountId: id, providerId: "credential", userId: id, password: await hashPassword(staff) });
    const [me] = await db.select({ id: s.user.id }).from(s.user).where(eq(s.user.id, id));
    if (me) cashiers.push({ id: me.id, role: "cajero" });
  }

  // Reparto inicial: 2 unidades de cada producto simple con stock holgado a cada local que no es el principal.
  const others = stores.filter((place) => !place.isMain);
  const products = await db.select().from(s.product).where(and(eq(s.product.active, true), eq(s.product.hasVariants, false), sql`${s.product.stock} >= 8`));
  for (const p of products)
    await db.transaction(async (tx) => {
      if ((await heldElsewhere(tx, { productId: p.id })) > 0) return;
      for (const place of others) await giveStock(tx, { productId: p.id }, place.id, 2);
    });

  const [done] = await db.select({ id: s.sale.id }).from(s.sale).limit(1);
  if (!done) {
    // Una venta por local; la primera con factura y las demás con boleta.
    const cheap = await db
      .select()
      .from(s.product)
      .where(and(eq(s.product.active, true), eq(s.product.hasVariants, false), sql`${s.product.stock} >= 8`, sql`${s.product.priceCents} < 70000`))
      .orderBy(asc(s.product.name))
      .limit(stores.length);
    for (const [i, seller] of cashiers.entries()) {
      const p = cheap[i % cheap.length];
      if (!p || (await currentSession(db, seller.id))) continue;
      await openSession(db, seller, { openingCents: 10_000 });
      await registerSale(db, seller, {
        requestId: crypto.randomUUID(),
        lines: [{ productId: p.id, variantId: null, quantity: 1 }],
        payment: i === 1 ? { method: "yape", yapeCode: "123456" } : { method: "cash", receivedCents: p.priceCents },
        document:
          i === 0
            ? { type: "factura", number: "20600000013", name: "Empresa de Ejemplo S.A.C.", address: "Av. Ejemplo 100, Lima" }
            : { type: "boleta", number: "", name: "", address: "" },
        expectedTotalCents: p.priceCents,
      });
      await closeSession(db, seller, 10_000 + (i === 1 ? 0 : p.priceCents));
    }
  }
  console.log(`Locales: ${cashiers.length} cajeros, stock repartido y ventas de demostración disponibles.`);
} finally {
  await close();
}
