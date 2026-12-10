# Implementation Plan: Administración (R Cube)

**Branch**: `002-administracion` | **Date**: 2026-11-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-administracion/spec.md`

## Summary

Panel de administración en `/admin` protegido por rol: resumen con indicadores y gráfico de 30 días,
productos con fotos en R2, categorías y marcas, stock con historial, pedidos con transiciones válidas y
exportación CSV, confirmación y rechazo de pagos, clientes con bloqueo, configuración de la tienda y
auditoría. Se construye sobre el mismo Worker, la misma base y la misma web de la 001: un sub-router
`/api/admin/*` con `requireAdmin` y un layout `/admin` en la SPA. Ver [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 estricto; Node 24 LTS en CI

**Primary Dependencies**: las de la 001 (Hono 4.13, Better Auth 1.7, Drizzle 0.45 + postgres.js, React 19,
React Router 8, TanStack Query 5, React Hook Form 7, Zod 4, Tailwind 4, shadcn/ui, Vite 7.3). Sin
dependencias nuevas: el gráfico es SVG propio y el CSV se arma con una función propia.

**Storage**: PostgreSQL (2 tablas nuevas y 1 columna nueva) y Cloudflare R2 (binding `FOTOS`)

**Testing**: Vitest (unitarias y API en workerd con R2 emulado) y Playwright (recorrido del panel)

**Target Platform**: Cloudflare Workers; panel pensado para escritorio y tableta, usable en celular

**Project Type**: Aplicación web (misma SPA y mismo Worker)

**Performance Goals**: resumen en < 2 s con los datos de demostración (SC-004); listas paginadas en el
servidor

**Constraints**: fotos ≤ 2 MB validadas por contenido; transacciones para stock, estado y auditoría;
WCAG 2.2 AA en ambos temas

**Scale/Scope**: 17 historias (HU-26 a HU-42), unas 12 pantallas de panel, unas 30 rutas de API

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. Simplicidad | Mismo Worker y SPA; sin librerías nuevas (gráfico SVG, CSV propio) | Cumple |
| II. Idioma y mercado | Panel en español de Perú; montos con `formatPEN`; días en hora de Lima | Cumple |
| III. Cero alcance fantasma | Cada ruta se rastrea a HU-26 a HU-42; dirección de recojo y QR no se editan (HU-41 no lo pide) | Cumple |
| IV. Verificable sin código | quickstart.md recorre las 17 historias | Cumple |
| V. Datos y pagos con respeto | Solo administradores; fotos validadas por contenido; ningún secreto nuevo | Cumple |
| VI. Pruebas primero | Pruebas de API por historia antes de cada ruta; unitarias para CSV, imágenes y stock | Cumple |
| VII. Integridad de datos | Stock + movimiento + auditoría en una transacción; estados con UPDATE condicional; migración versionada | Cumple |
| VIII. Publicable en Cloudflare | R2 por binding, sin dominio público ni módulos nativos | Cumple |
| IX. Experiencia cuidada | Estados de carga, vacío y error; formularios con errores por campo | Cumple |
| X. Tema claro y oscuro | Mismos tokens; el layout del panel incluye el interruptor | Cumple |
| XI. Trazabilidad | Pruebas y tareas con HU-xx | Cumple |

Re-check tras la Fase 1: sin violaciones.

## Project Structure

### Documentation (this feature)

```text
specs/002-administracion/
├── plan.md, research.md, data-model.md, quickstart.md
├── contracts/admin-api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── shared/
│   ├── csv.ts                    # CSV con BOM y escape (HU-37)
│   ├── image-type.ts             # tipo real por bytes iniciales (HU-31)
│   └── admin-types.ts            # tipos de respuesta del panel
├── db/
│   ├── schema.ts                 # + stock_movement, audit_log, product_image.r2_key
│   └── seed-data.ts              # + movimientos iniciales y de los pedidos
├── worker/
│   ├── middleware.ts             # + requireAdmin
│   ├── services/
│   │   ├── stock.ts              # applyStockChange (HU-33)
│   │   ├── audit.ts              # audit() (HU-42)
│   │   ├── orders.ts             # createOrder/cancelOrder registran movimientos
│   │   └── images.ts             # subida, orden y borrado en R2 (HU-31)
│   └── routes/
│       ├── media.ts              # GET /api/media/* desde R2
│       └── admin/                # index.ts (requireAdmin), summary, products, taxonomy, stock,
│                                 # orders, payments, customers, settings, audit
└── web/
    ├── admin/
    │   ├── AdminLayout.tsx       # menú lateral, ingreso y «sin permiso», tema
    │   ├── components/           # SalesChart (SVG), DataTable, Pagination, ConfirmDialog
    │   └── pages/                # Summary, Products, ProductForm, Taxonomy, Orders, OrderDetail,
    │                             # Payments, Customers, CustomerDetail, Settings, Audit, Login
    └── components/Header.tsx     # + enlace «Panel» para administradores
tests/
├── unit/                         # csv, image-type
└── api/admin/                    # una prueba por historia
e2e/admin.spec.ts
drizzle/0002_*.sql
```

**Structure Decision**: el panel vive dentro de la misma SPA (`src/web/admin`) y del mismo Worker
(`src/worker/routes/admin`), con un único `requireAdmin` en el sub-router. Los servicios de la 001 se
reutilizan y se extienden solo donde la 002 lo exige (movimientos de stock).

## Complexity Tracking

Sin violaciones de la constitución.

## Ampliación posterior al cierre (constitución 1.2.0, 2026-12-10)

Este apartado se agrega por la vía de mantenimiento. No cambia el alcance ni lo escrito arriba:
documenta lo que quedó construido, con la evidencia que puede comprobarse en el repositorio.

### Verificación principio por principio con evidencia

| Principio | Evidencia en el repositorio |
|---|---|
| I. Simplicidad | sin dependencias nuevas: `SalesChart.tsx` es SVG propio y `src/shared/csv.ts` arma el CSV |
| II. Idioma y mercado | panel en español; `formatPEN`; agrupación diaria en hora de Lima |
| III. Cero alcance fantasma | cada archivo de `src/worker/routes/admin/` atiende HU-26 a HU-42 |
| IV. Verificable sin código | `quickstart.md` recorre las 17 historias desde `/admin` |
| V. Datos y pagos | `src/shared/image-type.ts` valida el contenido real de la foto subida |
| VI. Pruebas primero | una prueba por historia en `tests/api/admin/` |
| VII. Integridad | `applyStockChange` en `services/stock.ts` registra movimiento en la misma transacción |
| VIII. Cloudflare | fotos por binding `FOTOS`; la ruta `media.ts` las sirve sin dominio público |
| IX. Experiencia | `DataTable`, `Pagination` y `ConfirmDialog` compartidos en `src/web/admin/components/` |
| X. Temas | el panel usa los mismos tokens; `e2e/accesibilidad.spec.ts` revisa sus páginas en ambos |
| XI. Trazabilidad | los títulos de las pruebas citan la HU |
| XII. Datos personales | la lista de clientes exige rol de administrador; la auditoría registra cada acción |
| XIII. Evidencia | plan ampliado por encima de las 200 líneas |

### Decisiones técnicas y alternativas descartadas

| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| Un `requireAdmin` en el sub-router | comprobar el rol ruta por ruta | una ruta nueva no puede quedar abierta por olvido (A1) |
| Subida de fotos a través del Worker | URL prefirmada directa a R2 | menos piezas y sin credenciales S3 (A2) |
| Servicio único para cambiar stock | disparador en la base | el disparador no conoce el autor ni el motivo (A3) |
| Tabla `audit_log` escrita en la misma transacción | registro en los logs del Worker | los logs expiran y no se pueden consultar desde el panel (A4) |
| `expectedStatus` en el cambio de estado | último en escribir gana | dos administradores no se pisan (A5) |
| Gráfico SVG propio | Recharts o Chart.js | unos 100 kB menos en el panel (A6) |
| CSV generado en el servidor con BOM | exportar desde el navegador | respeta los filtros y abre bien en Excel (A7) |
| Bloquear borra las sesiones | esperar a que la sesión venza | el bloqueo surte efecto en el acto (A8) |

### Riesgos y mitigaciones

| Riesgo | Efecto si ocurre | Mitigación | Dónde se comprueba |
|---|---|---|---|
| Un cliente llama una ruta del panel | fuga de datos de otros clientes | 401 sin sesión y 403 con otro rol, sin cuerpo con datos | `tests/api/admin/access.test.ts` |
| Se sube un archivo disfrazado de imagen | contenido peligroso servido desde la tienda | se lee la firma del archivo, no la extensión | `tests/unit/image-type.test.ts` |
| Ajuste de stock que deja negativo | inventario falso | `UPDATE` condicional y error `NEGATIVE_STOCK` | `tests/api/admin/stock.test.ts` |
| Fórmulas inyectadas en el CSV | ejecución al abrir en la hoja de cálculo | escape de celdas en `src/shared/csv.ts` | `tests/unit/csv.test.ts` |
| Dos cambios de estado simultáneos | línea de tiempo incoherente | comparación del estado esperado | `tests/api/admin/orders.test.ts` |
| Producción sin R2 | no se pueden subir fotos nuevas | las fotos del catálogo van como estáticas; se documenta | `DESPLIEGUE.md` |

### Estrategia de pruebas con archivos reales

El panel se prueba sobre todo en la API, con R2 emulado por Miniflare, y con un recorrido de navegador.

| Archivo | Nivel | Casos declarados | Qué protege |
|---|---|---|---|
| `tests/unit/csv.test.ts` | unitaria | 4 | escape y formato del CSV (HU-37) |
| `tests/unit/image-type.test.ts` | unitaria | 2 | tipo real de la imagen (HU-31) |
| `tests/api/admin/access.test.ts` | API | 8 | control de acceso (HU-26) |
| `tests/api/admin/summary.test.ts` | API | 5 | indicadores del resumen (HU-27) |
| `tests/api/admin/products.test.ts` | API | 5 | altas, edición y filtros (HU-28 a HU-30) |
| `tests/api/admin/images.test.ts` | API | 5 | fotos en R2 (HU-31) |
| `tests/api/admin/taxonomy.test.ts` | API | 3 | categorías y marcas (HU-32) |
| `tests/api/admin/stock.test.ts` | API | 4 | ajustes de stock (HU-33) |
| `tests/api/admin/stock-service.test.ts` | API | 3 | servicio de stock |
| `tests/api/admin/orders.test.ts` | API | 8 | pedidos y exportación (HU-34, HU-35, HU-37) |
| `tests/api/admin/payments.test.ts` | API | 5 | confirmar y rechazar pagos (HU-36) |
| `tests/api/admin/customers.test.ts` | API | 4 | clientes y bloqueo (HU-38 a HU-40) |
| `tests/api/admin/settings.test.ts` | API | 3 | configuración (HU-41) |
| `tests/api/admin/audit.test.ts` | API | 3 | consulta de auditoría (HU-42) |
| `tests/api/admin/audit-service.test.ts` | API | 2 | registro de auditoría |
| `e2e/admin.spec.ts` | extremo a extremo | 3 | recorrido del panel |
| **Total de la feature** | | **67** | |

### Presupuesto de rendimiento y accesibilidad

| Medida | Límite | Cómo se controla |
|---|---|---|
| Resumen del panel | menos de 2 s con datos de demostración | consultas agregadas en una sola ruta |
| Listados | paginados en el servidor | pruebas de API de cada lista |
| Foto subida | 2 MB como máximo, JPG, PNG o WebP | validación en `services/images.ts` |
| Paquete del panel | cargado bajo demanda | `React.lazy` en `src/web/admin/routes.tsx` |
| Ancho mínimo | 320 px sin desplazamiento lateral | `e2e/responsivo.spec.ts` incluye las rutas `/admin` |

### Superficie de la API del panel

| Archivo de ruta | Recurso | Historias |
|---|---|---|
| `routes/admin/summary.ts` | indicadores y gráfico | HU-27 |
| `routes/admin/products.ts` | productos y fotos | HU-28 a HU-31 |
| `routes/admin/taxonomy.ts` | categorías y marcas | HU-32 |
| `routes/admin/stock.ts` | ajustes e historial | HU-33 |
| `routes/admin/orders.ts` | lista, detalle, estados y CSV | HU-34, HU-35, HU-37 |
| `routes/admin/payments.ts` | pagos por confirmar | HU-36 |
| `routes/admin/customers.ts` | clientes y bloqueo | HU-38 a HU-40 |
| `routes/admin/settings.ts` | configuración y zonas | HU-41 |
| `routes/admin/audit.ts` | registro de acciones | HU-42 |

### Despliegue de lo construido

- Producción: un solo Worker `r-cube` con la web y la API, Hyperdrive `r-cube-db` hacia Neon (São
  Paulo) con la caché desactivada, cron horario y registros activados.
- `npm run deploy` compila con `vite build --mode cloudflare`, que usa `wrangler.production.jsonc`;
  `wrangler.jsonc` queda para desarrollo y pruebas.
- El enlace público `https://r-cube-store.pages.dev` es un proyecto de Pages
  (`infra/pages-proxy/`) que reenvía cada petición al Worker por service binding.
- Migración `0002_administracion.sql`.
- En producción no hay binding `FOTOS`: activar R2 exige registrar una tarjeta en la cuenta, así que
  la subida de fotos desde el panel queda desactivada y el resto del panel funciona.

### Deuda conocida y límites

- La subida de fotos no está activa en la web publicada mientras no se habilite R2.
- La auditoría es de solo lectura y no tiene exportación; ninguna historia la pide.
- El gráfico de 30 días no permite elegir otro rango; HU-27 fija ese periodo.
