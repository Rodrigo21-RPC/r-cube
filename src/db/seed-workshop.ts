/**
 * npm run db:seed:servicio: agrega locales, técnico y reparaciones de demostración a una base que ya tiene datos.
 * No borra nada (HU-61, HU-66).
 */
import { createDb } from "./client";
import { seedWorkshop } from "./seed-data";

const url = process.env.DATABASE_URL;
const staff = process.env.SEED_STAFF_PASSWORD;
if (!url || !staff) {
  console.error("Faltan DATABASE_URL o SEED_STAFF_PASSWORD (ver .env.example).");
  process.exit(1);
}

const { db, close } = createDb(url);
try {
  await seedWorkshop(db, staff);
  console.log("Servicio técnico: locales, técnico y reparaciones de demostración disponibles.");
} finally {
  await close();
}
