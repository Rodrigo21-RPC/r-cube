# Tasks: Pasarela de pago de prueba (R Cube)

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Prerequisites**: features 001 a 005 en `main`; mantenimiento del correlativo de pedidos aplicado.

**Tests**: obligatorias (principio VI). Cada tarea nombra su HU.

**Formato**: `- [ ] Tnnn [USn] Descripción con ruta (HU-xx)`. Cada tarea indica cómo se comprueba.

## Phase 1: Fundamentos compartidos

**Objetivo**: las reglas de la pasarela y el almacenamiento, de los que dependen todas las historias.

- [X] T001 Pruebas unitarias en `tests/unit/gateway.test.ts` (HU-70, HU-71, HU-72, HU-73, HU-76):
  - marca reconocida para Visa, Mastercard, American Express y número desconocido;
  - validación de número, vencimiento, CVV según marca, titular y documento por tipo;
  - las 4 tarjetas publicadas pasan Luhn y su marca coincide;
  - opciones de cuotas por tarjeta y monto de cada una;
  - resultado de cada uno de los 7 nombres y de un nombre cualquiera;
  - texto del medio de pago.
  - Comprobación: la prueba falla antes de escribir el módulo.
- [X] T002 Retirar `tests/unit/payments.test.ts`, cuyas reglas (4111 y 4000) quedan reemplazadas (HU-16).
- [X] T003 Crear `src/shared/gateway.ts` con tarjetas publicadas, marcas, cuotas, titulares, esquema Zod
  del formulario y texto del comprobante (HU-70 a HU-73, HU-76).
  - Comprobación: `tests/unit/gateway.test.ts` en verde.
- [X] T004 Crear `src/worker/services/gateway.ts` con la interfaz `PaymentGateway` y la pasarela de
  prueba: rechaza números no publicados y cuotas no admitidas (HU-71, HU-73).
- [X] T005 Tabla `payment_intent` en `src/db/schema.ts` (HU-74):
  - `purpose` `order` o `repair`; `installments`; `holder` codificado; `code` de 6 dígitos;
  - `attempts` entre 0 y 3 con restricción en la base;
  - `status` `open`, `used` o `cancelled`; `expires_at`.
- [X] T006 Columnas `card_brand`, `installments` y `operation_number` (único) en `payment` y `repair`
  (HU-76), en `src/db/schema.ts`.
- [X] T007 Migración `drizzle/0007_pasarela_pago.sql` con la fila `operation` en `correlative`; contador en
  cero en `src/db/seed-data.ts` (HU-76).
  - Comprobación: `npm run db:migrate` sobre una base con datos termina sin errores.
- [X] T008 `operationNumber` en `src/worker/services/correlative.ts` con formato `OP-000001` (HU-76).

**Checkpoint**: reglas probadas y base migrada.

## Phase 2: US1, US4 y US5, tarjeta, datos protegidos y verificación (P1)

**Objetivo**: pagar un pedido con la pasarela, con verificación de un solo uso.

**Prueba independiente**: pagar un carrito con la Visa de prueba y ver el pedido Pagado.

### Pruebas de API

- [X] T009 [US1] Sesión obligatoria y errores por campo de `POST /api/payments/card` en
  `tests/api/gateway.test.ts` (HU-70).
- [X] T010 [US4] Número no publicado rechazado sin guardar nada; tras un pago no hay número completo, CVV
  ni documento en la base (HU-73).
- [X] T011 [US5] Código incorrecto con intentos restantes y cancelación al tercero (HU-74).
- [X] T012 [US5] Verificación vencida o de otro cliente; código reutilizado; doble envío simultáneo con un
  solo pedido (HU-74).
- [X] T013 [US5] Fallo al registrar el pago: la verificación sigue abierta y el contador de operaciones no
  avanza (HU-74, HU-76, principio VII).

### Implementación

- [X] T014 [US5] `src/worker/services/payment-intents.ts`: crear con código aleatorio y vencimiento de 10
  minutos, verificar intentos y consumir dentro de la transacción (HU-74).
- [X] T015 [US1] `src/worker/routes/payments.ts` y su registro en `src/worker/index.ts` (HU-70).
- [X] T016 [US1] `src/worker/routes/checkout.ts`: el pago con tarjeta recibe verificación y código y deja
  de aceptar datos de la tarjeta (HU-16, HU-72, HU-74).
- [X] T017 [US1] `src/worker/services/orders.ts`: consumir la verificación al inicio de la transacción y
  guardar marca, cuotas y número de operación (HU-76, principio VII).
