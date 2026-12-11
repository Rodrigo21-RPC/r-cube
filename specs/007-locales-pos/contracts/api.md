# Contrato de la API: Locales y punto de venta

Errores comunes: 401 sin sesión, 403 otro rol, 400 `VALIDATION` con `fields`.

## Locales (administrador)

- `GET /api/admin/stores` → `{ items: [{ id, name, address, district, hours, phone, active, isMain, seriesNumber }] }`
- `POST /api/admin/stores` y `PATCH /api/admin/stores/:id` con `name, address, district, hours, phone, active`.
- 409 `MAIN_STORE` al desactivar el principal; 409 `STORE_IN_USE` con stock o caja abierta.

## Personal (administrador)

- `GET /api/admin/staff` → `{ items: [{ id, name, email, role, storeId, blocked }] }`
- `POST /api/admin/staff` con `name, email, password, role, storeId`; 409 `EMAIL_TAKEN` con `fields.email`.
- `PATCH /api/admin/staff/:id` con `role, storeId, blocked`.

## Caja (cajero y administrador)

- `GET /api/pos/session` → `{ session: null | { id, storeId, storeName, openingCents, openedAt, summary, expectedCents } }`
- `POST /api/pos/session` con `openingCents` y, para el administrador, `storeId`; 409 `SESSION_OPEN`.
- `POST /api/pos/session/close` con `countedCents` → resumen con `differenceCents`; 409 `NO_SESSION`.
- `GET /api/pos/products?q=` → `{ items: [{ productId, variantId, name, variantLabel, sku, priceCents, stock }] }`
- `POST /api/pos/sales` con `requestId, lines[{productId, variantId, quantity}], payment{method, receivedCents, yapeCode}, document{type, number, name, address}, expectedTotalCents`
  → 201 venta; 200 si el `requestId` ya existe; 409 `NO_SESSION`, `STOCK`, `PRICE_CHANGED`.
- `GET /api/pos/sales/:id` → venta con comprobante; un cajero solo las suyas (404 en otro caso).

## Reporte (administrador)

- `GET /api/admin/sales?from&to&storeId&userId&channel=all|store|online` → `{ items, totalCents }`
- `GET /api/admin/sales.csv` con los mismos filtros.

## Tienda

- `GET /api/checkout` suma `pickupStores: [{ id, name, address, hours }]`.
- `POST /api/checkout/orders` admite `delivery: { method: "pickup", storeId }`; 409 `STOCK` si ese local no alcanza.
- El detalle de producto suma `storesAvailable` por producto y por variante.
