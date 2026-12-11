# Feature Specification: Pasarela de pago de prueba

**Feature Branch**: `006-pasarela-pago`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "Pasarela de pago de prueba (HU-70 a HU-76): pantalla «Pago seguro» como la de las pasarelas reales, sin su logo; tarjeta con marca reconocida, cuotas, resultado según el nombre del titular, solo tarjetas de prueba, verificación con código de 6 dígitos, Yape dentro de la pasarela y comprobante del pago; sirve para el pedido y para la reparación."

## Diseño de referencia

`docs/diseno/006-pasarela-pago/`. Sin imágenes todavía: se sigue el sistema de diseño de la tienda.

## Clarifications

### Session 2026-12-11

- Q: ¿La pasarela es un método de pago nuevo o reemplaza al método «Tarjeta»? → A: Reemplaza a «Tarjeta», que se muestra como «Pago seguro (tarjeta o Yape)»; Yape o Plin con QR sigue como método aparte.
- Q: ¿En qué momento se crea el pedido? → A: Solo al confirmar el código de verificación con resultado aprobado o pendiente.
- Q: ¿Qué pasa si el pago de una reparación queda pendiente (CONT)? → A: No se registra nada, se informa y el cliente puede reintentar; en reparaciones solo hay tarjeta.
- Q: ¿Quién genera el número de operación? → A: El servidor, como correlativo sin saltos con formato OP-000001.
- Q: ¿Cómo se ven los pagos con tarjeta anteriores, sin cuotas ni número de operación? → A: Como hasta ahora, solo con los 4 últimos dígitos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pagar con tarjeta de prueba y recibir el comprobante (Priority: P1) · HU-70, HU-72, HU-73, HU-76

El cliente elige «Pago seguro (tarjeta o Yape)» en el checkout, escribe la tarjeta, el titular, el vencimiento, el CVV y su documento, y conoce al instante si el pago fue aprobado, quedó pendiente o fue rechazado.

**Why this priority**: sin esto no hay venta con tarjeta.

**Independent Test**: pagar un carrito con la Visa de prueba y titular `APRO` y ver el pedido Pagado con su comprobante.

**Acceptance Scenarios**:

1. **Given** un carrito válido, **When** paga con una tarjeta de prueba y titular `APRO`, **Then** el pedido queda Pagado y muestra número de operación, fecha y hora, medio, cuotas y monto.
2. **Given** un titular `CONT`, **When** paga, **Then** el pedido queda Pendiente de pago y aparece en «Pagos por confirmar».
3. **Given** un titular `OTHE`, `FUND`, `SECU`, `EXPI` o `CALL`, **When** paga, **Then** ve el motivo del rechazo, no se crea pedido y el carrito sigue intacto para reintentar.
4. **Given** un número que no es de prueba, **When** lo envía, **Then** ve «Esta pasarela es de prueba: usa una tarjeta de prueba».
5. **Given** un campo mal escrito, **When** envía, **Then** ve el error junto a ese campo y el foco va al primero.

### User Story 2 - Verificación de seguridad (Priority: P2) · HU-74

**Independent Test**: tras enviar la tarjeta aparece el código de 6 dígitos; con el código correcto se completa; con tres errores se cancela sin cobrar.

**Acceptance Scenarios**:

1. **Given** la tarjeta aceptada, **When** aparece la verificación, **Then** la pantalla de prueba muestra el código y pide escribirlo.
2. **Given** un código incorrecto, **When** lo envía, **Then** ve los intentos que le quedan; al tercero el pago se cancela.
3. **Given** la verificación abierta, **When** pulsa «Cancelar», **Then** vuelve al pago sin cobrar.

### User Story 3 - Cuotas (Priority: P2) · HU-71

**Independent Test**: con crédito Visa o Mastercard se ofrecen 1, 3, 6, 9 y 12 cuotas con su monto; con American Express o débito solo 1.

### User Story 4 - Pagar con la pasarela una reparación (Priority: P2) · HU-67, HU-70, HU-76

**Independent Test**: una reparación Lista para recoger se paga con la pasarela y muestra su comprobante.

### User Story 5 - Yape dentro de la pasarela (Priority: P3) · HU-75

**Independent Test**: con celular de 9 dígitos y código de 6, el pedido queda Pendiente de pago y se confirma en «Pagos por confirmar».

### Edge Cases