- [X] T018 [US1] Utilidad `cardPayment` en `tests/api/helpers.ts` y adaptación de las pruebas de checkout,
  pedidos, panel, avisos, reseñas y comprobante (HU-16).

**Checkpoint**: se puede pagar un pedido por la API solo a través de la pasarela.

## Phase 3: US3, resultado según el titular (P1)

**Objetivo**: los 7 resultados, con su estado de pedido y su mensaje.

- [X] T019 [US3] Pruebas: `APRO` deja Pagado con comprobante; `CONT` deja Pendiente y aparece en «Pagos por
  confirmar»; los 5 rechazos y un nombre cualquiera no crean pedido y conservan el carrito (HU-72).
- [X] T020 [US3] El rechazo gasta la verificación y responde 402 con su motivo; pendiente crea el pedido en
  Pendiente de pago (HU-72).

## Phase 4: US2 y US6, cuotas y Yape (P2 y P3)

**Prueba independiente**: pedir cuotas con cada tarjeta; pagar con Yape y confirmar desde el panel.

- [X] T021 [US2] Pruebas de cuotas rechazadas para American Express, débito y un número de cuotas
  inexistente; 12 cuotas aceptadas con Mastercard (HU-71).
- [X] T022 [US6] Pruebas de Yape: celular y código mal escritos, pedido pendiente y celular no guardado
  (HU-75).
- [X] T023 [US6] `phone` opcional en el pago `yape_plin` de `src/worker/routes/checkout.ts`, con código de 6
  dígitos cuando llega (HU-75).

## Phase 5: US8, pagar la reparación (P2)

**Prueba independiente**: llevar una reparación a Lista para recoger y pagarla.

- [X] T024 [US8] Actualizar `tests/api/repairs-payment.test.ts`: comprobante, rechazo, pendiente, dueño,
  estado, una sola vez y concurrencia con el cobro en el local (HU-67, HU-76).
- [X] T025 [US8] `src/worker/services/repairs.ts`: cobro en una transacción con verificación y número de
  operación (HU-67, principio VII).
- [X] T026 [US5] Prueba: la verificación de un pedido o de otra reparación no sirve para pagar la
  reparación, y al revés no crea pedido (HU-74).
- [X] T027 [US8] `src/worker/routes/repairs.ts`: `POST /:code/pay` recibe verificación y código; pendiente
  responde `CARD_PENDING` sin registrar (HU-67, HU-72).

**Checkpoint**: pedidos y reparaciones usan la misma pasarela.

## Phase 6: Interfaz (US1 a US8)

### Pruebas de navegador

- [X] T028 [US1] `e2e/pasarela.spec.ts`: tarjeta no publicada, marca, 3 cuotas, código erróneo y
  comprobante (HU-70 a HU-74, HU-76).
- [X] T029 [US5] En `e2e/pasarela.spec.ts`: «Cancelar» vuelve al checkout sin cobrar (HU-74).
- [X] T030 [US6] En `e2e/pasarela.spec.ts`: pago con Yape dentro del diálogo (HU-75).
- [X] T031 [US1] En `e2e/pasarela.spec.ts`: revisión axe del diálogo, foco al primer error y cierre con
  Escape, en ambos temas (SC-005, HU-70).
- [X] T032 Adaptar `e2e/compra.spec.ts`, `e2e/variantes-compra.spec.ts`, `e2e/reparaciones.spec.ts` y
  `e2e/admin-session.ts` al nuevo flujo (HU-16, HU-49, HU-67).

### Implementación

- [X] T033 [US1] `src/web/components/SecurePayment.tsx`: formulario, marca, ayuda de tarjetas, errores por
  campo y foco (HU-70, HU-73).
- [X] T034 [US2] Selector de cuotas con el monto de cada una (HU-71).
- [X] T035 [US5] Paso de verificación con código de prueba, intentos y «Cancelar» (HU-74).
- [X] T036 [US6] Pestaña Yape cuando el método está activo (HU-75).
- [X] T037 [US1] `src/web/pages/Checkout.tsx`: «Pago seguro (tarjeta o Yape)», diálogo fuera del
  formulario y errores de stock, precio y cupón (HU-16, HU-70).
- [X] T038 [US8] `src/web/pages/RepairDetail.tsx`: botón «Pagar» con el diálogo (HU-67).
- [X] T039 `src/web/components/ui/misc.tsx`: el diálogo se desplaza si no cabe en pantalla (HU-70).

## Phase 7: US7, comprobante (P1)

- [X] T040 [US7] Tipos de pago con marca, cuotas, número de operación y fecha en `src/shared/types.ts`, y
  datos en `loadOrderDetail` y en la vista de la reparación (HU-76).
