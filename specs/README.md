# Estado del producto R Cube

| Feature | Historias | Estado |
|---|---|---|
| 001 Tienda y compra | HU-01 a HU-25 (HU-19 retirada) | Cerrada: fusionada en `main` |
| 002 Administración | HU-26 a HU-42 | Cerrada: fusionada en `main` |
| 003 Experiencia avanzada | HU-43 a HU-53 | Cerrada: fusionada en `main` |
| 004 Galería y destacados | HU-54 a HU-60 | Cerrada: fusionada en `main` |
| 005 Servicio técnico | HU-61 a HU-69 | Cerrada: fusionada en `main` |
| 006 Pasarela de pago de prueba | HU-70 a HU-76 | Cerrada: fusionada en `main` |
| 007 Locales y punto de venta | HU-77 a HU-88 (HU-79 retirada) | Cerrada: fusionada en `main` |
| 008 Catálogo y presentación | HU-89 a HU-91 | Cerrada: fusionada en `main` |

## Feature 001

- Artefactos: `specs/001-tienda-compra/` (spec, plan, research, data-model, contrato, quickstart, tasks).
- Pruebas: 119 unitarias y de API (`npm run check`) y e2e de catálogo, tema y compra (`npm run test:e2e`).
- Decisiones tomadas durante la implementación: ver `research.md` (R2, R2b) y `data-model.md`
  (`cart_item.seen_price_cents`).

## Feature 002

- Artefactos: `specs/002-administracion/` (spec con clarificaciones, plan, research, data-model,
  contrato de la API de administración, quickstart y tasks).
- Panel en `/admin` protegido por rol: resumen, productos con fotos en R2, categorías y marcas, stock
  con historial, pedidos con transiciones válidas, pagos por confirmar, clientes (con bloqueo),
  configuración de la tienda, exportación a CSV y auditoría de solo lectura.
- Pruebas: `tests/api/admin/` (API) y `e2e/admin.spec.ts` (recorrido del panel); las páginas del panel
  también pasan accesibilidad AA en tema claro y oscuro (`e2e/accesibilidad.spec.ts`).
- Las pruebas e2e del panel leen `SEED_ADMIN_PASSWORD` de `.env` (en CI, del entorno).

## Feature 003

- Artefactos: `specs/003-experiencia-avanzada/` (spec con 5 clarificaciones, plan, research R1 a R14,
  data-model, contrato de la API, quickstart y tasks de 66 tareas).
- Variantes (HU-43, HU-44), favoritos (HU-45), reseñas y su moderación (HU-46, HU-47), varias direcciones
  (HU-48), cupones del cliente y su administración (HU-49, HU-50), productos relacionados (HU-51),
  comprobante imprimible (HU-52) y avisos dentro de la app (HU-53).
- Decisión de diseño: el producto conserva su precio y stock como resumen derivado de las variantes
  (`research.md` R1); el canje de cupones y el descuento de stock son `UPDATE` condicionales dentro de la
  transacción del pedido.
- Los datos de demostración incluyen 2 reseñas (una oculta): los 8 pedidos de la 001 son fijos y solo hay 3
  productos entregados.

## Feature 004

- Artefactos: `specs/004-galeria-destacados/` (spec con clarificaciones, plan, research, data-model,
  contrato de la API, quickstart y tasks de 73 tareas).
- Galería de hasta 8 fotos por producto con carrusel, miniaturas y vista ampliada (HU-54, HU-55), frase y
  destacados bajo el nombre (HU-56) editables desde el panel con auditoría (HU-57), créditos públicos de las
  fotos externas (HU-58), contacto por WhatsApp desde la tienda (HU-59) y desde el panel hacia el cliente
  (HU-60).
- Decisiones de diseño: las fotos de demostración son de Wikimedia Commons (CC0, dominio público, CC BY o
  CC BY-SA) más 3 tarjetas gráficas de R Cube por producto; cuando no hay foto libre del modelo exacto se usa
  una de la misma familia y el texto alternativo lo aclara. WhatsApp se resuelve solo con enlaces `wa.me`.
