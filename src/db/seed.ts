/** npm run db:seed: carga los datos de demostración en la base de DATABASE_URL (FR-035). */
import { createDb } from "./client";
import { runSeed } from "./seed-data";

const url = process.env.DATABASE_URL;
const admin = process.env.SEED_ADMIN_PASSWORD;
const customer = process.env.SEED_CUSTOMER_PASSWORD;
if (!url || !admin || !customer) {
  console.error("Faltan DATABASE_URL, SEED_ADMIN_PASSWORD o SEED_CUSTOMER_PASSWORD (ver .env.example).");
  process.exit(1);
}

const { db, close } = createDb(url);
try {
  await runSeed(db, { admin, customer, staff: process.env.SEED_STAFF_PASSWORD });
  console.log("Datos de demostración cargados: 50 productos (49 activos), 7 usuarios, 8 pedidos, 3 locales y 3 reparaciones.");
} finally {
  await close();
}
