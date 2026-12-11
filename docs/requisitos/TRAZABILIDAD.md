# Matriz de trazabilidad de R Cube

Generada con `npm run trazabilidad` a partir de `docs/requisitos/`, `specs/*/tasks.md`, `tests/` y `e2e/`.
No se edita a mano: se vuelve a generar después de cada feature o mantenimiento.

## Resumen

- Historias activas: 90 (más 1 retirada).
- Historias con al menos una tarea: 90.
- Historias con al menos una prueba automática: 90.
- Historias sin prueba automática: ninguna.

## Historias de usuario

| HU | Feature | Prioridad | Tareas hechas | Pruebas unitarias y de API | Pruebas e2e |
|---|---|---|---|---|---|
| HU-01 | 001 | A | 6 de 6 | `tests/api/catalog.test.ts` | `e2e/catalogo.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-02 | 001 | A | 6 de 6 | `tests/api/catalog.test.ts`, `tests/unit/search.test.ts` | `e2e/catalogo.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-03 | 001 | A | 4 de 4 | `tests/api/catalog.test.ts` | `e2e/catalogo.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-04 | 001 | A | 5 de 5 | `tests/api/catalog.test.ts` | `e2e/catalogo.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-05 | 001 | A | 5 de 5 | `tests/api/catalog.test.ts` | `e2e/catalogo.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-06 | 001 | M | 4 de 4 | `tests/api/home.test.ts` | `e2e/responsivo.spec.ts` |
| HU-07 | 001 | A | 3 de 3 | `tests/api/auth.test.ts` | `e2e/responsivo.spec.ts` |
| HU-08 | 001 | A | 5 de 5 | `tests/api/auth.test.ts` | `e2e/responsivo.spec.ts` |
| HU-09 | 001 | A | 3 de 3 | `tests/api/account.test.ts`, `tests/api/addresses.test.ts` | `e2e/responsivo.spec.ts` |
| HU-10 | 001 | M | 3 de 3 | `tests/api/auth.test.ts` | `e2e/responsivo.spec.ts` |
| HU-11 | 001 | A | 7 de 7 | `tests/api/cart.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-12 | 001 | A | 5 de 5 | `tests/api/cart.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-13 | 001 | A | 6 de 6 | `tests/api/cart.test.ts`, `tests/api/checkout.test.ts`, `tests/api/variants-cart.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-14 | 001 | A | 5 de 5 | `tests/api/checkout.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-15 | 001 | A | 5 de 5 | `tests/api/checkout.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-16 | 001 | A | 14 de 14 | `tests/api/checkout.test.ts`, `tests/unit/luhn.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-17 | 001 | A | 5 de 5 | `tests/api/checkout.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-18 | 001 | A | 5 de 5 | `tests/api/checkout.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-19 | 001 | Retirada | No aplica | No aplica | No aplica |
| HU-20 | 001 | A | 8 de 8 | `tests/api/checkout.test.ts`, `tests/unit/whatsapp.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-21 | 001 | A | 5 de 5 | `tests/api/checkout.test.ts` | `e2e/compra.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-22 | 001 | A | 4 de 4 | `tests/api/orders.test.ts` | `e2e/responsivo.spec.ts` |
| HU-23 | 001 | A | 4 de 4 | `tests/api/orders.test.ts` | `e2e/responsivo.spec.ts` |
| HU-24 | 001 | M | 5 de 5 | `tests/api/orders.test.ts`, `tests/unit/order-status.test.ts` | `e2e/responsivo.spec.ts` |
| HU-25 | 001 | A | 7 de 7 | Ninguna | `e2e/tema.spec.ts` |
| HU-26 | 002 | A | 7 de 7 | `tests/api/admin/access.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-27 | 002 | A | 7 de 7 | `tests/api/admin/summary.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-28 | 002 | A | 6 de 6 | `tests/api/admin/products.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-29 | 002 | A | 6 de 6 | `tests/api/admin/products.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-30 | 002 | A | 6 de 6 | `tests/api/admin/products.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-31 | 002 | A | 11 de 11 | `tests/api/admin/access.test.ts`, `tests/api/admin/images.test.ts`, `tests/api/gallery-schema.test.ts`, `tests/unit/image-type.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-32 | 002 | M | 6 de 6 | `tests/api/admin/taxonomy.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-33 | 002 | A | 8 de 8 | `tests/api/admin/stock-service.test.ts`, `tests/api/admin/stock.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-34 | 002 | A | 6 de 6 | `tests/api/admin/orders.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-35 | 002 | A | 6 de 6 | `tests/api/admin/orders.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-36 | 002 | A | 6 de 6 | `tests/api/admin/payments.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-37 | 002 | M | 8 de 8 | `tests/api/admin/orders.test.ts`, `tests/unit/csv.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-38 | 002 | A | 6 de 6 | `tests/api/admin/customers.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-39 | 002 | A | 6 de 6 | `tests/api/admin/customers.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-40 | 002 | M | 6 de 6 | `tests/api/admin/customers.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-41 | 002 | A | 6 de 6 | `tests/api/admin/settings.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-42 | 002 | M | 9 de 9 | `tests/api/admin/audit-service.test.ts`, `tests/api/admin/audit.test.ts`, `tests/api/admin/payments.test.ts`, `tests/api/admin/product-highlights.test.ts`, `tests/api/admin/products.test.ts` | `e2e/admin.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-43 | 003 | A | 15 de 15 | `tests/api/admin/variants.test.ts`, `tests/api/seed.test.ts`, `tests/api/variants-cart.test.ts`, `tests/api/variants-service.test.ts`, `tests/unit/variant.test.ts` | `e2e/admin-extras.spec.ts`, `e2e/variantes-compra.spec.ts` |
| HU-44 | 003 | A | 17 de 17 | `tests/api/favorites.test.ts`, `tests/api/main-photo.test.ts`, `tests/api/variants-cart.test.ts`, `tests/unit/variant.test.ts` | `e2e/galeria.spec.ts`, `e2e/variantes-compra.spec.ts` |
| HU-45 | 003 | M | 10 de 10 | `tests/api/favorites.test.ts`, `tests/api/seed.test.ts` | `e2e/extras-cliente.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-46 | 003 | A | 9 de 9 | `tests/api/reviews.test.ts`, `tests/api/seed.test.ts` | `e2e/extras-cliente.spec.ts` |
| HU-47 | 003 | M | 9 de 9 | `tests/api/admin/reviews.test.ts` | `e2e/admin-extras.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-48 | 003 | M | 11 de 11 | `tests/api/addresses.test.ts`, `tests/api/seed.test.ts` | `e2e/extras-cliente.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-49 | 003 | M | 12 de 12 | `tests/api/coupons.test.ts`, `tests/api/seed.test.ts`, `tests/unit/coupon.test.ts` | `e2e/variantes-compra.spec.ts` |
| HU-50 | 003 | M | 9 de 9 | `tests/api/admin/coupons.test.ts`, `tests/api/seed.test.ts`, `tests/unit/coupon.test.ts` | `e2e/admin-extras.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-51 | 003 | M | 8 de 8 | `tests/api/related.test.ts` | `e2e/extras-cliente.spec.ts` |
| HU-52 | 003 | M | 8 de 8 | `tests/api/receipt.test.ts` | `e2e/extras-cliente.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-53 | 003 | M | 11 de 11 | `tests/api/notifications.test.ts`, `tests/api/seed.test.ts` | `e2e/extras-cliente.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-54 | 004 | A | 15 de 15 | `tests/api/catalog.test.ts`, `tests/api/main-photo.test.ts`, `tests/api/seed.test.ts`, `tests/unit/gallery-data.test.ts` | `e2e/galeria.spec.ts` |
| HU-55 | 004 | M | 6 de 6 | Ninguna | `e2e/galeria-ampliada.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-56 | 004 | A | 13 de 13 | `tests/api/catalog.test.ts`, `tests/api/gallery-schema.test.ts`, `tests/unit/gallery-data.test.ts`, `tests/unit/highlights.test.ts` | `e2e/destacados.spec.ts` |
| HU-57 | 004 | M | 10 de 10 | `tests/api/admin/product-highlights.test.ts`, `tests/unit/highlights.test.ts` | `e2e/admin-destacados.spec.ts` |
| HU-58 | 004 | M | 12 de 12 | `tests/api/gallery-schema.test.ts`, `tests/api/photo-credits.test.ts`, `tests/unit/photo-credit.test.ts` | `e2e/creditos.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-59 | 004 | M | 10 de 10 | `tests/api/store-contact.test.ts`, `tests/unit/whatsapp.test.ts` | `e2e/whatsapp.spec.ts` |
| HU-60 | 004 | M | 8 de 8 | `tests/unit/whatsapp.test.ts` | `e2e/admin-whatsapp.spec.ts` |
| HU-61 | 005 | A | 18 de 18 | `tests/api/repairs.test.ts`, `tests/api/seed.test.ts` | `e2e/accesibilidad.spec.ts`, `e2e/reparaciones.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-62 | 005 | A | 15 de 15 | `tests/api/repairs-lookup.test.ts`, `tests/api/repairs.test.ts`, `tests/api/seed.test.ts` | `e2e/accesibilidad.spec.ts`, `e2e/reparaciones.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-63 | 005 | A | 16 de 16 | `tests/api/workshop.test.ts`, `tests/unit/repair.test.ts` | `e2e/accesibilidad.spec.ts`, `e2e/reparaciones.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-64 | 005 | A | 17 de 17 | `tests/api/workshop.test.ts` | `e2e/accesibilidad.spec.ts`, `e2e/reparaciones.spec.ts` |
| HU-65 | 005 | A | 14 de 14 | `tests/api/repairs.test.ts`, `tests/api/workshop.test.ts`, `tests/unit/repair.test.ts` | `e2e/accesibilidad.spec.ts`, `e2e/reparaciones.spec.ts` |
| HU-66 | 005 | A | 20 de 20 | `tests/api/seed.test.ts`, `tests/api/workshop.test.ts` | `e2e/accesibilidad.spec.ts`, `e2e/reparaciones.spec.ts`, `e2e/responsivo.spec.ts` |
| HU-67 | 005 | M | 16 de 16 | `tests/api/repairs-payment.test.ts`, `tests/unit/repair.test.ts` | `e2e/reparaciones.spec.ts` |
| HU-68 | 005 | M | 13 de 13 | `tests/api/repairs-payment.test.ts`, `tests/api/seed.test.ts`, `tests/unit/repair.test.ts` | `e2e/accesibilidad.spec.ts`, `e2e/reparaciones.spec.ts` |
| HU-69 | 005 | M | 14 de 14 | `tests/api/repairs.test.ts`, `tests/api/workshop.test.ts`, `tests/unit/repair.test.ts` | `e2e/reparaciones.spec.ts` |
| HU-70 | 006 | A | 14 de 16 | `tests/api/gateway.test.ts`, `tests/unit/gateway.test.ts` | `e2e/pasarela.spec.ts` |
| HU-71 | 006 | M | 11 de 13 | `tests/api/gateway.test.ts`, `tests/unit/gateway.test.ts` | `e2e/pasarela.spec.ts` |
| HU-72 | 006 | A | 12 de 14 | `tests/api/gateway.test.ts`, `tests/api/repairs-payment.test.ts`, `tests/unit/gateway.test.ts` | `e2e/compra.spec.ts`, `e2e/pasarela.spec.ts` |
| HU-73 | 006 | A | 11 de 13 | `tests/api/checkout.test.ts`, `tests/api/gateway.test.ts`, `tests/unit/gateway.test.ts` | `e2e/pasarela.spec.ts` |
| HU-74 | 006 | M | 15 de 17 | `tests/api/gateway.test.ts`, `tests/api/repairs-payment.test.ts` | `e2e/pasarela.spec.ts` |
| HU-75 | 006 | M | 9 de 11 | `tests/api/gateway.test.ts` | `e2e/pasarela.spec.ts` |
| HU-76 | 006 | A | 17 de 19 | `tests/api/gateway.test.ts`, `tests/api/repairs-payment.test.ts`, `tests/unit/gateway.test.ts` | `e2e/pasarela.spec.ts`, `e2e/reparaciones.spec.ts` |
| HU-77 | 007 | A | 12 de 14 | `tests/api/stores.test.ts` | `e2e/pos.spec.ts` |
| HU-78 | 007 | A | 13 de 15 | `tests/api/stores.test.ts` | `e2e/pos.spec.ts` |
| HU-79 | 007 | M | 5 de 7 | Ninguna | `e2e/pos.spec.ts` |
| HU-80 | 007 | A | 11 de 13 | `tests/api/stores.test.ts` | `e2e/pos.spec.ts` |
| HU-81 | 007 | A | 11 de 13 | `tests/api/pos.test.ts` | `e2e/pos.spec.ts` |
| HU-82 | 007 | A | 12 de 14 | `tests/api/pos.test.ts` | `e2e/pos.spec.ts` |
| HU-83 | 007 | A | 13 de 15 | `tests/api/pos.test.ts`, `tests/unit/pos.test.ts` | `e2e/pos.spec.ts` |
| HU-84 | 007 | A | 12 de 14 | `tests/api/pos.test.ts`, `tests/unit/pos.test.ts` | `e2e/pos.spec.ts` |
| HU-85 | 007 | A | 11 de 13 | `tests/api/pos.test.ts`, `tests/unit/pos.test.ts` | `e2e/pos.spec.ts` |
| HU-86 | 007 | M | 9 de 11 | `tests/api/pos.test.ts` | `e2e/pos.spec.ts` |
| HU-87 | 007 | M | 9 de 11 | `tests/api/pos.test.ts` | `e2e/pos.spec.ts` |
| HU-88 | 007 | A | 11 de 13 | `tests/api/stores.test.ts` | `e2e/pos.spec.ts` |
| HU-89 | 008 | A | 7 de 7 | `tests/api/seed.test.ts` | `e2e/ficha-tecnica.spec.ts` |
| HU-90 | 008 | A | 7 de 7 | `tests/unit/spec-templates.test.ts` | `e2e/ficha-tecnica.spec.ts` |
| HU-91 | 008 | A | 7 de 7 | `tests/api/admin/product-specs.test.ts`, `tests/unit/spec-templates.test.ts` | `e2e/ficha-tecnica.spec.ts` |

## Requisitos no funcionales

| RNF | Requisito | Pruebas que lo citan | Observación |
|---|---|---|---|
| RNF-01 | Idioma y moneda | `tests/unit/coupon.test.ts`, `tests/unit/money.test.ts` | Sin observación |
| RNF-02 | Diseño | `e2e/accesibilidad.spec.ts`, `e2e/responsivo.spec.ts` | Sin observación |
| RNF-03 | Accesibilidad | `e2e/accesibilidad.spec.ts` | Sin observación |
| RNF-04 | Rendimiento | `tests/api/volume.test.ts` | Parcial: se mide la API del catálogo con 1 000 productos (menos de 300 ms). La carga completa de la página en móvil (SC-003, 2,5 s) y las 200 personas simultáneas (SC-008) no tienen medición automática. |
| RNF-05 | Seguridad | `tests/api/admin/access.test.ts`, `tests/api/auth.test.ts`, `tests/api/photo-credits.test.ts`, `tests/unit/csv.test.ts` | Sin observación |
| RNF-06 | Privacidad de pagos | `tests/api/receipt.test.ts` | Sin observación |
| RNF-07 | Integridad de datos | `tests/api/cart.test.ts` | Sin observación |
| RNF-08 | Calidad | `tests/unit/traceability.test.ts` | Sin observación |
| RNF-09 | Trazabilidad | `tests/unit/traceability.test.ts` | Esta matriz, generada con `npm run trazabilidad`. |
| RNF-10 | Publicación | `tests/api/smoke.test.ts` | Sin observación |
