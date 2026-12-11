# Tasks: Pasarela de pago de prueba

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/api.md

## Phase 1: Fundamentos

- [X] T001 Pruebas de marca, tarjetas publicadas, documento, cuotas y resultado por titular (HU-70, HU-71, HU-72, HU-73) en `tests/unit/gateway.test.ts`; retirar `tests/unit/payments.test.ts`.
- [X] T002 Implementar `src/shared/gateway.ts` y `src/worker/services/gateway.ts`; retirar `src/worker/services/payments.ts` (HU-70 a HU-73).
- [X] T003 Migración 0007 en `src/db/schema.ts` y `drizzle/0007_pasarela_pago.sql`: `payment_intent` (`attempts` 0 a 3, `status` `open|used|cancelled`, vence a los 10 minutos), columnas `card_brand`, `installments`, `operation_number` y fila `operation` en `correlative` (HU-74, HU-76); datos de demostración y utilidades de prueba.

## Phase 2: US1 y US2, pagar con tarjeta y verificar (P1)

- [X] T004 [US1] Pruebas de API en `tests/api/gateway.test.ts`: aprobado, pendiente, rechazos, tarjeta no publicada, datos no guardados, comprobante y transacción (HU-70, HU-72, HU-73, HU-76).
- [X] T005 [US2] Pruebas de API: código erróneo, tres intentos, vencida, ajena, reutilizada y doble envío (HU-74).
- [X] T006 [US1] Servicio `src/worker/services/payment-intents.ts`, ruta `src/worker/routes/payments.ts` y uso en `src/worker/routes/checkout.ts` y `src/worker/services/orders.ts` (HU-16, HU-72, HU-74, HU-76).
- [X] T007 [US1] Adaptar las pruebas existentes de API al nuevo pago con tarjeta mediante una utilidad en `tests/api/helpers.ts` (HU-16).

## Phase 3: US3 y US5, cuotas y Yape

- [X] T008 [US3] Pruebas de API de cuotas permitidas por tarjeta (HU-71) y de Yape con celular y código de 6 dígitos (HU-75) en `tests/api/gateway.test.ts`.
- [X] T009 [US5] Validación de `phone` y `operationCode` en `src/worker/routes/checkout.ts` (HU-75).

## Phase 4: US4, reparación

- [X] T010 [US4] Pruebas en `tests/api/repairs-payment.test.ts` (HU-67, HU-76).
- [X] T011 [US4] `src/worker/routes/repairs.ts` y `src/worker/services/repairs.ts` con la verificación y el comprobante en una transacción (HU-67, HU-76).

## Phase 5: Interfaz

- [ ] T012 Prueba de navegador `e2e/pasarela.spec.ts`, con teclado y revisión axe del diálogo en ambos temas (SC-005), y adaptación de `e2e/compra.spec.ts`, `e2e/variantes-compra.spec.ts`, `e2e/reparaciones.spec.ts` y `e2e/admin-session.ts` (HU-70 a HU-76).
- [X] T013 Diálogo `src/web/components/SecurePayment.tsx` y su uso en `src/web/pages/Checkout.tsx` y `src/web/pages/RepairDetail.tsx` (HU-70, HU-71, HU-74, HU-75).
- [X] T014 Comprobante en `Confirmation.tsx`, `OrderDetail.tsx`, `Receipt.tsx`, `RepairDetail.tsx` y en el panel (`admin/pages/OrderDetail.tsx`, `admin/pages/RepairDetail.tsx`) (HU-76).

## Phase 6: Cierre

- [X] T015 `specs/README.md`, `README.md`, `DESPLIEGUE.md` y `npm run trazabilidad` (HU-70 a HU-76).
- [ ] T016 `npm run check` y las pruebas de navegador de la feature en verde; recorrido en claro y oscuro (HU-70 a HU-76).

## Cobertura de requisitos

FR-001 y FR-002: T001, T002, T013. FR-003: T001, T004. FR-004: T001, T004. FR-005: T005, T006. FR-006: T008, T013. FR-007: T008, T009. FR-008: T004, T014. FR-009: T010, T011. FR-010: T004, T006. FR-011: T006, T007.

## Dependencias

T001, T002 y T003 antes de todo. US1 y US2 antes de US3, US4 y US5. La interfaz después de la API.

## Estrategia

Mínimo entregable: US1 y US2.
