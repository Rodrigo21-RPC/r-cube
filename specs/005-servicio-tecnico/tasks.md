---
description: "Lista de tareas de la feature 005 Servicio técnico"
---

# Tasks: Servicio técnico (R Cube)

**Input**: Documentos de diseño en `specs/005-servicio-tecnico/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Obligatorias por la constitución (principio VI). La prueba va primero y debe fallar antes de
implementar. Cada título de prueba nombra su HU.

**Organization**: Por historia de la spec (US1 a US9). Cada tarea nombra la HU, FR, RN o RNF que cubre.

## Format: `[ID] [P?] [Story] Description`

`[P]` indica que puede hacerse en paralelo con otras de la misma fase porque toca archivos distintos.

## Path Conventions

El mismo paquete de las features 001 a 004: `src/shared`, `src/db`, `src/worker`, `src/web`, `tests/unit`,
`tests/api`, `e2e` y `drizzle`.

---

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Agregar HU-61 a HU-69 a `docs/requisitos/HISTORIAS-DE-USUARIO.md` y la regla RN-15 y los estados de
  una reparación a `docs/requisitos/REQUISITOS.md` (HU-61, principio III)
- [x] T002 Actualizar `tests/unit/traceability.test.ts` a 69 historias contiguas (HU-61 a HU-69, RNF-09)
- [x] T003 [P] Crear `docs/diseno/005-servicio-tecnico/.gitkeep` para las pantallas de referencia (HU-61)
- [x] T004 [P] Documentar la contraseña de demostración del personal (`SEED_STAFF_PASSWORD`) en `.env.example`
  sin valor y definirla en `.github/workflows/ci.yml` (HU-66, RNF-05)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Propósito**: reglas puras, esquemas, tablas, migración, rol, acceso al taller y utilidades de prueba que usan
todas las historias.

### Pruebas primero

- [x] T005 [P] Prueba `tests/unit/repair.test.ts` (debe fallar): las transiciones válidas del plan y las
  inválidas según el rol y la cotización; monto a pagar (total si se aprobó, solo diagnóstico si se rechazó la
  cotización, cero antes de decidir y cero si el local no aceptó el equipo); garantía de 90 días en hora de
  Lima; texto «Tu reparación RS-000001 está …» (HU-63, HU-65, HU-68, HU-69, FR-007, FR-014, FR-017, RN-15)

### Implementación

- [x] T006 `src/shared/repair.ts`: estados `requested`, `received`, `diagnosing`, `quoted`, `approved`,
  `rejected`, `repairing`, `ready`, `delivered`, sus etiquetas, `canMove`, `amountDue`, `warrantyUntil`,
  `repairMessage` y tipos de equipo «celular, laptop, tablet, smartwatch u otro» (HU-63, HU-65, HU-68)
- [x] T007 [P] `src/shared/schemas.ts` y `src/shared/types.ts`: esquemas con mensajes en español y tipos de la
  API; marca y modelo «2 a 60 caracteres», falla «10 a 1 000», accesorios «hasta 300», DNI «8 dígitos»,
  diagnóstico «10 a 1 000», plazo «1 a 60», nota «hasta 300», costo del diagnóstico «entero de 0 a 100 000»
  (HU-61, HU-62, HU-64, FR-002, FR-010, FR-021)
- [x] T008 `src/db/schema.ts`: tablas `store` (nombre, dirección, distrito, horario y teléfono obligatorios,
  un solo local principal), `repair` (código único, `diagnosis` vacío hasta cotizar, `total_cents` igual a
  repuestos más mano de obra, `pay_method` «card o local»), `repair_part` (cantidad «mayor que cero»),
  `repair_event` (`from_status` nulo en la creación), fechas `created_at` y `updated_at`, y `correlative` (`name` clave primaria, `last_value` desde
  0); `diagnosis_fee_cents not null default 3000`; `repair_id` y origen `reparacion` en `stock_movement`; avisos
  con «exactamente un destino»; rol `tecnico` (HU-61, HU-63, HU-64, HU-66, HU-69)
- [x] T009 Generar y revisar `drizzle/0005_servicio_tecnico.sql` (solo agrega; columnas nuevas opcionales o con
  valor por defecto; inserta la fila `repair` de `correlative`) y aplicarla en la base local (HU-61 a HU-69, principio VII)
- [x] T010 `tests/api/helpers.ts`: limpiar las tablas nuevas, reiniciar el correlativo, sembrar un local y
  agregar la ayuda para crear sesiones de técnico (HU-66)
- [x] T011 Prueba `tests/api/workshop.test.ts` (debe fallar): `/api/workshop/options` responde 401 sin sesión y
  403 a un cliente; el técnico recibe 403 en `/api/admin/*`, en el checkout y en las rutas de cliente (HU-66, FR-019)
- [x] T012 `requireStaff(roles)` y rol `tecnico` en `src/worker/middleware.ts`; base de
  `src/worker/routes/workshop.ts` con `GET /options`, montada en `src/worker/index.ts` (HU-66, FR-019)

**Checkpoint**: la prueba unitaria y la de acceso pasan y las pruebas de API existentes siguen en verde.

---

## Phase 3: User Story 1 - Solicitar la reparación (Priority: P1) 🎯 MVP

**Goal**: el cliente envía la solicitud y recibe su código.

**Independent Test**: enviar el formulario y ver `RS-000001`.

### Pruebas primero

- [x] T013 [US1] Prueba `tests/api/repairs.test.ts`: 401 sin sesión, 403 para personal, error por campo, código
  correlativo también con dos solicitudes simultáneas y sin saltos tras un intento fallido, evento inicial y
  estado «Solicitada» (HU-61, FR-001 a FR-003)
- [x] T014 [US1] Prueba `e2e/reparaciones.spec.ts` (debe fallar) con el recorrido completo de cliente y técnico
  del `quickstart.md`, que además comprueba que la consulta sin sesión muestra el estado en menos de 2 segundos
  (HU-61 a HU-69, RNF-08, SC-002)

### Implementación

- [x] T015 [US1] `src/worker/services/repairs.ts`: `createRepair` con el correlativo de la tabla `correlative` y
  el primer evento en la misma transacción (HU-61, FR-003)
- [x] T016 [US1] `src/worker/routes/repairs.ts`: `GET /options` y `POST /`; montar `/repairs` en
  `src/worker/index.ts` (HU-61)
- [x] T017 [US1] Página `src/web/pages/RepairService.tsx` con explicación, formulario con contador, locales y
  acceso para ingresar cuando no hay sesión (HU-61, FR-022, FR-023)
- [x] T018 [US1] Rutas bajo demanda en `src/web/router.tsx` y enlaces «Servicio técnico» en
  `src/web/components/Header.tsx` y `src/web/components/Layout.tsx` (HU-61, FR-022)

**Checkpoint**: un cliente ya puede dejar una solicitud.

---

## Phase 4: User Story 2 - Consultar el estado (Priority: P1)

**Goal**: el cliente ve sus reparaciones y el visitante consulta con dos datos.

**Independent Test**: consultar con el DNI correcto y con uno errado.

### Pruebas primero

- [x] T019 [US2] Prueba `tests/api/repairs-lookup.test.ts`: acierto con DNI y con correo, código en minúsculas o
  con espacios, mismo 404 ante código o dato errado, respuesta sin nombres, correo, DNI ni teléfono, autor de
  cada evento como «Cliente» o «Taller» y 429 tras 10 intentos por minuto (HU-62, FR-005, FR-006, SC-006)
- [x] T020 [US2] Prueba en `tests/api/repairs.test.ts`: lista propia de la más nueva a la más antigua y 404 ante
  la reparación de otro cliente (HU-62, FR-004)

### Implementación

- [x] T021 [US2] `src/worker/services/rate-limit.ts` sobre la tabla `rate_limit` y rutas `GET /`,
  `GET /:code` y `POST /lookup` en `src/worker/routes/repairs.ts` (HU-62)
- [x] T022 [US2] Páginas `src/web/pages/MyRepairs.tsx`, `src/web/pages/RepairDetail.tsx` y
  `src/web/pages/RepairLookup.tsx` con carga, vacío y error; la consulta sin sesión que muestra una cotización
  invita a ingresar para aprobarla o rechazarla (HU-62, HU-65, FR-023)

**Checkpoint**: la solicitud ya se puede seguir con y sin sesión.

---

## Phase 5: User Story 3 - Línea de tiempo (Priority: P1)

**Goal**: cada cambio queda registrado y solo ocurren los válidos.

**Independent Test**: mover una reparación y leer su línea de tiempo.

### Pruebas primero

- [x] T023 [US3] Prueba en `tests/api/workshop.test.ts`: transiciones válidas, 409 `INVALID_TRANSITION`, 409
  `STALE_STATUS` si el estado cambió, rechazo de recepción como estado final y evento con autor, rol y nota
  (HU-63, FR-007 a FR-009, SC-003)

### Implementación

- [x] T024 [US3] `moveRepair` en `src/worker/services/repairs.ts` con `UPDATE` condicional y evento en la misma
  transacción (HU-63, RN-15)
- [x] T025 [US3] Ruta `POST /repairs/:code/status` en `src/worker/routes/workshop.ts` (HU-63)
- [x] T026 [US3] Componentes `src/web/components/repair/RepairTimeline.tsx` y
  `src/web/components/repair/RepairStatusBadge.tsx` con los tokens de color existentes (HU-63)

---

## Phase 6: User Story 4 - Diagnóstico y cotización (Priority: P1)

**Goal**: el técnico cotiza con repuestos y mano de obra.

**Independent Test**: cotizar y comprobar los montos.

### Pruebas primero

- [x] T027 [US4] Prueba en `tests/api/workshop.test.ts`: montos calculados en el servidor, precio y diagnóstico
  congelados, `NOT_ENOUGH_STOCK`, cotización sin repuestos ni mano de obra rechazada, repuesto con variantes
  rechazado, cotización no editable y descuento de stock al pasar a «En reparación» con `NEGATIVE_STOCK` si se
  agotó (HU-64, FR-010 a FR-012, SC-004)
- [x] T028 [US4] Prueba en `tests/api/workshop.test.ts`: el administrador cambia `diagnosisFeeCents`, queda en
  la auditoría y las cotizaciones anteriores no cambian (HU-64, FR-021)

### Implementación

- [x] T029 [US4] `quoteRepair` y consumo de stock con `applyStockChange` (origen `reparacion`) en
  `src/worker/services/repairs.ts` y `src/worker/services/stock.ts` (HU-64, FR-011, FR-012)
- [x] T030 [US4] Ruta `PUT /repairs/:code/quote` y repuestos disponibles en `GET /options` de
  `src/worker/routes/workshop.ts` (HU-64, FR-010)
- [x] T031 [US4] Campo `diagnosisFeeCents` en `src/worker/routes/admin/settings.ts` y en
  `src/web/admin/pages/Settings.tsx` (HU-64, FR-021)
- [x] T032 [US4] Componente `src/web/components/repair/RepairQuote.tsx` con repuestos, mano de obra,
  diagnóstico, descuento y total (HU-64, HU-65)

---

## Phase 7: User Story 5 - Aprobar o rechazar (Priority: P1)

**Goal**: el cliente decide desde su reparación.

**Independent Test**: aprobar una y rechazar otra.

### Pruebas primero

- [x] T033 [US5] Prueba en `tests/api/repairs.test.ts`: solo el dueño decide, solo en «Cotizada», monto según la
  decisión, 409 `STALE_STATUS` y sin aviso por su propia acción (HU-65, HU-69, FR-013, FR-014)

### Implementación

- [x] T034 [US5] Ruta `POST /:code/decision` en `src/worker/routes/repairs.ts` y botones «Aprobar» y
  «Rechazar» con confirmación en `src/web/pages/RepairDetail.tsx` (HU-65, FR-013)

---

## Phase 8: User Story 6 - Panel del taller (Priority: P1)

**Goal**: técnico y administrador gestionan las reparaciones.

**Independent Test**: entrar como técnico, filtrar y asignar una reparación.

### Pruebas primero

- [x] T035 [US6] Prueba en `tests/api/workshop.test.ts`: 403 para cliente en cada ruta del taller, filtros por
  estado, local y técnico, páginas de 20, asignación y que la reparación de un cliente bloqueado se pueda
  seguir atendiendo (HU-66, FR-019, FR-020)

### Implementación

- [x] T036 [US6] Rutas de lista, detalle y asignación en `src/worker/routes/workshop.ts` (HU-66, FR-020)
- [x] T037 [US6] Menú y guardas por rol en `src/web/admin/AdminLayout.tsx` (el técnico solo ve «Reparaciones»;
  las demás páginas muestran «No tienes permiso») (HU-66, FR-019)
- [x] T038 [US6] Páginas `src/web/admin/pages/Repairs.tsx` y `src/web/admin/pages/RepairDetail.tsx` con filtros,
  asignación, acciones válidas y formulario de cotización; confirmación antes de rechazar la recepción y de
  entregar; registrar en `src/web/admin/routes.tsx` (HU-66, HU-63, HU-64)

**Checkpoint**: el ciclo hasta la decisión del cliente funciona de punta a punta.

---

## Phase 9: User Story 7 - Pagar la reparación (Priority: P2)

**Goal**: pago en línea o cobro en el local antes de entregar.

**Independent Test**: pagar con la tarjeta de prueba.

### Pruebas primero

- [x] T039 [US7] Prueba `tests/api/repairs-payment.test.ts`: pago aprobado con 4 dígitos, `CARD_REJECTED`,
  tarjeta inválida con error por campo, `NOTHING_TO_PAY`, pago doble, cobro en el local y `PAYMENT_PENDING` al
  entregar con saldo; diagnóstico de S/ 0.00 sin pago (HU-67, FR-015, FR-016)

### Implementación

- [x] T040 [US7] Rutas `POST /:code/pay` en `src/worker/routes/repairs.ts` y `POST /repairs/:code/collect` en
  `src/worker/routes/workshop.ts` con `UPDATE ... WHERE paid_at IS NULL` (HU-67)
- [x] T041 [US7] Formulario de tarjeta de prueba en `src/web/pages/RepairDetail.tsx` y «Registrar cobro» en
  `src/web/admin/pages/RepairDetail.tsx` (HU-67, FR-015, FR-016)

---

## Phase 10: User Story 8 - Garantía (Priority: P2)

**Goal**: fecha de garantía al entregar.

**Independent Test**: entregar y leer la fecha.

### Pruebas primero

- [x] T042 [US8] Prueba en `tests/api/repairs-payment.test.ts`: garantía 90 días después de la entrega si se
  reparó y ninguna si se devolvió sin reparar (HU-68, FR-017)

### Implementación

- [x] T043 [US8] Fijar `delivered_at` y `warranty_until` al entregar en `src/worker/services/repairs.ts` y
  mostrar «Garantía hasta el» en las dos páginas de detalle (HU-68)

---

## Phase 11: User Story 9 - Avisos (Priority: P2)

**Goal**: el cliente se entera de cada cambio.

**Independent Test**: cambiar un estado y ver la campana.

### Pruebas primero

- [x] T044 [US9] Prueba en `tests/api/workshop.test.ts`: aviso con el código por cada cambio del personal,
  ninguno por acciones del cliente y los avisos de pedidos sin cambios (HU-69, HU-53, FR-018)

### Implementación

- [x] T045 [US9] `notifyRepairStatus` en `src/worker/services/notifications.ts` y destino pedido o reparación en
  `src/worker/routes/notifications.ts` (HU-69)
- [x] T046 [US9] Enlace a `/reparaciones/:code` en `src/web/components/NotificationItem.tsx` y
  `src/web/pages/Notifications.tsx` (HU-69, HU-53)

---

## Phase 12: Polish & Cross-Cutting Concerns

- [x] T047 Prueba en `tests/api/seed.test.ts` y luego `seedWorkshop` en `src/db/seed-data.ts` con 3 locales, 1
  técnico (`tecnico@rcube.pe`) y 3 reparaciones (solicitada, cotizada y entregada con garantía), usada por la
  carga completa y por `src/db/seed-workshop.ts` (`npm run db:seed:servicio`), que solo agrega y no borra nada
  (HU-61, HU-62, HU-66, HU-68)
- [x] T048 [P] Agregar las pantallas nuevas a `e2e/accesibilidad.spec.ts` y `e2e/responsivo.spec.ts` (HU-62,
  HU-66, RNF-02, RNF-03, SC-005)
- [x] T049 Recorrido manual de `quickstart.md` en tema claro y oscuro, correcciones contra la spec y medición
  del tiempo de solicitud en `specs/005-servicio-tecnico/checklists/nfr.md` (HU-61 a HU-69, SC-001)
- [x] T050 `npm run check` y `npm run test:e2e` en verde, con `e2e/reparaciones.spec.ts` incluido (HU-61 a HU-69, RNF-08)
- [x] T051 [P] `README.md`, `specs/README.md` y `DESPLIEGUE.md` con el servicio técnico y la carga que solo
  agrega datos (HU-61, HU-66)
- [x] T052 `npm run trazabilidad` y commit de `docs/requisitos/TRAZABILIDAD.md` (HU-61 a HU-69, RNF-09, principio XI)

---

## Dependencies & Execution Order

### Phase Dependencies

- La fase 1 no depende de nada y la fase 2 depende de ella.
- La fase 2 bloquea todas las historias: sin tablas, reglas ni acceso al taller no hay rutas.
- US1 (fase 3) crea las reparaciones que usan las demás historias.
- US3 (fase 5) va antes de US4 a US9, porque todas cambian estados.
- US4 antes de US5 (no hay qué aprobar sin cotización) y US5 antes de US7 y US8.
- US6 (lista, asignación y pantallas) reúne las rutas de estado y cotización creadas en US3 y US4.
- La fase 12 va al final.

### Orden entre historias

```text
Setup → Foundational → US1 → US2 → US3 → US4 → US5 → US6 → US7 → US8 → US9 → Polish
```

### Dentro de cada historia

1. Escribir la prueba y verla fallar.
2. Servicio en `src/worker/services/`.
3. Ruta en `src/worker/routes/`.
4. Pantalla en `src/web/`.
5. Marcar la tarea y hacer commit citando la HU.

### Parallel Opportunities

- T004, T005 y T007 tocan archivos distintos.
- US1 y US2: las páginas `RepairService.tsx`, `MyRepairs.tsx` y `RepairLookup.tsx` no comparten archivos.
- US4: T031 (configuración) es independiente de T032 (componente de cotización).
- US6: las páginas del panel (T038) no comparten archivos con las de cliente (T022, T034).
- US9: T045 (servidor) y T046 (web) se pueden repartir cuando existe el tipo de aviso de T007.
- Pulido: T048 y T051 son independientes entre sí.

```text
Ejemplo en US2:
  Tarea: "Prueba tests/api/repairs-lookup.test.ts"             (T019)
  Tarea: "Prueba de lista propia en tests/api/repairs.test.ts" (T020)
```

## Implementation Strategy

1. **MVP**: fases 1 a 3; un cliente puede dejar su solicitud y recibe un código.
2. **Taller**: fases 4 a 8; el ciclo llega hasta la decisión del cliente.
3. **Cierre del servicio**: fases 9 a 11; pago, garantía y avisos.
4. **Pulido**: fase 12 con datos de demostración y verificación completa antes de cerrar la rama.

## Criterios de prueba independiente por historia

| Historia | Cómo se comprueba sola |
|---|---|
| US1 (HU-61) | Enviar el formulario y obtener un código |
| US2 (HU-62) | Consultar con el dato correcto y con uno errado |
| US3 (HU-63) | Mover los estados y leer la línea de tiempo |
| US4 (HU-64) | Cotizar y comparar los montos |
| US5 (HU-65) | Aprobar una cotización y rechazar otra |
| US6 (HU-66) | Entrar como técnico, filtrar y asignar |
| US7 (HU-67) | Pagar con la tarjeta de prueba y cobrar en el local |
| US8 (HU-68) | Entregar y leer la fecha de garantía |
| US9 (HU-69) | Cambiar un estado y abrir el aviso |

## Cobertura de requisitos

| Requisito | Tareas |
|---|---|
| FR-001 a FR-003 | T007, T013, T015, T016 |
| FR-004 | T020, T021 |
| FR-005, FR-006 | T019, T021 |
| FR-007 a FR-009 | T005, T006, T023, T024, T025 |
| FR-010, FR-011 | T007, T027, T029, T030 |
| FR-012 | T027, T029 |
| FR-013, FR-014 | T005, T033, T034 |
| FR-015, FR-016 | T039, T040, T041 |
| FR-017 | T005, T042, T043 |
| FR-018 | T044, T045, T046 |
| FR-019, FR-020 | T011, T012, T035, T036, T037, T038 |
| FR-021 | T028, T031 |
| FR-022 | T017, T018 |
| FR-023 | T017, T022, T038, T048 |
| SC-001 | T049 |
| SC-002 | T014 |
| SC-003 | T023 |
| SC-004 | T027 |
| SC-005 | T048 |
| SC-006 | T019 |

## Notes

- Cada tarea se marca al terminarla, con su prueba en verde.
- Un commit por fase o por historia, citando las HU, sin firmas de herramientas.
- Las contraseñas de demostración viven solo en `.env` y en la configuración de la integración continua.
