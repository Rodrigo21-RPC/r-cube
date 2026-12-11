# Tasks: Locales y punto de venta (R Cube)

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Prerequisites**: feature 006 en `main` (pasarela y correlativos).

**Tests**: obligatorias y antes de cada implementación (principio VI). Cada tarea nombra su HU.

**Formato**: `- [ ] Tnnn [P?] [USn] Descripción con ruta (HU-xx)`.

## Phase 1: Fundamentos

**Objetivo**: reglas compartidas y almacenamiento que usan todas las historias.

- [X] T001 [P] Pruebas unitarias en `tests/unit/pos.test.ts` (HU-83, HU-84, HU-85):
  - RUC válido e inválido por longitud, prefijo y dígito verificador;
  - DNI obligatorio solo cuando el total supera 70000 céntimos;
  - total en letras con cero céntimos, millares y un solo sol;
  - documento con espacios alrededor, que se recorta;
  - (el vuelto y el monto insuficiente se prueban en la API, `tests/api/pos.test.ts`);
  - formato `B001-00000001`.
  - Comprobación: falla antes de escribir el módulo.
- [X] T002 [P] `src/shared/pos.ts`: validación de RUC, total en letras, series, esquemas de caja y venta
  (HU-81 a HU-85).
- [X] T003 Esquema en `src/db/schema.ts` (HU-77, HU-78, HU-80, HU-81, HU-83, HU-88):
  - rol `cajero` y `user.store_id`;
  - `store.series_number` entero mayor que 0 y único;
  - `store_stock` con `quantity` no negativa e índices únicos parciales;
  - `cash_session` con una sola caja abierta por usuario;
  - `sale` con `request_id` único y `series` con `number` único; `sale_item`;
  - `orders.pickup_store_id` y `stock_movement.store_id`;
  - acciones de auditoría para locales, personal y caja.
- [X] T004 Migración `drizzle/0008_locales_pos.sql` que numera las series de los locales existentes
  (HU-77, HU-83).
  - Comprobación: `npm run db:migrate` sobre la base con datos termina sin errores.
- [X] T005 `src/db/seed-data.ts`: serie de cada local de demostración y limpieza de las tablas nuevas
  entre pruebas (HU-77).

**Checkpoint**: reglas probadas y base migrada.

## Phase 2: US1, registrar locales (HU-77, P1)

**Prueba independiente**: crear, editar y desactivar un local.

- [X] T006 [US1] Pruebas en `tests/api/stores.test.ts`: alta con errores por campo, edición, el principal no
  se desactiva, uno con stock o caja abierta tampoco, y un cliente recibe 403 (HU-77).
- [X] T007 [US1] `src/worker/routes/admin/stores.ts` y su registro en `admin/index.ts`; la serie nueva es el
  máximo más uno; cada cambio queda en auditoría (HU-77).
- [X] T008 [US1] `src/web/admin/pages/Stores.tsx` con lista y formulario, y su ruta y enlace (HU-77).

## Phase 3: US2, stock por local (HU-78, P1)

**Prueba independiente**: ajustar dos locales y ver el total.

- [X] T009 [US2] Pruebas en `tests/api/stores.test.ts` (HU-78):
  - todo el stock empieza en el principal;
  - ajuste en otro local sube el total; no puede quedar negativo en ningún local;
  - envío que supera al principal toma de los demás y la cancelación lo devuelve;
  - el total siempre es la suma;
  - un repuesto sale del local de la reparación;
  - una devolución a un local desactivado va al principal.
- [X] T010 [US2] `src/worker/services/store-stock.ts`: listar, tomar del local, repartir lo que el principal
  no alcanza, devolver al origen y ajustar (HU-78).
- [X] T011 [US2] `src/worker/services/stock.ts`: el movimiento guarda el local; los ajustes del panel
  admiten `storeId` en `routes/admin/stock.ts` (HU-78).
- [X] T012 [US2] `src/worker/services/orders.ts`: reparto en envíos y devolución al cancelar (HU-78).
- [X] T013 [US2] `src/worker/services/repairs.ts`: los repuestos salen primero del local de la reparación
  (HU-78).
- [X] T014 [US2] `src/web/admin/pages/ProductStock.tsx`: cantidades por local y local del ajuste (HU-78).

**Checkpoint**: las pruebas existentes de pedidos, panel y reparaciones siguen en verde.

## Phase 4: US3, cuentas del personal (HU-80, P1)

**Prueba independiente**: crear un cajero, ingresar y comprobar sus páginas.

- [X] T015 [US3] Pruebas en `tests/api/stores.test.ts`: alta, correo repetido, ingreso, cajero sin acceso al
  panel ni al taller, técnico sin acceso a la caja y cuenta bloqueada (HU-80).
