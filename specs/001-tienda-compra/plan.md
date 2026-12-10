# Implementation Plan: Tienda y compra (R Cube)

**Branch**: `001-tienda-compra` | **Date**: 2026-11-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-tienda-compra/spec.md`

## Summary

Tienda en línea completa para el cliente: catálogo con búsqueda, filtros y orden; detalle; portada;
cuenta; carrito persistente con recálculo en servidor; checkout con 4 métodos de pago simulados y
pedido creado en una sola transacción; Mis pedidos con línea de tiempo y cancelación; vencimiento
automático a las 24 h; tema claro y oscuro. Se construye como una SPA de React servida por un único
Cloudflare Worker que también expone la API Hono, con PostgreSQL (Supabase) vía Hyperdrive y Drizzle.
Ver [research.md](research.md) para cada decisión.

## Technical Context

**Language/Version**: TypeScript 6.0 (estricto), Node 24 LTS para herramientas y CI

**Primary Dependencies**: Hono 4.13, Better Auth 1.7, Drizzle ORM 0.45 + drizzle-kit 0.31, `postgres` (postgres.js) 4,
React 19, React Router 8 (SPA), TanStack Query 5, React Hook Form 7, Zod 4, Zustand 5, Tailwind CSS 4,
shadcn/ui, Vite 7.3 (ver research R1) con `@cloudflare/vite-plugin` 1.69, Wrangler 4.161

**Storage**: PostgreSQL 16 (Supabase en producción, Docker en local y CI) mediante Hyperdrive (caché
desactivada); Cloudflare R2 configurado para la 002; fotos de demostración estáticas

**Testing**: Vitest 4.1 (unitarias en Node; API con `@cloudflare/vitest-plugin` 1.8),
Playwright 1.65 (e2e)

**Target Platform**: Cloudflare Workers (workerd) con static assets y Cron Trigger; navegadores
móviles y de escritorio actuales

**Project Type**: Aplicación web (SPA + API en el mismo Worker)

**Performance Goals**: catálogo visible en < 2,5 s en móvil (SC-003); 1 000 productos y 200 personas
simultáneas (SC-008)

**Constraints**: sin módulos nativos ni sistema de archivos; CPU por petición del plan gratuito de
Workers (10 ms), por eso hash PBKDF2 de WebCrypto; WCAG 2.2 AA en ambos temas; montos en céntimos

**Scale/Scope**: 24 historias activas (HU-01 a HU-25 sin HU-19), unas 14 pantallas, 7 tablas de
dominio más las de Better Auth

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. Simplicidad | Un solo paquete y un solo Worker; sin monorepo, sin colas, sin caché propia; búsqueda con ILIKE | Cumple |
| II. Idioma y mercado | Interfaz en español de Perú; `Intl` es-PE con PEN; IGV incluido (R5) | Cumple |
| III. Cero alcance fantasma | Cada ruta y tabla se rastrea a una HU o RN; R2 solo se declara (lo usa la 002) | Cumple |
| IV. Verificable sin código | quickstart.md recorre cada HU desde la app | Cumple |
| V. Datos y pagos con respeto | Hash PBKDF2; solo últimos 4 dígitos; aviso de simulación; secretos en `.env` y Wrangler; `.env.example` | Cumple |
| VI. Pruebas primero | Reglas puras con prueba unitaria previa; API en workerd; e2e de compra completa; `npm run check` | Cumple |
| VII. Integridad de datos | Transacción con UPDATE condicional de stock (R4); totales en servidor; migraciones drizzle-kit | Cumple |
| VIII. Publicable en Cloudflare | Worker + Hyperdrive + postgres.js con `nodejs_compat`; nada de Express, SQLite ni nativos | Cumple |
| IX. Experiencia cuidada | Componentes de carga, vacío y error comunes; formularios con errores por campo | Cumple |
| X. Tema claro y oscuro | Variables CSS, script en línea sin parpadeo, interruptor de dos estados (R9) | Cumple |
| XI. Trazabilidad | Títulos de prueba y tareas con HU-xx | Cumple |

Re-check tras la Fase 1: sin violaciones; Complexity Tracking vacío.

## Project Structure

### Documentation (this feature)

```text
specs/001-tienda-compra/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
index.html                   # script de tema en línea + raíz de React
public/
├── _headers                 # CSP y cabeceras de seguridad de las páginas
└── img/                     # productos/ (fotos de demostración), generico.svg, logo
src/
├── shared/                  # código puro compartido web/API (sin dependencias de runtime)
│   ├── money.ts             # céntimos, IGV (RN-14), formato S/
│   ├── luhn.ts              # validación de tarjeta (HU-16)
│   ├── order-status.ts      # estados y canTransition (REQUISITOS §5)
│   ├── search.ts            # normalización sin tildes (HU-02)
│   ├── whatsapp.ts          # mensaje y enlace wa.me (HU-20)
│   ├── schemas.ts           # esquemas Zod de entrada (formularios y API)
│   └── types.ts             # tipos de respuesta de la API (research R2b)
├── db/
│   ├── schema.ts            # tablas Drizzle (data-model.md)
│   ├── client.ts            # conexión por petición con postgres.js (Hyperdrive)
│   ├── seed-data.ts         # datos de demostración (runSeed, también usado en pruebas)
│   └── seed.ts              # entrada de npm run db:seed
├── worker/
│   ├── index.ts             # Hono app + export fetch/scheduled
│   ├── auth.ts              # Better Auth (roles, sesión de 7 días)
│   ├── password.ts          # hash PBKDF2 con WebCrypto (research R3)
│   ├── middleware.ts        # sesión, roles, errores, validación, secureHeaders
│   ├── routes/              # auth.ts (bloqueo y mensajes), catalog.ts, account.ts, cart.ts,
│   │                        # checkout.ts, orders.ts
│   ├── services/            # pricing.ts, orders.ts (transacción y cancelación), payments.ts (simulador)
│   └── cron.ts              # vencimiento 24 h (RN-12)
└── web/
    ├── main.tsx, router.tsx, api.ts (apiFetch tipado con @shared/types), auth.ts (sesión)
    ├── theme/               # conmutador de tema (HU-25)
    ├── components/ui/       # shadcn/ui
    ├── components/          # Header, ProductCard, Price, Filters, States, TotalsBox, StatusBadge
    ├── cart/                # useCart (visitante y cuenta), AddToCart (HU-11 a HU-13)
    ├── stores/cart.ts       # Zustand persist (HU-12)
    └── pages/               # Home, Catalog, Product, Cart, Checkout, Confirmation, Login,
                             # Register, Account, Orders, OrderDetail, NotFound
