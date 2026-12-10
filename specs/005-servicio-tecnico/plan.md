# Implementation Plan: Servicio técnico (R Cube)

**Branch**: `005-servicio-tecnico` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-servicio-tecnico/spec.md`

## Summary

La tienda suma el servicio de reparaciones: el cliente solicita, sigue una línea de tiempo, decide sobre la
cotización, paga y recibe garantía (HU-61, HU-62, HU-63, HU-65, HU-67, HU-68, HU-69), y el taller trabaja
desde el panel con un rol Técnico que solo ve ese módulo (HU-64, HU-66). Se construye sobre el mismo Worker,
la misma SPA y la misma base: cinco rutas nuevas de cliente, un sub-router `/api/workshop` para el personal,
una migración con cinco tablas y reglas puras en `src/shared/repair.ts` que comparten servidor y web. No
agrega dependencias. Ver [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 estricto; Node 24 LTS en CI.

**Primary Dependencies**: las ya instaladas (Hono 4.13, Better Auth 1.7, Drizzle 0.45 con postgres.js, React
19, React Router 8, TanStack Query 5, React Hook Form 7, Zod 4, Tailwind 4, radix-ui). Ninguna nueva.

**Storage**: PostgreSQL con la migración versionada `0005_servicio_tecnico.sql`: tablas `store`, `repair`,
`repair_part`, `repair_event` y `correlative`, columna `diagnosis_fee_cents` en
`store_settings`, `repair_id` en `stock_movement` y avisos que pueden apuntar a un pedido o a una reparación.

**Testing**: Vitest (reglas puras en Node y rutas en `workerd` contra PostgreSQL) y Playwright (recorrido del
cliente y del técnico, accesibilidad y ancho de 320 px).

**Target Platform**: Cloudflare Workers con Hyperdrive; sin módulos nativos ni archivos locales.

**Project Type**: aplicación web (SPA React y API Hono en un solo Worker), ya existente.

**Performance Goals**: consulta pública en menos de 2 s (SC-002); listas del taller paginadas de 20 en 20 en
el servidor; las páginas nuevas se cargan bajo demanda.

**Constraints**: montos en céntimos enteros; precios de repuestos y diagnóstico congelados al cotizar; stock
nunca negativo; garantía calculada con la fecha de Lima; la consulta sin sesión no revela datos personales.

**Scale/Scope**: 9 historias (HU-61 a HU-69), 5 tablas nuevas, unas 16 rutas, 6 pantallas nuevas, 1 rol nuevo.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. Simplicidad | Sin dependencias; los estados son una tabla de transiciones en un módulo puro; los avisos reutilizan HU-53 | Cumple |
| II. Idioma y mercado | Textos en español de Perú; `formatPEN`; DNI de 8 dígitos; fechas en hora de Lima | Cumple |
| III. Cero alcance fantasma | Cada tabla, ruta y pantalla se rastrea a HU-61 a HU-69, ya escritas en `docs/requisitos/` | Cumple |
| IV. Verificable sin código | `quickstart.md` recorre las 9 historias con cuentas de demostración | Cumple |
| V. Datos y pagos con respeto | Pago de prueba existente; solo 4 dígitos; ningún secreto nuevo salvo la contraseña de demostración del técnico, en `.env` | Cumple |
| VI. Pruebas primero | Prueba unitaria de transiciones y montos y pruebas de API antes de cada ruta | Cumple |
| VII. Integridad de datos | Cambio de estado con `UPDATE` condicional; repuestos y evento en la misma transacción; correlativo sin saltos con la tabla `correlative` | Cumple |
| VIII. Publicable en Cloudflare | Solo consultas SQL; el límite de intentos usa la tabla `rate_limit` | Cumple |
| IX. Experiencia cuidada | Carga, vacío y error en cada pantalla; confirmación antes de aprobar, rechazar, entregar | Cumple |
| X. Tema claro y oscuro | Mismos tokens; los estados usan los colores semánticos ya verificados | Cumple |
| XI. Trazabilidad | Pruebas y tareas con HU-xx | Cumple |
| XII. Datos personales | El DNI solo se pide para identificar al dueño; la consulta pública no lo devuelve ni se escribe en la URL | Cumple |
| XIII. Documentos y evidencia | spec, plan y tareas sobre 200 líneas; capturas de cada comando | Cumple |

Re-check tras la Fase 1: sin violaciones; Complexity Tracking vacío.

## Project Structure

### Documentation (this feature)

```text
specs/005-servicio-tecnico/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── shared/
│   ├── repair.ts              # estados, transiciones, montos, garantía y textos de avisos
│   ├── schemas.ts             # + repairRequestSchema, quoteSchema, lookupSchema
│   └── types.ts               # + tipos de reparación y avisos con destino
├── db/
│   ├── schema.ts              # + store, repair, repair_part, repair_event, correlative
│   ├── seed-data.ts           # + seedWorkshop: 3 locales, 1 técnico y 3 reparaciones
│   └── seed-workshop.ts       # carga que solo agrega (npm run db:seed:servicio)
├── worker/
│   ├── middleware.ts          # + requireStaff(roles)
│   ├── services/
│   │   ├── repairs.ts         # crear, cambiar estado, cotizar, decidir, cobrar, entregar
│   │   ├── notifications.ts   # + notifyRepairStatus()
│   │   ├── stock.ts           # + origen reparacion
│   │   └── rate-limit.ts      # límite de la consulta pública
│   └── routes/
│       ├── repairs.ts         # cliente y consulta pública
│       ├── workshop.ts        # taller (técnico y administrador)
│       ├── notifications.ts   # + destino pedido o reparación
│       └── admin/settings.ts  # + costo del diagnóstico
└── web/
    ├── components/repair/     # RepairTimeline, RepairQuote, RepairStatusBadge
    ├── components/            # NotificationItem, Header y Layout enlazan el servicio
    ├── pages/                 # RepairService, RepairLookup, MyRepairs, RepairDetail
    └── admin/pages/           # Repairs, RepairDetail

