/** npm run db:seed:catalogo: agrega el surtido de la feature 008 a la base de DATABASE_URL sin borrar nada (HU-89). */
import { createDb } from "./client";
import { seedCatalog } from "./seed-data";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL (ver .env.example).");
  process.exit(1);
}

const { db, close } = createDb(url);
try {
  console.log(`Surtido agregado: ${await seedCatalog(db)} productos nuevos.`);
} finally {
  await close();
}
