# Implementation Plan: Pasarela de pago de prueba (R Cube)

**Branch**: `006-pasarela-pago` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-pasarela-pago/spec.md`

## Summary

Reemplazar la tarjeta de prueba del checkout y de la reparación (HU-16, HU-67) por un diálogo
«Pago seguro» que reconoce la marca (HU-70), ofrece cuotas (HU-71), decide el resultado por el
nombre del titular (HU-72), solo acepta tarjetas publicadas (HU-73), verifica con un código
(HU-74), ofrece Yape (HU-75) y deja comprobante (HU-76).

El pago ocurre en dos pasos: primero la pasarela valida la tarjeta y abre una verificación;
después el checkout o la reparación la confirma con su código dentro de su propia transacción.

## Technical Context

**Language/Version**: TypeScript en modo estricto; Node 24 para herramientas.

**Primary Dependencies**: React y Vite, Tailwind CSS, Radix (diálogo ya presente), TanStack
Query, Hono, Zod, Drizzle ORM y postgres.js. Sin dependencias nuevas.

**Storage**: PostgreSQL (Neon en producción, a través de Hyperdrive; Docker en local).

**Testing**: Vitest (unitarias en Node y API en el entorno de Workers) y Playwright en móvil
claro y escritorio oscuro.

**Target Platform**: un Worker de Cloudflare que sirve la web y la API.

**Project Type**: aplicación web con API en el mismo repositorio.

**Performance Goals**: cada paso de la pasarela responde en menos de 2 segundos en condiciones
normales; el flujo completo, en menos de 1 minuto (SC-001).

**Constraints**: dinero en céntimos enteros; el servidor calcula totales; nada sensible de la
tarjeta se guarda; interfaz en español y código en inglés.

**Scale/Scope**: 4 tarjetas de prueba, 7 resultados, 2 puntos de uso (checkout y reparación).

## Constitution Check

| Principio | Cómo se cumple |
|---|---|
| I. Simplicidad | Una tabla nueva, tres columnas en dos tablas y un componente; sin dependencias |
| II. Idioma y mercado | Textos en español de Perú, soles, DNI, CE y RUC |
| III. Cero alcance fantasma | Solo HU-70 a HU-76 y el reemplazo en HU-16 y HU-67 |
| IV. Verificable sin saber programar | La ayuda del diálogo publica tarjetas y nombres de resultado |
| V. Datos y pagos con respeto | Solo marca y 4 dígitos; tarjetas publicadas; aviso de modo de prueba |
| VI. Pruebas primero | Unitarias antes del código; las de API, después (ver «Desviaciones») |
| VII. Integridad de datos | Una transacción para pedido, pago, stock, cupón, número y verificación |
| VIII. Publicable en Cloudflare | Mismo Worker; una migración; sin servicios nuevos |
| IX. Experiencia cuidada | Errores por campo, foco al primer error, botones con estado de espera |
| X. Claro y oscuro | Colores por variables; e2e en ambos temas |
| XI. Trazabilidad | Cada tarea y prueba nombra su HU |
| XII. Datos personales | El documento, el nombre del titular y el celular no se guardan |
| XIII. Documentos y evidencia | Spec, plan y tareas de más de 200 líneas; captura de cada comando |

**Puerta 6 (extremo a extremo)**: por decisión del responsable del proyecto, antes de fusionar
esta feature se ejecutan sus pruebas de navegador y la batería completa corre al integrar las
features pendientes, además de la ejecución automática en cada subida a `main`.

## Project Structure

### Documentation (this feature)

```text
specs/006-pasarela-pago/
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
src/shared/gateway.ts                    marcas, tarjetas, cuotas, titulares, validación y comprobante
src/shared/types.ts                      pago de pedido y de reparación con comprobante
src/worker/services/gateway.ts           interfaz PaymentGateway y pasarela de prueba
src/worker/services/payment-intents.ts   crear, verificar y consumir la verificación
src/worker/services/correlative.ts       número de operación
src/worker/services/orders.ts            cobro dentro de la transacción del pedido
src/worker/services/repairs.ts           cobro dentro de la transacción de la reparación
src/worker/routes/payments.ts            POST /api/payments/card
src/worker/routes/checkout.ts            pago con verificación y Yape de la pasarela
src/worker/routes/repairs.ts             pago de la reparación
src/worker/index.ts                      registro de la ruta de pagos
src/web/components/SecurePayment.tsx     diálogo «Pago seguro»
src/web/components/ui/misc.tsx           el diálogo se desplaza si no cabe
src/web/pages/                           Checkout, RepairDetail, Confirmation, OrderDetail, Receipt
src/web/admin/pages/                     OrderDetail y RepairDetail con el comprobante
src/db/schema.ts, seed-data.ts           tabla, columnas y contador
drizzle/0007_pasarela_pago.sql           migración
tests/unit/gateway.test.ts
tests/api/gateway.test.ts
e2e/pasarela.spec.ts
```

Se retiran `src/worker/services/payments.ts` y `tests/unit/payments.test.ts`.

## Decisiones de diseño

### Flujo en dos pasos

```text
Cliente              POST /api/payments/card        POST /checkout/orders o /repairs/:code/pay
  │ tarjeta ───────▶ valida y autoriza
  │ ◀─ intentId      guarda la verificación
  │ código ───────────────────────────────────────▶ comprueba, cobra y consume
  │ ◀────────────────────────────────────────────── pedido o reparación con comprobante