- [X] T041 [US7] Comprobante en `Confirmation.tsx`, `OrderDetail.tsx` y `Receipt.tsx` (HU-76).
- [X] T042 [US7] Comprobante en `src/web/admin/pages/OrderDetail.tsx`, `admin/pages/RepairDetail.tsx` y
  `pages/RepairDetail.tsx`, con los pagos antiguos como «terminada en» (HU-76).

## Phase 8: Cierre

- [X] T043 `specs/README.md`, `README.md` y `DESPLIEGUE.md` (HU-70 a HU-76).
- [X] T044 Regenerar `docs/requisitos/TRAZABILIDAD.md` con `npm run trazabilidad` (HU-70 a HU-76).
- [X] T045 Pruebas de navegador de la feature en verde (HU-70 a HU-76).
- [X] T046 `npm run check` en verde: tipos, lint, contraste, unitarias y API (HU-70 a HU-76).
- [X] T047 Recorrido manual de las HU en claro y en oscuro contra la spec (HU-70 a HU-76). Se recorrió en la web
  publicada la apertura del diálogo «Pago seguro» en ambos temas; el resto del flujo lo cubren las pruebas de
  navegador en claro (móvil) y oscuro (escritorio).
- [X] T048 Capturas de las ramas, fusión a `main`, migración en Neon, publicación y comprobación de
  `/api/health` (HU-70 a HU-76).

## Trazabilidad por historia

| HU | Pruebas | Implementación |
|---|---|---|
| HU-16 | T002, T018, T032 | T016, T037 |
| HU-67 | T024, T032 | T025, T027, T038 |
| HU-70 | T001, T009, T028, T031 | T003, T015, T033, T037, T039 |
| HU-71 | T001, T021, T028 | T004, T034 |
| HU-72 | T001, T019, T028 | T020, T027 |
| HU-73 | T001, T010, T028 | T004, T033 |
| HU-74 | T011, T012, T013, T026, T029 | T005, T014, T035 |
| HU-75 | T022, T030 | T023, T036 |
| HU-76 | T001, T013, T019, T024 | T006, T007, T008, T017, T040, T041, T042 |

## Cobertura de requisitos

| Requisito | Tareas |
|---|---|
| FR-001 a FR-004 | T001, T003, T009, T033 |
| FR-005, FR-006 | T004, T021, T034 |
| FR-007 | T019, T020 |
| FR-008, FR-009 | T004, T010 |
| FR-010 a FR-012 | T011, T012, T014, T026, T035 |
| FR-013 | T022, T023, T036 |
| FR-014, FR-015 | T008, T017, T040, T041, T042 |
| FR-016 | T024, T025, T027, T038 |
| FR-017 | T013, T017, T025 |
| FR-018 | T016, T018 |
| SC-001 | T028, T047 |
| SC-002 | T019 |
| SC-003 | T010 |
| SC-004 | T012 |
| SC-005 | T031 |
| SC-006 | T013 |

## Dependencias y orden

- La fase 1 bloquea a todas las demás.
- La fase 2 bloquea a las fases 3, 4 y 5, que comparten la verificación.
- La fase 6 requiere la API; la fase 7 requiere los datos del comprobante.
- La fase 8 requiere todas las anteriores.
- Mismo archivo, sin paralelo: `checkout.ts` (T016, T023), `gateway.test.ts` (T009 a T022) y
  `pasarela.spec.ts` (T028 a T031).

## Comprobación de cada fase

| Fase | Comando | Resultado esperado |
|---|---|---|
| 1 | `npx vitest run tests/unit/gateway.test.ts` | Reglas de la pasarela en verde |
| 2 a 5 | `npx vitest run tests/api/gateway.test.ts tests/api/repairs-payment.test.ts` | API en verde |
| 6 y 7 | `npx playwright test pasarela compra variantes-compra reparaciones` | Ambos temas en verde |
| 8 | `npm run check` | Código de salida 0 |

## Notas de ejecución

- Las pruebas unitarias (T001) se escribieron antes del código y se vieron fallar.
- Las pruebas de API (T009 a T013, T019, T021, T022, T024) se escribieron después del código del
  servidor y pasaron en la primera ejecución: 124 de 124 junto con las pruebas existentes afectadas.
- La Mastercard de prueba empieza en 50; la detección de marca la admite.

## Estrategia

Mínimo entregable: fases 1, 2 y 3 (pagar con tarjeta, verificar y conocer el resultado). Cuotas,
Yape, reparación y comprobante se suman sin romper lo anterior.