- Scripts de desarrollo para las fotos: `npm run fotos:buscar`, `fotos:agregar`, `fotos:preparar` y
  `fotos:tarjetas` (`scripts/fotos/`).
- Riesgo declarado: las fotos originales del proyecto (`docs/fotos`) no tienen autor registrado y se agrupan
  en «Fotos aportadas por el proyecto».
- Revisión visual y de las fotos principales (T068, T071): se corrigieron la tira de miniaturas que ensanchaba
  la página a 320 px, el botón flotante de WhatsApp que tapaba parte de «Consultar por WhatsApp» en
  escritorio (ahora es un círculo con el icono), la pista del carrusel que no se podía enfocar con el teclado
  y las fotos principales del kit de herramientas y del Surface Laptop 5. Pendiente, sin cambio de
  alcance: las fotos principales de Dell Inspiron 15 (solo el teclado), Xiaomi 13T Pro (recortada) y Sony
  Xperia Z5 (dos unidades) son las mejores con licencia libre que se encontraron; conviene reemplazarlas si el
  administrador sube fotos propias.
- Revisión visual completa posterior al cierre (36 pantallas de la tienda y del panel, en tema claro y oscuro,
  móvil y escritorio, y a 320 px con fuente ancha): se corrigieron el desborde del resumen del panel en
  teléfonos, los filtros de pedidos del panel que se salían en escritorio, montos y fechas partidos en dos
  líneas, el encabezado de la tienda a 320 px, la barra de orden del catálogo, las tablas del comprobante y
  del pedido del panel, y los nombres con palabras muy largas. `e2e/responsivo.spec.ts` comprueba que ninguna
  pantalla se desplace de lado.

## Feature 005

- Artefactos: `specs/005-servicio-tecnico/` (spec con clarificaciones, plan, research, data-model, contrato
  de la API, quickstart, listas de requisitos y tasks de 52 tareas).
- Solicitud de reparación (HU-61), consulta pública con línea de tiempo (HU-62), estados desde el taller
  (HU-63), diagnóstico y cotización con repuestos (HU-64), decisión del cliente (HU-65), rol técnico
  (HU-66), pago en línea o en el local (HU-67), garantía de 90 días (HU-68) y avisos (HU-69).
- Decisiones de diseño: el código `RS-` sale de una tabla de correlativos sin saltos; cada cambio de estado
  es un `UPDATE` condicional con su evento en la misma transacción; el repuesto se descuenta al empezar la
  reparación, no al cotizar; la consulta sin sesión no muestra nombres y tiene límite de intentos.
- Pruebas: `tests/unit/repair.test.ts`, `tests/api/repairs*.test.ts`, `tests/api/workshop.test.ts` y
  `e2e/reparaciones.spec.ts`.

## Feature 006

- Artefactos: `specs/006-pasarela-pago/` (spec con clarificaciones, plan, research, data-model, contrato,
  quickstart y tasks).
- Diálogo «Pago seguro» con marca reconocida (HU-70), cuotas (HU-71), resultado según el titular (HU-72),
  solo tarjetas de prueba (HU-73), código de verificación (HU-74), Yape (HU-75) y comprobante (HU-76), para
  pedidos y reparaciones.
- Decisiones de diseño: la verificación vive en `payment_intent` (3 intentos, 10 minutos, un solo uso) y se
  consume en la misma transacción que crea el pedido; el número de operación sale del correlativo sin saltos;
  la pasarela está detrás de la interfaz `PaymentGateway` para cambiarla por un proveedor real.
- Pruebas: `tests/unit/gateway.test.ts`, `tests/api/gateway.test.ts` y `e2e/pasarela.spec.ts`.
- Excepción a la puerta 6 de la constitución, decidida por el responsable: antes de fusionar se ejecutaron las
  pruebas de navegador de la feature; la batería completa corre al integrar las features pendientes y en cada
  subida a `main`.

## Feature 007

- Artefactos: `specs/007-locales-pos/` (spec con clarificaciones, plan, research, data-model, contrato,
  quickstart, lista de requisitos y tasks).