- [X] T016 [US3] `src/worker/routes/admin/staff.ts` con el hash de contraseña existente y auditoría (HU-80).
- [X] T017 [US3] `src/web/admin/pages/Staff.tsx`; el ingreso lleva al cajero a `/caja` (HU-80).

## Phase 5: US4, abrir la caja (HU-81, P1)

- [X] T018 [US4] Pruebas en `tests/api/pos.test.ts`: sin caja no se vende, una sola abierta por persona,
  el administrador indica el local, el cajero usa el suyo y la caja no cambia de local si cambia el del cajero
  (HU-81, RN-19).
- [X] T019 [US4] `src/worker/services/pos.ts` (abrir y consultar) y `src/worker/routes/pos.ts` (HU-81).

## Phase 6: US5 a US7, vender, emitir y cobrar (HU-82 a HU-84, P1)

**Prueba independiente**: vender con caja abierta por cada medio y revisar stock, número y vuelto.

- [X] T020 [US5] Pruebas de búsqueda por nombre y SKU con el stock del local, venta que descuenta ese
  local, stock insuficiente, precio cambiado y producto desactivado (HU-82).
- [X] T021 [US6] Pruebas de boleta sobre S/ 700 sin DNI, factura con RUC inválido, series por local,
  correlativo sin huecos tras un fallo (HU-83).
- [X] T022 [US7] Pruebas de efectivo insuficiente, vuelto, Yape sin código, envío repetido y dos ventas
  simultáneas de la última unidad, y una en línea contra otra en caja (HU-84).
- [X] T023 [US5] Búsqueda en `src/worker/routes/pos.ts` (HU-82).
- [X] T024 [US7] `registerSale` en `src/worker/services/pos.ts`: idempotencia, bloqueo, descuento por
  local, número y comprobante en una transacción (HU-82 a HU-84, principio VII).
- [X] T025 [US5] `src/web/pos/PosPage.tsx`: apertura, buscador, ticket, comprobante y cobro (HU-81 a HU-84).

**Checkpoint**: se puede vender de punta a punta por la API.

## Phase 7: US8, imprimir (HU-85, P2)

- [X] T026 [US8] Prueba del detalle de la venta: emisor, local, cliente, líneas, base, IGV, total en
  letras y datos del QR; un cajero no ve ventas ajenas (HU-85).
- [X] T027 [US8] Instalar `uqr` y `src/web/pos/SaleReceipt.tsx` con formatos de 80 mm y A4 e impresión
  (HU-85).

## Phase 8: US9, cerrar la caja (HU-86, P2)

- [X] T028 [US9] Pruebas: resumen por medio, esperado igual a apertura más efectivo, diferencia con signo,
  caja cerrada no vende ni se cierra otra vez (HU-86, SC-006).
- [X] T029 [US9] Cierre en `src/worker/services/pos.ts` y su ruta (HU-86).
- [X] T030 [US9] Panel de cierre en `src/web/pos/PosPage.tsx` (HU-86).

## Phase 9: US10, reporte (HU-87, P2)

- [X] T031 [US10] Pruebas: junta ventas y pedidos pagados, excluye pendientes y cancelados, filtra por
  local, cajero, canal y fecha de Lima, y el CSV trae las mismas filas sin fórmulas (HU-87).
- [X] T032 [US10] `src/worker/routes/admin/sales.ts` (HU-87).
- [X] T033 [US10] `src/web/admin/pages/Sales.tsx` con filtros, total y exportación (HU-87).

## Phase 10: US11, recojo en el local (HU-88, P1)

**Prueba independiente**: repartir stock y comprobar los locales ofrecidos.

- [X] T034 [US11] Pruebas en `tests/api/stores.test.ts` (HU-88):
  - solo se ofrecen locales activos con todo el carrito;
  - el pedido guarda local y dirección y descuenta ese local;
  - un local que ya no alcanza responde 409 sin cobrar;
  - sin local indicado se usa el principal;
  - el detalle de producto cuenta los locales con stock.
- [X] T035 [US11] `src/worker/routes/checkout.ts` y `services/orders.ts`: locales del carrito y recojo
  (HU-88).
- [X] T036 [US11] `src/worker/routes/catalog.ts`: `storesAvailable` en el detalle (HU-88).
- [X] T037 [US11] `src/web/pages/Checkout.tsx`: opciones de local; `Product.tsx`: «Disponible en N
  locales» (HU-88).

## Phase 11: Navegador y datos de demostración

- [X] T038 `e2e/pos.spec.ts`: crear cajero y local, abrir caja, vender con factura, imprimir, cerrar y ver
  el reporte (HU-77, HU-80 a HU-87).
