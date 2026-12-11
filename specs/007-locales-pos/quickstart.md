# Quickstart: validar la feature 007

1. `docker compose up -d`, `npm run db:migrate`, `npm run db:seed`, `npm run db:seed:locales`, `npm run dev`.
2. Como administrador: en «Locales» crear uno; en «Personal» crear un cajero; ajustar stock por local.
3. Como cajero: abrir caja con S/ 100.00, vender dos productos, emitir boleta, imprimir, cerrar caja.
4. Como cliente: en el checkout elegir «Recojo en tienda» y un local.
5. Como administrador: revisar «Ventas», filtrar por local y exportar el CSV.

Comprobaciones: `npx vitest run tests/unit/pos.test.ts tests/api/pos.test.ts tests/api/stores.test.ts`
y `npx playwright test pos`.
