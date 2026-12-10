# Research: Servicio técnico

Decisiones técnicas de la feature 005. Cada una indica la historia que la exige, lo elegido, el porqué y lo
descartado. No queda ningún punto sin resolver.

## R1. Máquina de estados en un módulo puro (HU-63)

- **Decisión**: `src/shared/repair.ts` define los estados, las transiciones permitidas por rol
  (`canMove(from, to, actor, quoted)`), el monto a pagar y la garantía. Servidor y web usan la misma función.
- **Por qué**: se prueba en Node sin base de datos y la web solo ofrece botones que el servidor aceptará.
- **Descartado**: restricciones o disparadores en PostgreSQL (la regla depende del actor y daría mensajes
  poco claros).

## R2. Cambios de estado concurrentes (HU-63)

- **Decisión**: `UPDATE repair SET status = $to WHERE id = $id AND status = $expected`; sin filas, 409
  `STALE_STATUS`. Es el mismo patrón de los pedidos (research A5 de la 002).
- **Descartado**: bloqueo `FOR UPDATE` y revisión posterior (más consultas para el mismo resultado).

## R3. Código de seguimiento (HU-61)

- **Decisión**: tabla `correlative` con una fila por serie; `UPDATE ... SET last_value = last_value + 1
  RETURNING` dentro de la transacción que crea la reparación, y formato `RS-` con 6 cifras.
- **Por qué**: el principio VII exige correlativos sin saltos ni repetidos; la fila queda bloqueada hasta el
  `commit` y, si la transacción falla, el número no se consume. La misma tabla servirá para los comprobantes.
- **Descartado**: una secuencia de PostgreSQL (no devuelve el número si la transacción falla) y códigos aleatorios (HU-61 pide el formato correlativo); la protección de la consulta
  pública está en el segundo dato y el límite de intentos.

## R4. Consulta sin sesión (HU-62, principio XII)

- **Decisión**: `POST /api/repairs/lookup` con código y DNI o correo; respuesta sin datos personales; mismo
  error ante cualquier fallo; límite de 10 por minuto por IP guardado en la tabla `rate_limit`.
- **Descartado**: `GET` con parámetros (el DNI quedaría en registros); Turnstile (llega con la feature 009).

## R5. Repuestos y stock (HU-64)

- **Decisión**: solo productos activos sin variantes; `repair_part` copia nombre y precio; el stock se
  descuenta con `applyStockChange` y origen `reparacion` al pasar a «En reparación», en la misma transacción.
- **Descartado**: reservar al cotizar (el cliente puede no responder y la cotización no vence).

## R6. Pago (HU-67)

- **Decisión**: `simulateCard` de HU-16 y `UPDATE ... WHERE paid_at IS NULL`. El cobro en el local usa la
  misma columna con método `local`.
- **Descartado**: crear un pedido por cada reparación (mezclaría el servicio con las ventas y sus estados).

## R7. Rol Técnico (HU-66)

- **Decisión**: `user.role = 'tecnico'`, `requireStaff(roles)` y sub-router `/api/workshop`.
- **Descartado**: abrir `/api/admin` al técnico y filtrar ruta por ruta (fácil de olvidar en una ruta nueva).

## R8. Avisos (HU-69)

- **Decisión**: `notification.order_id` pasa a opcional, se agregan `repair_id` y `repair_code`, con
  `CHECK` de que haya exactamente un destino.
- **Descartado**: una segunda tabla de avisos (dos campanas o una unión en cada sondeo).

## R9. Locales (HU-61)

- **Decisión**: tabla `store` mínima con datos de demostración; su administración y el stock por local llegan
  con la feature de locales.
- **Descartado**: una lista fija en el código (habría que migrarla después y perder las referencias).

## R10. Garantía (HU-68)

- **Decisión**: columna `warranty_until` de tipo fecha, calculada al entregar como el día de Lima más 90.
- **Descartado**: calcularla al mostrar (cambiaría si cambiara la regla).