- Locales administrables (HU-77), stock por local (HU-78), cuentas del personal (HU-80), caja (HU-81, HU-87),
  venta presencial con boleta o factura (HU-82 a HU-85), comprobante en 80 mm y A4 con QR (HU-86) y recojo en
  el local elegido (HU-88). Las transferencias entre locales (HU-79) quedan fuera de esta versión.
- Decisiones de diseño: el producto conserva el stock total y la tabla `store_stock` guarda solo los locales
  que no son el principal; cada local tiene su serie de comprobantes; la venta es idempotente por solicitud.
- Pruebas: `tests/unit/pos.test.ts`, `tests/api/pos.test.ts`, `tests/api/stores.test.ts` y `e2e/pos.spec.ts`.
- Desviación de pruebas primero: las reglas compartidas se probaron antes de escribirlas; las pruebas de API
  se escribieron después del código del servidor.
- Excepción a la puerta 6 de la constitución, igual que en la 006.

## Feature 008

- Artefactos: `specs/008-catalogo/` (spec, plan, research, data-model, contrato, quickstart y tasks).
- Categorías Smartwatches, Audio, Monitores y PC de escritorio con 12 productos de demostración (HU-89), ficha
  técnica por secciones según la categoría (HU-90) y su carga con plantilla en el panel (HU-91).
- Decisiones de diseño: las plantillas viven en `src/shared/spec-templates.ts` y los datos siguen como pares de
  nombre y valor, sin migración. `npm run db:seed:catalogo` agrega el surtido a una base con datos.

## Mantenimiento

Cambios que no alteran el alcance, según la vía de mantenimiento de la constitución (desde la versión 1.1.0).

| Fecha | Commit o rama | Corrige | Cambio |
|---|---|---|---|
| 2026-11-16 | `b64d8c8` | HU-59, SC-007 | La línea del carrito pasa el precio y el tacho a otra fila en pantallas angostas. Entró a `main` antes de existir esta vía; queda regularizado aquí |
| 2026-11-16 | `b279e93` | RNF-02, SC-007 | Revisión visual de la tienda y del panel en todos los tamaños. Entró a `main` antes de existir esta vía; queda regularizado aquí |
| 2026-11-20 | `mantenimiento/constitucion-1.1.0` | Gobierno, VI, RNF-04 | Constitución 1.1.0 (vía de mantenimiento, verificación de los RNF medibles, PostgreSQL gestionado), listas de requisitos por dominio en cada feature y matriz de trazabilidad en `docs/requisitos/TRAZABILIDAD.md` |
| 2026-11-24 | `mantenimiento/neon-en-docs` | Gobierno, despliegue | La producción usa PostgreSQL en Neon (vía Hyperdrive); README, DESPLIEGUE.md y docker-compose lo dicen. Los artefactos de la feature 001 (plan, research, tasks) conservan «Supabase» como registro histórico de la decisión inicial; la constitución 1.1.0 ya admite Supabase o Neon |
| 2026-12-10 | `mantenimiento/fotos-y-tema-circular` | HU-54, HU-58 | Más fotos libres en la galería de 10 productos, con su autor y licencia; las tarjetas se renumeran |
| 2026-12-10 | `mantenimiento/fotos-y-tema-circular` | HU-25 | El cambio de tema se anima con un círculo desde el botón y respeta la preferencia de reducir movimiento |
| 2026-12-10 | `mantenimiento/fotos-y-tema-circular` | RNF-10, principio VIII | Configuración de producción en el repositorio (`wrangler.production.jsonc`, `npm run deploy`) y puente de Pages en `infra/pages-proxy/` |
| 2026-12-10 | `mantenimiento/fotos-y-tema-circular` | Gobierno, principios XII y XIII | Constitución 1.2.0 y planes de las features 001 a 004 ampliados por encima de las 200 líneas |
| 2026-12-10 | `mantenimiento/correlativo-pedidos` | RN-03, principio VII | Los números de pedido salen del mismo correlativo que las reparaciones: un pedido que falla a medias ya no deja un hueco en la numeración (migración `0006_correlativo_pedidos`) |