```

El primer paso no mueve stock ni dinero. Alternativa descartada: crear el pedido pendiente
antes de verificar, que reservaría stock para pagos que nunca ocurren y obligaría a limpiarlos.

### Dónde vive la verificación

En una tabla del servidor. Alternativa descartada: un token firmado que viaja al navegador, que
no permite contar intentos ni impedir que se use dos veces.

### Estados de la verificación

| Desde | Hacia | Cuándo |
|---|---|---|
| (nueva) | abierta | La pasarela autoriza la tarjeta |
| abierta | abierta | Código incorrecto con intentos disponibles |
| abierta | cancelada | Tercer código incorrecto |
| abierta | usada | Pago registrado, o rechazo por titular |

El vencimiento no cambia el estado: se compara la fecha al usarla.

### Orden de la transacción del pedido

1. Consumir la verificación (`UPDATE` condicionado a estado abierta).
2. Descontar stock de cada línea en orden estable.
3. Canjear el cupón.
4. Tomar el número de pedido.
5. Insertar pedido, líneas, pago con número de operación, evento y movimientos.
6. Vaciar el carrito.

Si cualquier paso falla, todo se revierte, incluida la verificación y los contadores. Dos envíos
simultáneos compiten en el paso 1: solo uno actualiza la fila.

### Comprobaciones antes de la transacción

El checkout valida carrito, entrega y total esperado antes de tocar la verificación. El código se
compara fuera de la transacción para que el conteo de intentos fallidos quede guardado aunque no
haya cobro.

### Pasarela intercambiable

`PaymentGateway.authorize(formulario)` devuelve marca, 4 dígitos, cuotas y resultado codificado.
Un proveedor real se conecta implementando esa interfaz; el pedido y la reparación no cambian.
Alternativa descartada: dejar las reglas dentro de la ruta del checkout, que obligaría a
duplicarlas en la reparación.

### Número de operación

Sale de la tabla de correlativos, con la fila bloqueada hasta el final de la transacción.
Alternativa descartada: una secuencia de PostgreSQL, que no devuelve el número si algo falla.

### Yape de la pasarela

Usa el método `yape_plin` ya existente: el celular activa la validación de 6 dígitos y no se
guarda. Así la confirmación del administrador (HU-36), el rechazo (RN-13) y el vencimiento
(RN-12) funcionan sin cambios. Alternativa descartada: un método de pago nuevo, que tocaría
filtros, exportación y configuración.

### Interfaz

- El diálogo se monta solo al abrirse, por lo que cada intento empieza limpio.
- Queda fuera del formulario del checkout para que su envío no dispare el del pedido.
- Los errores de la verificación y de la tarjeta se resuelven dentro del diálogo; los del pedido
  (stock, precio, cupón) los resuelve la página.
- Mientras se procesa, el botón se deshabilita y el diálogo no se cierra.
- Las opciones de cuotas se recalculan con el número escrito; una cuota que deja de ser válida
  vuelve a 1.

### Comprobante

Una sola función arma el texto «Visa •••• 6176 · 3 cuotas · Operación OP-000001 · fecha» con la
zona horaria de Lima; las seis vistas la usan. Los pagos antiguos sin marca muestran «terminada
en».

## Rutas

| Método y ruta | Rol | Hace |
|---|---|---|
| `POST /api/payments/card` | cliente | Valida la tarjeta y abre la verificación |
| `POST /api/checkout/orders` | cliente | Crea el pedido; con tarjeta exige verificación y código |
| `POST /api/repairs/:code/pay` | cliente dueño | Cobra la reparación con verificación y código |

Los cuerpos y errores están en [contracts/api.md](contracts/api.md).

## Seguridad

- Toda entrada se valida con Zod en el servidor y los errores vuelven por campo.
- La verificación se busca por identificador y dueño a la vez; una ajena responde como vencida.
- El código sale de `crypto.getRandomValues`.
- Las rutas exigen rol cliente; un administrador o un visitante reciben 403 o 401.
- Ningún registro del servidor imprime el cuerpo de la petición.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Un doble clic cobra dos veces | Consumo condicional en la transacción y botón deshabilitado |
| La migración y el Worker quedan desfasados | Aplicar la migración y publicar enseguida |
| Alguien escribe una tarjeta real | Solo se aceptan las publicadas y no se guarda el número |
| Las pruebas dependen de la tarjeta antigua | Una utilidad que pasa por la pasarela en API y navegador |
| El diálogo no cabe en un teléfono | Alto máximo con desplazamiento interno y prueba en móvil |
| Un número de operación con huecos | Contador con la fila bloqueada hasta el final |

## Estrategia de pruebas

| HU | Unitarias | API | Navegador |
|---|---|---|---|
| HU-70 | marcas y validación | errores por campo y sesión | errores, marca, teclado y axe |
| HU-71 | opciones y monto por cuota | cuotas rechazadas | selector de 3 cuotas |
| HU-72 | resultado por titular | los 7 casos y su estado | rechazo y aprobado |
| HU-73 | tarjetas publicadas | número no publicado y nada sensible | mensaje de tarjeta de prueba |
| HU-74 | No aplica | intentos, vencida, ajena, doble envío, fallo | código erróneo y cancelar |
| HU-75 | No aplica | validaciones y celular no guardado | pago con Yape |
| HU-76 | texto del medio | datos del comprobante | comprobante en la confirmación |
| HU-67 | No aplica | pago, rechazo, pendiente y concurrencia | recorrido de reparación |

Los datos de las pruebas de API se reinician antes de cada caso.

## Accesibilidad y rendimiento

- Campos con etiqueta y error asociado, foco al primer error y cierre con Escape.
- Marca y estados anunciados sin depender del color.
- Sin imágenes ni librerías nuevas: el paquete de la tienda crece solo por el diálogo.

## Despliegue

1. Respaldo del repositorio y de la base de producción.
2. `npm run db:migrate` (0007) y enseguida `npm run deploy`.
3. Comprobar `/api/health` y un pago de prueba.

La migración solo agrega una tabla, columnas y una fila: el Worker anterior sigue funcionando
durante el intervalo.

## Desviaciones

- El código del servidor se escribió antes de ejecutar sus pruebas de API; las unitarias sí se
  escribieron primero y se vieron fallar.
- La batería completa de navegador se ejecuta al final, como se indica en la comprobación de la
  constitución.

## Complexity Tracking

Sin violaciones que justificar.