- [X] T039 En `e2e/pos.spec.ts`: stock por local y recojo en un local no principal (HU-78, HU-88).
- [X] T040 En `e2e/pos.spec.ts`: revisión axe y teclado en la caja y el comprobante, en ambos temas
  (SC-005, HU-82, HU-85).
- [X] T041 `src/db/seed-locales.ts` y `npm run db:seed:locales`: un cajero por local, reparto de stock y
  ventas con boleta y factura; solo agrega (HU-80, HU-84).

## Phase 12: Cierre

- [X] T042 `specs/README.md`, `README.md` y `DESPLIEGUE.md` (HU-77 a HU-88).
- [X] T043 Regenerar `docs/requisitos/TRAZABILIDAD.md` (HU-77 a HU-88).
- [X] T044 Pruebas de navegador de la feature en verde (HU-77 a HU-88).
- [X] T045 `npm run check` en verde (HU-77 a HU-88).
- [X] T046 Recorrido manual en claro y en oscuro contra la spec (HU-77 a HU-88).
- [X] T047 Capturas de las ramas, fusión a `main`, migración en Neon, publicación, datos de demostración
  y comprobación de una venta (HU-77 a HU-88).

## Notas de ejecución

- Pruebas primero: las reglas compartidas (T001) se probaron en rojo antes del módulo. Las pruebas de API se
  escribieron después del código del servidor; al verificar las tareas se añadieron los casos que faltaban y
  uno de ellos (ajuste hacia un local desactivado) falló y obligó a corregir `routes/admin/stock.ts`.
- T046: recorrido visual de caja, comprobante y panel en claro (teléfono) y oscuro (escritorio); checkout y
  producto quedan cubiertos por las pruebas de navegador en ambos temas.

## Trazabilidad por historia

| HU | Pruebas | Implementación |
|---|---|---|
| HU-77 | T006, T038 | T003, T007, T008 |
| HU-78 | T009, T039 | T010 a T014 |
| HU-80 | T015, T038 | T016, T017, T041 |
| HU-81 | T018 | T019, T025 |
| HU-82 | T020, T040 | T023, T024, T025 |
| HU-83 | T001, T021 | T002, T024 |
| HU-84 | T001, T022 | T024, T025 |
| HU-85 | T001, T026, T040 | T027 |
| HU-86 | T028 | T029, T030 |
| HU-87 | T031 | T032, T033 |
| HU-88 | T034, T039 | T035, T036, T037 |

## Cobertura de requisitos

| Requisito | Tareas |
|---|---|
| FR-001, FR-002 | T006, T007 |
| FR-003, FR-004 | T009, T010 |
| FR-005 | T009, T012, T013, T035 |
| FR-006, FR-007 | T015, T016, T018 |
| FR-008 | T018, T019 |
| FR-009, FR-010 | T020, T023, T024 |
| FR-011 a FR-013 | T001, T021, T024 |
| FR-014 a FR-016 | T022, T024 |
| FR-017 | T026, T027 |
| FR-018 | T028, T029 |
| FR-019 | T031, T032, T033 |
| FR-020, FR-021 | T034, T035, T036, T037 |
| FR-022 | T007, T016, T019, T024, T029 |
| SC-001 | T038, T046 |
| SC-002 | T009 |
| SC-003 | T021 |
| SC-004 | T018, T022 |
| SC-005 | T040 |
| SC-006 | T028 |

## Dependencias y orden

- La fase 1 bloquea a todas.
- Los locales (fase 2) bloquean al stock, al personal y a la caja.
- El stock por local (fase 3) bloquea la venta y el recojo.
- La caja (fases 5 y 6) bloquea el comprobante, el cierre y el reporte presencial.
- Mismo archivo, sin paralelo: `stores.test.ts`, `pos.test.ts`, `services/pos.ts` y `PosPage.tsx`.
- En paralelo: T001 con T002, y las páginas del panel entre sí.

## Comprobación de cada fase

| Fases | Comando | Resultado esperado |
|---|---|---|
| 1 | `npx vitest run tests/unit/pos.test.ts` | Reglas en verde |
| 2 a 4 y 10 | `npx vitest run tests/api/stores.test.ts` | API de locales en verde |
| 5 a 9 | `npx vitest run tests/api/pos.test.ts` | API de la caja en verde |
| 11 | `npx playwright test pos compra reparaciones` | Ambos temas en verde |
| 12 | `npm run check` | Código de salida 0 |

## Estrategia

Mínimo entregable: fases 1 a 6 (locales, stock, personal, caja y venta). Después, comprobante,
cierre, reporte y recojo, cada uno comprobable por separado.