drizzle/0005_servicio_tecnico.sql
tests/unit/repair.test.ts
tests/api/repairs.test.ts, repairs-lookup.test.ts, workshop.test.ts, repairs-payment.test.ts, seed.test.ts
e2e/reparaciones.spec.ts
```

**Structure Decision**: el taller vive en un sub-router propio (`/api/workshop`) y no dentro de `/api/admin`,
porque el sub-router del panel exige rol de administrador para todas sus rutas y el técnico debe entrar solo a
reparaciones.

## Decisiones de diseño

### Máquina de estados

| Desde | Hacia | Quién | Condición |
|---|---|---|---|
| Solicitada | Recibida | personal | el equipo llegó al local |
| Solicitada | Rechazada | personal | el local no acepta el equipo; fin |
| Recibida | En diagnóstico | personal | ninguna |
| En diagnóstico | Cotizada | personal | solo al guardar la cotización |
| Cotizada | Aprobada | cliente dueño | confirmación |
| Cotizada | Rechazada | cliente dueño | confirmación |
| Aprobada | En reparación | personal | stock suficiente de cada repuesto |
| En reparación | Lista para recoger | personal | ninguna |
| Rechazada | Lista para recoger | personal | solo si hubo cotización |
| Lista para recoger | Entregada | personal | monto pendiente igual a cero |

Todo cambio se ejecuta como `UPDATE repair SET status = ... WHERE id = ... AND status = <estado esperado>`; si
no afecta filas se responde 409 con el estado actual (FR-009).

### Montos

- `parts_cents` es la suma de precio por cantidad de cada repuesto; `labor_cents` la ingresa el técnico.
- `total_cents = parts_cents + labor_cents`.
- La cotización se muestra como repuestos, mano de obra, diagnóstico, descuento del diagnóstico y total, de
  modo que el cliente ve que el diagnóstico no se cobra aparte si aprueba.
- Monto a pagar: el total si se aprobó; `diagnosis_fee_cents` si se rechazó la cotización; cero antes de decidir
  y cero si el local no aceptó el equipo (no hubo cotización).

### Pago

Se reutiliza `simulateCard` (HU-16). El cobro se registra con
`UPDATE repair SET paid_at = now() ... WHERE id = ... AND paid_at IS NULL AND status = 'ready'`, de modo que dos
cobros simultáneos dejan un solo pago.

### Consulta sin sesión

`POST /api/repairs/lookup` con `{ code, document }`. El documento se compara con el DNI de la reparación o con
el correo de la cuenta. La respuesta omite nombre, correo, DNI y teléfono. Se limita a 10 intentos por minuto
por IP (`cf-connecting-ip`). Es `POST` para que el DNI no quede en direcciones ni registros.

### Avisos

La tabla `notification` pasa a tener pedido o reparación, nunca ambos (`CHECK`). La campana y la página de
avisos enlazan a `/pedidos/:number` o a `/reparaciones/:code` según el caso.

### Rol Técnico

`user.role` admite `tecnico`. `requireStaff(["tecnico", "administrador"])` protege el taller; `requireAdmin`
sigue protegiendo el resto del panel; `requireCustomer` sigue impidiendo que el personal compre. El menú del
panel muestra al técnico solo «Reparaciones».

## Rutas

| Método y ruta | Quién | Historia |
|---|---|---|
| `GET /api/repairs/options` | público | HU-61 |
| `POST /api/repairs` | cliente | HU-61 |
| `GET /api/repairs` | cliente | HU-62 |
| `GET /api/repairs/:code` | cliente dueño | HU-62, HU-63, HU-68 |
| `POST /api/repairs/lookup` | público | HU-62 |
| `POST /api/repairs/:code/decision` | cliente dueño | HU-65 |
| `POST /api/repairs/:code/pay` | cliente dueño | HU-67 |
| `GET /api/workshop/repairs` | personal | HU-66 |
| `GET /api/workshop/repairs/:code` | personal | HU-66, HU-63 |
| `GET /api/workshop/options` | personal | HU-66, HU-64 |
| `PUT /api/workshop/repairs/:code/technician` | personal | HU-66 |
| `POST /api/workshop/repairs/:code/status` | personal | HU-63, HU-69 |
| `PUT /api/workshop/repairs/:code/quote` | personal | HU-64 |
| `POST /api/workshop/repairs/:code/collect` | personal | HU-67 |
| `PATCH /api/admin/settings` | administrador | HU-64 |

## Riesgos y mitigaciones

| Riesgo | Efecto | Mitigación | Prueba |
|---|---|---|---|
| Alguien adivina códigos correlativos | ver reparaciones ajenas | segundo dato obligatorio, mismo mensaje y límite de intentos | `repairs-lookup.test.ts` |
| Un técnico entra al resto del panel | fuga de datos de clientes y ventas | `requireAdmin` sin cambios y prueba por ruta | `workshop.test.ts` |
| Stock consumido dos veces | inventario falso | el consumo ocurre solo en la transición a En reparación, que es condicional | `workshop.test.ts` |
| Migración rompe avisos existentes | campana con errores en producción | columnas nuevas opcionales y compatibles con el Worker anterior | `notifications.test.ts` |
| Rol nuevo tratado como cliente | el técnico compra o ve páginas de cliente | `requireCustomer` exige rol `cliente` | `workshop.test.ts` |
| El costo del diagnóstico cambia | cotizaciones antiguas alteradas | el monto se copia en la reparación al cotizar | `workshop.test.ts` |

## Estrategia de pruebas

| Archivo | Nivel | Qué comprueba |
|---|---|---|
| `tests/unit/repair.test.ts` | unitaria | transiciones válidas e inválidas, montos, garantía, textos |
| `tests/api/repairs.test.ts` | API | solicitud, validación, listado propio, decisión (HU-61, HU-62, HU-65) |
| `tests/api/repairs-lookup.test.ts` | API | consulta pública y límite (HU-62) |
| `tests/api/workshop.test.ts` | API | acceso, filtros, asignación, cotización, estados, stock, avisos (HU-63, HU-64, HU-66, HU-69) |
| `tests/api/repairs-payment.test.ts` | API | pago, cobro en local, entrega y garantía (HU-67, HU-68) |
| `tests/api/seed.test.ts` | API | la carga del taller agrega sin borrar y no duplica |
| `e2e/reparaciones.spec.ts` | extremo a extremo | recorrido completo de cliente y técnico |
| `e2e/accesibilidad.spec.ts` | extremo a extremo | pantallas nuevas en ambos temas |
| `e2e/responsivo.spec.ts` | extremo a extremo | sin desplazamiento lateral a 320 px |

## Presupuesto de rendimiento y accesibilidad

| Medida | Límite | Control |
|---|---|---|
| Consulta pública | menos de 2 s | una consulta por código indexado y dos de detalle |
| Lista del taller | 20 por página | paginación en el servidor |
| Paquete inicial | sin crecer por el taller | `React.lazy` en todas las páginas nuevas |
| Contraste | 4,5:1 y 3:1 | `npm run contrast` y axe |
| Áreas táctiles | 44 px | componentes `Button` existentes |

## Despliegue

1. Respaldo de la base de producción con `pg_dump` y del repositorio con `git bundle`.
2. `npm run db:migrate` contra Neon: la migración solo agrega tablas y columnas opcionales o con valor por
   defecto, así que el Worker publicado sigue funcionando mientras tanto.
3. `npm run deploy`.
4. `npm run db:seed:servicio` con la contraseña del personal en el entorno: agrega locales, técnico y
   reparaciones sin borrar nada (nunca `db:seed` en producción, porque vacía la base).
5. Comprobación de `/api/health`, la portada y `/servicio-tecnico`.

## Complexity Tracking

Sin violaciones de la constitución.