- Doble envío o código reutilizado: se crea un solo pedido y un solo cobro.
- La verificación vence a los 10 minutos: hay que volver a escribir la tarjeta.
- El precio, el stock o el cupón cambian entre la tarjeta y el código: no se cobra y se avisa, como en el checkout actual.
- Los pagos con tarjeta anteriores a esta feature no tienen marca, cuotas ni número de operación y se muestran solo con los 4 dígitos.
- Una verificación de otro usuario o de otro pedido no sirve.
- Si falla el registro del pedido, no queda cobro, ni número de operación saltado, ni verificación consumida.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (HU-70): La pantalla «Pago seguro» MUST indicar que está en modo de prueba, pedir número, titular, vencimiento, CVV, tipo (DNI, CE o RUC) y número de documento, y reconocer Visa, Mastercard y American Express con su ícono.
- **FR-002** (HU-70): MUST validar el número con Luhn, el vencimiento futuro, el CVV (3 dígitos; 4 en American Express) y el documento (DNI 8 dígitos, CE 9 a 12, RUC 11), con errores por campo, en la pantalla y en el servidor.
- **FR-003** (HU-73, RN-16): MUST aceptar solo las tarjetas de prueba publicadas en la ayuda de la pasarela; de la tarjeta solo se guardan la marca y los 4 últimos dígitos, y el CVV, el número completo y el documento no se guardan.
- **FR-004** (HU-72, RN-16): El resultado MUST decidirlo el servidor según el nombre del titular: `APRO` aprobado, `CONT` pendiente, `OTHE`, `FUND`, `SECU`, `EXPI` y `CALL` rechazado con mensaje propio; cualquier otro nombre se rechaza e indica la ayuda.
- **FR-005** (HU-74): Antes del resultado MUST pedirse un código de 6 dígitos que la pantalla de prueba muestra; 3 intentos; vence a los 10 minutos; «Cancelar» no cobra.
- **FR-006** (HU-71): MUST ofrecer 1, 3, 6, 9 y 12 cuotas sin intereses con el monto de cada una; American Express y débito solo 1; el servidor rechaza una cuota no permitida.
- **FR-007** (HU-75): La pasarela MUST ofrecer Yape con celular de 9 dígitos y código de 6; el pedido queda Pendiente de pago; el celular se valida y no se guarda, solo el código de operación.
- **FR-008** (HU-76): Cada pago con tarjeta MUST tener un número de operación correlativo y sin saltos (OP-000001), generado por el servidor, y mostrar fecha, hora, medio («Visa •••• 6176»), cuotas y monto en la confirmación, en el pedido del cliente y en el detalle del administrador.
- **FR-009** (HU-67): El pago en línea de una reparación MUST usar la misma pasarela con tarjeta y guardar su comprobante; solo se registra si queda aprobado; un resultado pendiente no registra nada y permite reintentar.
- **FR-010** (principio VII): Pedido, pago, stock, cupón, número de operación y consumo de la verificación MUST ocurrir en una sola transacción.
- **FR-011** (HU-16): El pago con tarjeta anterior (números 4111 y 4000) queda reemplazado por la pasarela; no debe existir otra vía para marcar un pedido como Pagado con tarjeta.

### Key Entities

- **Verificación de pago**: intento de pago con tarjeta pendiente de código: dueño, marca, 4 últimos dígitos, cuotas, resultado que tendrá, código, intentos, vencimiento y estado.
- **Pago**: además de método, estado y monto, marca, cuotas y número de operación.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un cliente paga con tarjeta de prueba, desde «Pago seguro» hasta el comprobante, en menos de 1 minuto.
- **SC-002**: El 100 % de los 7 nombres de titular produce el resultado y el mensaje descritos.
- **SC-003**: En ningún registro guardado aparece un número de tarjeta completo, un CVV ni un documento.
- **SC-004**: Un doble envío produce exactamente un pedido.
- **SC-005**: La pasarela se usa completa con teclado y se lee bien en móvil, en claro y en oscuro.

## Assumptions

- No hay dinero ni pasarela real; la lógica queda separada para poder cambiarla por un proveedor real.
- No se usa el logo ni la marca de ningún proveedor de pagos.
- Los métodos Yape o Plin con QR (HU-17), transferencia (HU-18) y WhatsApp siguen igual.
- Tarjetas de prueba: Visa crédito 4009 1753 3280 6176, Mastercard crédito 5031 7557 3453 0604, American Express 3711 803032 57522 y Visa débito 4002 7686 9439 5619; vencimiento 11/30; CVV 123 (1234 en American Express).