drizzle/                     # migraciones SQL generadas
tests/
├── unit/                    # Vitest Node (reglas puras)
└── api/                     # Vitest con @cloudflare/vitest-plugin (rutas Hono + Postgres de Docker)
e2e/                         # Playwright
scripts/contrast.ts          # verificación de contraste AA de los tokens de tema (HU-25)
docker-compose.yml, wrangler.jsonc, drizzle.config.ts, vite.config.ts, vitest.config.ts,
playwright.config.ts, .env.example, DESPLIEGUE.md, .github/workflows/ci.yml
```

**Structure Decision**: un solo paquete npm con carpetas por capa (`shared`, `db`, `worker`, `web`).
`src/shared` no importa nada de `worker` ni de `web`, lo que permite probar las reglas de negocio en
Node y reutilizarlas en el navegador. Un solo Worker sirve la SPA (static assets con
`not_found_handling: single-page-application`) y la API bajo `/api/*` (`run_worker_first` para
`/api/*`).

## Despliegue (lo ejecuta la sesión de escritorio, aquí solo se deja listo)

- `wrangler.jsonc`: `main: src/worker/index.ts`, `compatibility_flags: ["nodejs_compat"]`, `assets`
  (SPA), binding `HYPERDRIVE` (con `localConnectionString` hacia Docker), binding `FOTOS` (R2),
  `triggers.crons: ["0 * * * *"]`, variable `PUBLIC_URL`.
- Secretos: `BETTER_AUTH_SECRET`; `DATABASE_URL` solo para migraciones y seed desde la PC.
- Scripts: `dev`, `build`, `preview`, `check`, `test`, `test:api`, `test:e2e`, `db:generate`,
  `db:migrate`, `db:seed`, `deploy`.
- DESPLIEGUE.md: crear Hyperdrive **con caché desactivada**, crear el bucket R2, cargar secretos,
  migrar y sembrar Supabase, `npm run deploy` y comprobaciones; nota sobre el límite de CPU del plan
  gratuito.

## Complexity Tracking

Sin violaciones de la constitución.

## Ampliación posterior al cierre (constitución 1.2.0, 2026-12-10)

Este apartado se agrega por la vía de mantenimiento. No cambia el alcance ni lo escrito arriba:
documenta lo que quedó construido, con la evidencia que puede comprobarse en el repositorio.

### Verificación principio por principio con evidencia

| Principio | Evidencia en el repositorio |
|---|---|
| I. Simplicidad | `package.json` único; un Worker en `src/worker/index.ts`; búsqueda con `ILIKE` sobre `product.search_text` |
| II. Idioma y mercado | `src/shared/money.ts` formatea S/ y separa base e IGV; `tests/unit/money.test.ts` |
| III. Cero alcance fantasma | `tests/unit/traceability.test.ts` exige HU contiguas y con prueba |
| IV. Verificable sin código | `quickstart.md` recorre HU-01 a HU-25 con las cuentas de demostración |
| V. Datos y pagos | `src/worker/password.ts` (PBKDF2-SHA256, 100 000 iteraciones); `payment` guarda solo 4 dígitos |
| VI. Pruebas primero | `tests/api/checkout.test.ts`, `auth.test.ts` y `e2e/compra.spec.ts` |
| VII. Integridad | `createOrder` en `src/worker/services/orders.ts`: transacción y `UPDATE` condicional |
| VIII. Cloudflare | `src/db/client.ts` abre una conexión por petición vía Hyperdrive |
| IX. Experiencia | `src/web/components/States.tsx` (carga, vacío, error) y `e2e/responsivo.spec.ts` |
| X. Temas | script en línea de `index.html`, su hash en `public/_headers` y `scripts/contrast.ts` |
| XI. Trazabilidad | `docs/requisitos/TRAZABILIDAD.md` generado por `npm run trazabilidad` |
| XII. Datos personales | perfil editable en `/cuenta`; rutas de pedidos filtradas por el usuario de la sesión |
| XIII. Evidencia | este plan, `spec.md` y `tasks.md` superan las 200 líneas |

### Decisiones técnicas y alternativas descartadas

| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| postgres.js como driver | otro driver de PostgreSQL | funciona en `workerd` con `nodejs_compat` y tiene soporte directo en Drizzle (research R2) |
| Tipos compartidos en `src/shared/types.ts` | inferencia del cliente RPC | tipos explícitos que usan rutas y web, sin acoplar la web al árbol de rutas (R2b) |
| Hash PBKDF2 de WebCrypto | scrypt o bcrypt en JavaScript | el plan gratuito permite 10 ms de CPU por petición (R3) |
| Descuento de stock con `UPDATE` condicional | reserva de stock aparte | una sola sentencia evita vender de más y no hay historia que pida reservas (R4) |
| Montos en céntimos enteros | `numeric` o coma flotante | sin errores de redondeo; el IGV es total menos base (R5) |
| Columna `search_text` normalizada | extensión `unaccent` | no depende de extensiones del proveedor (R6) |
| Carrito del visitante en `localStorage` | carrito anónimo en el servidor | evita filas huérfanas y sesiones falsas (R7) |
| Cron en el mismo Worker | tarea externa programada | no requiere otro servicio ni credenciales (R8) |

### Riesgos y mitigaciones

| Riesgo | Efecto si ocurre | Mitigación | Dónde se comprueba |
|---|---|---|---|
| Dos clientes compran la última unidad | stock negativo | `UPDATE` condicional dentro de la transacción | `tests/api/checkout.test.ts` |
| El precio cambia entre el carrito y el pago | cobro distinto al mostrado | el servidor recalcula y avisa del cambio | `tests/api/cart.test.ts` |
| Fuerza bruta en el ingreso | cuenta comprometida | bloqueo de 15 minutos tras 5 fallos y límite por IP | `tests/api/auth.test.ts` |
| Pedidos impagos retienen stock | productos agotados sin venta | cron horario que cancela a las 24 h | `tests/api/expire.test.ts` |
| El hash supera el límite de CPU | errores 1102 en el ingreso | PBKDF2 nativo; nota en `DESPLIEGUE.md` | registros del Worker |
| Parpadeo de tema al cargar | pantalla clara en tema oscuro | script en línea antes del CSS, permitido por hash en la CSP | `e2e/tema.spec.ts` |

### Estrategia de pruebas con archivos reales

Las reglas puras se prueban en Node; las rutas, dentro del runtime de Workers contra PostgreSQL en Docker; los recorridos, con Playwright en móvil claro y escritorio oscuro.

| Archivo | Nivel | Casos declarados | Qué protege |
|---|---|---|---|
| `tests/unit/money.test.ts` | unitaria | 6 | céntimos, IGV y formato |
| `tests/unit/luhn.test.ts` | unitaria | 4 | número de tarjeta (HU-16) |
| `tests/unit/payments.test.ts` | unitaria | 6 | simulador de tarjeta (HU-16) |
| `tests/unit/order-status.test.ts` | unitaria | 7 | transiciones de estado |
| `tests/unit/search.test.ts` | unitaria | 2 | búsqueda sin tildes (HU-02) |
| `tests/api/auth.test.ts` | API | 15 | registro, ingreso y bloqueo (HU-07, HU-08, HU-10) |
| `tests/api/account.test.ts` | API | 3 | perfil (HU-09) |
| `tests/api/catalog.test.ts` | API | 21 | catálogo, filtros y detalle (HU-01 a HU-05) |
| `tests/api/home.test.ts` | API | 4 | portada (HU-06) |
| `tests/api/cart.test.ts` | API | 9 | carrito (HU-11 a HU-13) |
| `tests/api/checkout.test.ts` | API | 21 | pedido y pagos (HU-14 a HU-21) |
| `tests/api/orders.test.ts` | API | 8 | mis pedidos y cancelación (HU-22 a HU-24) |
| `tests/api/expire.test.ts` | API | 3 | vencimiento a las 24 h (RN-12) |
| `e2e/catalogo.spec.ts` | extremo a extremo | 4 | HU-01 a HU-05 |
| `e2e/compra.spec.ts` | extremo a extremo | 3 | flujo de compra completo |
| `e2e/tema.spec.ts` | extremo a extremo | 3 | tema claro y oscuro (HU-25) |
| **Total de la feature** | | **119** | |

### Presupuesto de rendimiento y accesibilidad

| Medida | Límite | Cómo se controla |
|---|---|---|
| Productos por página | 12 | paginación en `GET /api/catalog/products` |
| Carga del catálogo | menos de 2,5 s en móvil | Lighthouse sobre la web publicada |
| CPU por petición | 10 ms en el plan gratuito | registros del Worker |
| Contraste | 4,5:1 texto y 3:1 bordes | `npm run contrast` |
| Ancho mínimo | 320 px sin desplazamiento lateral | `e2e/responsivo.spec.ts` |

### Despliegue de lo construido

- Producción: un solo Worker `r-cube` con la web y la API, Hyperdrive `r-cube-db` hacia Neon (São
  Paulo) con la caché desactivada, cron horario y registros activados.
- `npm run deploy` compila con `vite build --mode cloudflare`, que usa `wrangler.production.jsonc`;
  `wrangler.jsonc` queda para desarrollo y pruebas.
- El enlace público `https://r-cube-store.pages.dev` es un proyecto de Pages
  (`infra/pages-proxy/`) que reenvía cada petición al Worker por service binding.
- Migraciones `0000_inicial.sql` y `0001_precio_visto_carrito.sql` y datos de demostración con
  `npm run db:migrate` y `npm run db:seed` desde la PC contra Neon.

### Deuda conocida y límites

- El paquete inicial de la web supera los 500 kB sin comprimir (170 kB con gzip); las páginas ya se cargan por ruta.
- La búsqueda usa `ILIKE`; con decenas de miles de productos haría falta un índice de texto.
- No hay recuperación de contraseña porque los correos están fuera del alcance.
