# Implementation Plan: Locales y punto de venta (R Cube)

**Branch**: `007-locales-pos` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/007-locales-pos/spec.md`

## Summary

Convertir los tres locales de demostración en locales administrables (HU-77), repartir el stock
entre ellos (HU-78), crear cuentas de cajero y técnico (HU-80), sumar un punto de venta con caja,
boleta o factura, tres medios de cobro e impresión (HU-81 a HU-86), un reporte de ventas (HU-87)
y la elección del local de recojo (HU-88).

La decisión central es no reemplazar el stock existente: `product.stock` y
`product_variant.stock` siguen siendo el total y solo se guarda aparte lo que hay en los locales
que no son el principal.

## Technical Context

**Language/Version**: TypeScript en modo estricto; Node 24 para herramientas.

**Primary Dependencies**: React y Vite, Tailwind CSS, Radix, TanStack Query, Hono, Zod, Drizzle
ORM y postgres.js. Una dependencia nueva: `uqr`, generador de códigos QR en SVG sin
dependencias.

**Storage**: PostgreSQL (Neon en producción a través de Hyperdrive; Docker en local).

**Testing**: Vitest (unitarias en Node y API en el entorno de Workers) y Playwright en móvil
claro y escritorio oscuro.

**Target Platform**: un Worker de Cloudflare que sirve la web y la API.

**Project Type**: aplicación web con API en el mismo repositorio.

**Performance Goals**: la búsqueda de la caja y el cobro responden en menos de 2 segundos; una
venta de dos productos, en menos de 1 minuto (SC-001).

**Constraints**: dinero en céntimos enteros; el servidor calcula totales; stock nunca negativo;
venta en una sola transacción; interfaz en español y código en inglés.

**Scale/Scope**: pocos locales (menos de 10), decenas de productos, un cajero por local.

## Constitution Check

| Principio | Cómo se cumple |
|---|---|
| I. Simplicidad | El stock del principal se calcula, no se duplica; una sola dependencia nueva y pequeña |
| II. Idioma y mercado | Boleta y factura peruanas, DNI, RUC, IGV 18 %, soles |
| III. Cero alcance fantasma | Solo HU-77 a HU-88 sin HU-79 |
| IV. Verificable sin saber programar | Cuentas de demostración y comprobante imprimible |
| V. Datos y pagos con respeto | Cobros simulados; comprobante marcado como de prueba |
| VI. Pruebas primero | Unitarias y de API antes de cada servicio |
| VII. Integridad de datos | Venta, número, stock y comprobante en una transacción |
| VIII. Publicable en Cloudflare | Mismo Worker y una migración que solo agrega |
| IX. Experiencia cuidada | Errores por campo, teclado en la caja, estados de espera |
| X. Claro y oscuro | Colores por variables; impresión siempre en claro |
| XI. Trazabilidad | Cada tarea y prueba nombra su HU |
| XII. Datos personales | Del cliente de la caja solo lo que exige el comprobante |
| XIII. Documentos y evidencia | Spec, plan y tareas de más de 200 líneas; capturas por comando |

**Puerta 6 (extremo a extremo)**: como en la 006, antes de fusionar corren las pruebas de
navegador de la feature y la batería completa corre al integrar las features pendientes.

## Project Structure

### Documentation (this feature)

```text
specs/007-locales-pos/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/api.md
├── quickstart.md
├── tasks.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/shared/pos.ts                        RUC, total en letras, medios, esquema de la venta y de la caja
src/worker/services/store-stock.ts       stock por local: consultar, tomar, devolver y ajustar
src/worker/services/pos.ts               abrir y cerrar caja, registrar venta y comprobante
src/worker/services/orders.ts            recojo por local, reparto en envíos y devolución al origen
src/worker/services/repairs.ts           repuestos desde el local de la reparación
src/worker/routes/pos.ts                 /api/pos (cajero y administrador)
src/worker/routes/admin/stores.ts        locales
src/worker/routes/admin/staff.ts         cuentas del personal
src/worker/routes/admin/sales.ts         reporte y CSV
src/worker/routes/admin/stock.ts         stock y ajustes por local
src/worker/routes/checkout.ts            local de recojo
src/worker/routes/catalog.ts             locales donde está disponible
src/web/pos/                             páginas de caja y comprobante
src/web/admin/pages/                     Stores, Staff, Sales y stock por local
src/web/pages/                           Checkout y Product
src/db/schema.ts                         tablas y columnas nuevas
scripts/seed-locales.ts                  datos de demostración que solo agregan
drizzle/0008_locales_pos.sql             migración
tests/unit/pos.test.ts
tests/api/stores.test.ts
tests/api/pos.test.ts
e2e/pos.spec.ts
```

**Structure Decision**: se mantiene la organización por capas del repositorio; la caja tiene su
propia carpeta de páginas porque no comparte diseño con la tienda ni con el panel.

## Decisiones de diseño

### Stock por local sin duplicar el total

| Local | De dónde sale su cantidad |
|---|---|
| No principal | Fila en `store_stock` |
| Principal | Total del producto o variante menos la suma de las filas |

Con esto la suma de los locales es siempre el total (RN-17) sin sincronizar nada, y todo el
código que ya cambiaba el total (alta de productos, variantes, ajustes) sigue entrando al
principal. Alternativa descartada: una fila por cada local y producto, incluido el principal,
que obligaba a tocar cada punto de escritura y a migrar datos, con riesgo de que no cuadren.

### Operaciones de stock

| Operación | Total | Filas de locales |
|---|---|---|
| Envío en línea | baja | si el principal no alcanza, se descuentan los demás en orden |
| Recojo o venta en local no principal | baja | baja la fila de ese local |
| Recojo o venta en el principal | baja | exige que el principal alcance |
| Repuesto de reparación | baja | primero el local de la reparación |
| Ajuste en un local | cambia | cambia la fila; en el principal exige no quedar negativo |
| Cancelación | sube | se devuelve a los locales anotados en el historial |

El historial de stock gana la columna del local. Un local desactivado devuelve al principal.

### Concurrencia

Toda operación bloquea primero la fila del producto o de la variante y después lee y cambia las
filas de los locales, así que dos ventas de la última unidad no pueden pasar a la vez. Las líneas
se procesan en orden estable para no cruzar bloqueos.

### Comprobantes sin huecos

El número sale de la tabla de correlativos con una fila por serie (`doc:B001`), tomada dentro de
la transacción de la venta con `INSERT ... ON CONFLICT DO UPDATE`. Alternativa descartada: una
secuencia, que no devuelve el número si la venta falla.

### Venta repetida

La caja genera un identificador por ticket y la venta lo guarda con restricción única: un segundo
envío devuelve la venta ya registrada. Alternativa descartada: solo deshabilitar el botón, que no
cubre reintentos de red.

### Cuentas del personal

Se reutiliza el hash de contraseñas existente para crear el usuario y su cuenta desde el panel.
El registro público sigue creando solo clientes. Alternativa descartada: invitar por correo, que
no existe en el alcance.

### Código QR

`uqr` genera el SVG en el navegador a partir de los datos del comprobante separados por barras.
Alternativa descartada: escribir un codificador propio, mucho código para algo resuelto.

### Impresión

Una sola página de comprobante con dos formatos elegibles; una hoja de estilos de impresión
oculta el resto y fija el ancho de 80 mm o A4. Alternativa descartada: generar PDF en el
servidor.

### Recojo

El checkout recibe del servidor los locales que tienen todo el carrito y los muestra como
opciones. Al confirmar se vuelve a comprobar bajo bloqueo. El pedido guarda el local y copia su
nombre y dirección, así sobrevive a cambios posteriores.

## Rutas

| Método y ruta | Rol | Hace |
|---|---|---|
| `GET, POST /api/admin/stores`, `PATCH /api/admin/stores/:id` | administrador | Locales |
| `GET, POST /api/admin/staff`, `PATCH /api/admin/staff/:id` | administrador | Personal |
| `GET /api/admin/products/:id/store-stock` | administrador | Stock por local |
| `GET /api/admin/sales`, `GET /api/admin/sales.csv` | administrador | Reporte |
| `GET, POST /api/pos/session`, `POST /api/pos/session/close` | cajero, administrador | Caja |
| `GET /api/pos/products` | cajero, administrador | Búsqueda con stock del local |
| `POST /api/pos/sales`, `GET /api/pos/sales/:id` | cajero, administrador | Venta y comprobante |

Los cuerpos y errores están en [contracts/api.md](contracts/api.md).

## Seguridad

- Cada ruta verifica el rol en el servidor; un cajero no entra al panel ni al taller.
- Un cajero solo ve sus propias ventas; el administrador ve todas.
- El local de la venta sale de la caja abierta, nunca de la petición.
- Los precios salen de la base; el total enviado solo sirve para detectar cambios.
- El CSV escapa las celdas que empiezan con `=`, `+`, `-` o `@`.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Cambiar el stock rompe la tienda existente | Sin filas de locales el comportamiento es el de antes; pruebas actuales intactas |
| Stock del principal negativo | Comprobación bajo bloqueo en cada operación |
| Huecos en las series | Número dentro de la transacción |
| La migración y el Worker quedan desfasados | La migración solo agrega; se publica enseguida |
| Datos de demostración en producción | Script que solo agrega y no repite |
| Poco tiempo para la feature | HU-79 queda fuera y el reporte es una tabla sin gráficos |

## Estrategia de pruebas

| HU | Unitarias | API | Navegador |
|---|---|---|---|
| HU-77 | No aplica | alta, edición, desactivación y rechazos | crear un local |
| HU-78 | No aplica | suma, ajustes, envío con reparto y cancelación | stock por local en el panel |
| HU-80 | No aplica | alta, correo repetido, permisos y bloqueo | crear un cajero e ingresar |
| HU-81 | No aplica | una caja por persona y venta sin caja | abrir caja |
| HU-82 | No aplica | búsqueda, stock, precio cambiado y concurrencia | vender dos productos |
| HU-83 | RUC y reglas de documento | DNI sobre S/ 700, factura y series sin huecos | emitir factura |
| HU-84 | vuelto | tres medios, envío repetido y transacción | cobrar en efectivo |
| HU-85 | total en letras | datos del comprobante | comprobante y axe |
| HU-86 | No aplica | esperado, diferencia y caja cerrada | cerrar caja |
| HU-87 | No aplica | filtros, canales y CSV | reporte |
| HU-88 | No aplica | locales ofrecidos, descuento y rechazo | recojo en otro local |

## Despliegue

1. Respaldo del repositorio y de la base de producción.
2. `npm run db:migrate` (0008) y enseguida `npm run deploy`.
3. `npm run db:seed:locales` una vez, para cajeros, reparto y ventas de ejemplo.
4. Comprobar `/api/health`, el ingreso de un cajero y una venta.

## Complexity Tracking

| Elemento | Por qué se necesita | Alternativa más simple descartada |
|---|---|---|
| Dependencia `uqr` | El comprobante exige un código QR (HU-85) | Mostrar los datos como texto no cumple el criterio |
