# Feature Specification: Pasarela de pago de prueba (R Cube)

**Feature Branch**: `006-pasarela-pago`

**Created**: 2026-12-11

**Status**: Implementada

**Input**: User description: "Pasarela de pago de prueba (HU-70 a HU-76): pantalla «Pago seguro» como la de las pasarelas reales, sin su logo; tarjeta con marca reconocida, cuotas, resultado según el nombre del titular, solo tarjetas de prueba, verificación con código de 6 dígitos, Yape dentro de la pasarela y comprobante del pago; sirve para el pedido y para la reparación."

## Clarifications

### Session 2026-12-11

- Q: ¿La pasarela es un método de pago nuevo o reemplaza al método «Tarjeta»? → A: Reemplaza a «Tarjeta», que en el checkout se muestra como «Pago seguro (tarjeta o Yape)»; Yape o Plin con QR (HU-17) sigue como método aparte.
- Q: ¿En qué momento se crea el pedido? → A: Solo al confirmar el código de verificación con resultado aprobado o pendiente.
- Q: ¿Qué pasa si el pago de una reparación queda pendiente (CONT)? → A: No se registra nada, se informa y el cliente puede reintentar; en reparaciones solo hay tarjeta.
- Q: ¿Quién genera el número de operación? → A: El servidor, como correlativo sin saltos con formato `OP-000001`.
- Q: ¿Cómo se ven los pagos con tarjeta anteriores, sin cuotas ni número de operación? → A: Como hasta ahora, solo con los 4 últimos dígitos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Escribir la tarjeta en «Pago seguro» (HU-70) (Priority: P1)

El cliente elige «Pago seguro» en el checkout y se abre un diálogo con el total, el aviso de modo de prueba y el formulario de la tarjeta.

**Why this priority**: es la puerta de entrada de todo pago con tarjeta.

**Independent Test**: abrir la pasarela, escribir datos mal y bien, y comprobar los errores por campo y la marca reconocida.

**Acceptance Scenarios**:

1. **Given** un carrito con productos, **When** el cliente elige «Pago seguro» y continúa, **Then** se abre el diálogo con el total a pagar y el texto «Modo de prueba: no se cobra dinero real».
2. **Given** el diálogo abierto, **When** escribe un número que empieza con 4, **Then** se muestra «Visa»; con 50 a 55 o 22 a 27, «Mastercard»; con 34 o 37, «American Express».
3. **Given** un número que no pasa Luhn, **When** envía, **Then** ve «El número de tarjeta no es válido» junto al campo.
4. **Given** una fecha pasada, **When** envía, **Then** ve que la tarjeta está vencida o la fecha no es válida.
5. **Given** una American Express, **When** escribe un CVV de 3 dígitos, **Then** se le piden 4; con las demás marcas, 3.
6. **Given** tipo de documento DNI, CE o RUC, **When** el número no cumple su formato, **Then** ve el error propio de ese tipo.
7. **Given** varios campos con error, **When** envía, **Then** el foco va al primer campo con error.
8. **Given** el diálogo abierto, **When** pulsa Escape, **Then** se cierra sin cobrar y el checkout conserva sus datos.

### User Story 2 - Elegir cuotas (HU-71) (Priority: P2)

El cliente elige en cuántas cuotas paga y ve el monto de cada una.

**Why this priority**: las pasarelas reales lo ofrecen y cambia lo que el cliente decide.

**Independent Test**: comparar las opciones con una tarjeta de crédito, una American Express y una de débito.

**Acceptance Scenarios**:

1. **Given** una Visa o Mastercard de crédito, **When** abre las cuotas, **Then** puede elegir 1, 3, 6, 9 o 12, cada una con su monto sin intereses.
2. **Given** una American Express o la Visa de débito, **When** abre las cuotas, **Then** solo hay 1.
3. **Given** que eligió 12 y luego cambia a una tarjeta que no las admite, **When** envía, **Then** paga en 1 cuota.
4. **Given** una petición manipulada con una cuota no permitida, **When** llega al servidor, **Then** se rechaza con error en el campo de cuotas.

### User Story 3 - Conocer el resultado del pago (HU-72) (Priority: P1)

El nombre del titular decide el resultado, como en los entornos de prueba de las pasarelas.

**Why this priority**: permite demostrar y probar todos los casos sin dinero real.

**Independent Test**: pagar con cada uno de los siete nombres y comprobar estado del pedido y mensaje.

**Acceptance Scenarios**:

1. **Given** titular `APRO`, **When** confirma el código, **Then** el pedido se crea en estado Pagado.
2. **Given** titular `CONT`, **When** confirma, **Then** el pedido se crea Pendiente de pago y aparece en «Pagos por confirmar».
3. **Given** titular `OTHE`, **When** confirma, **Then** ve «El pago fue rechazado» y no hay pedido.
4. **Given** titular `FUND`, `SECU`, `EXPI` o `CALL`, **When** confirma, **Then** ve el motivo propio (fondos, código de seguridad, vencimiento o autorización del banco) y no hay pedido.
5. **Given** un nombre distinto de los siete, **When** confirma, **Then** se rechaza y se le indica que escriba `APRO` para aprobar.
6. **Given** un rechazo, **When** vuelve al formulario, **Then** el carrito, el stock y el cupón siguen intactos y puede intentar otra vez.
7. **Given** el nombre en minúsculas o con espacios alrededor, **When** confirma, **Then** se reconoce igual.

### User Story 4 - Nunca exponer una tarjeta real (HU-73) (Priority: P1)

La pasarela solo acepta las tarjetas publicadas en su ayuda y guarda lo mínimo.

**Why this priority**: es la garantía de que nadie deja datos de una tarjeta verdadera.

**Independent Test**: enviar un número válido no publicado y revisar lo guardado después de un pago.

**Acceptance Scenarios**:

1. **Given** un número que pasa Luhn pero no está publicado, **When** envía, **Then** ve «Esta pasarela es de prueba: usa una tarjeta de prueba» y no se guarda nada.
2. **Given** un pago completado, **When** se revisa la base, **Then** solo hay marca, 4 últimos dígitos, cuotas y resultado; ni número completo, ni CVV, ni documento.
3. **Given** el diálogo, **When** abre «Ayuda: tarjetas de prueba», **Then** ve las cuatro tarjetas, su CVV, el vencimiento y los nombres de resultado.
4. **Given** una petición al checkout con el formato antiguo (número de tarjeta), **When** llega al servidor, **Then** se rechaza por inválida.

### User Story 5 - Verificar antes de cobrar (HU-74) (Priority: P1)

Tras la tarjeta aparece un código de 6 dígitos que la pantalla de prueba muestra.

**Why this priority**: reproduce la verificación de las pasarelas y evita cobros por un envío accidental.

**Independent Test**: equivocarse tres veces; cancelar; usar un código dos veces.

**Acceptance Scenarios**:

1. **Given** una tarjeta aceptada, **When** aparece la verificación, **Then** se ven la marca, los 4 dígitos, el código de prueba y un campo para escribirlo.
2. **Given** un código incorrecto, **When** lo envía, **Then** ve cuántos intentos le quedan (2, luego 1).
3. **Given** el tercer error, **When** lo envía, **Then** la verificación se cancela y vuelve al formulario sin cobrar.
4. **Given** la verificación abierta, **When** pulsa «Cancelar», **Then** vuelve al checkout sin cobrar y el carrito sigue igual.
5. **Given** que pasaron 10 minutos, **When** envía el código correcto, **Then** se le pide escribir la tarjeta otra vez.
6. **Given** un código ya usado, **When** se vuelve a enviar, **Then** no se crea otro pedido ni otro cobro.
7. **Given** la verificación de otro cliente, **When** alguien intenta usarla, **Then** se responde igual que a una vencida.

### User Story 6 - Yape dentro de la pasarela (HU-75) (Priority: P3)

El cliente paga con su celular y el código de aprobación de su app, sin salir del diálogo.

**Why this priority**: Yape es el medio móvil habitual; el pago con QR ya existe como alternativa.

**Independent Test**: pagar con Yape y confirmar el pago desde el panel.

**Acceptance Scenarios**:

1. **Given** el método Yape o Plin activo en la tienda, **When** abre la pasarela, **Then** puede elegir entre «Tarjeta» y «Yape».
2. **Given** el método desactivado, **When** abre la pasarela, **Then** solo ve la tarjeta.
3. **Given** un celular de 9 dígitos que empieza en 9 y un código de 6, **When** confirma, **Then** el pedido queda Pendiente de pago y va a «Pagos por confirmar» (HU-36).
4. **Given** un celular o un código mal escritos, **When** envía, **Then** ve el error junto al campo.
5. **Given** un pago con Yape registrado, **When** se revisa la base, **Then** el celular no está guardado, solo el código de aprobación.

### User Story 7 - Comprobante del pago (HU-76) (Priority: P1)

Cada pago con tarjeta deja un comprobante que ven el cliente y el administrador.

**Why this priority**: es la constancia que permite reclamar o conciliar.

**Independent Test**: pagar en 3 cuotas y revisar confirmación, Mis pedidos, comprobante imprimible y panel.

**Acceptance Scenarios**:

1. **Given** un pago aprobado, **When** llega a la confirmación, **Then** ve medio («Visa •••• 6176»), cuotas, número de operación, fecha y hora, y monto.
2. **Given** ese pedido, **When** lo abre en Mis pedidos o imprime su comprobante, **Then** ve el mismo detalle.
3. **Given** el administrador, **When** abre el pedido, **Then** ve el mismo detalle.
4. **Given** dos pagos seguidos, **When** compara sus números, **Then** son consecutivos.
5. **Given** un pedido que falla a medias, **When** se paga el siguiente, **Then** no falta ningún número.
6. **Given** un pago anterior a esta feature, **When** se muestra, **Then** aparece «terminada en» con sus 4 dígitos.

### User Story 8 - Pagar la reparación en la pasarela (HU-67, HU-70, HU-76) (Priority: P2)

La reparación Lista para recoger se paga con el mismo diálogo.

**Why this priority**: una sola forma de pagar con tarjeta en toda la tienda.

**Independent Test**: llevar una reparación hasta Lista para recoger y pagarla.

**Acceptance Scenarios**:

1. **Given** una reparación Lista para recoger con saldo, **When** el dueño pulsa «Pagar», **Then** se abre «Pago seguro» con ese saldo y sin la opción Yape.
2. **Given** un pago aprobado, **When** termina, **Then** la reparación muestra el comprobante y el personal ya puede entregar.
3. **Given** un resultado pendiente o rechazado, **When** termina, **Then** no se registra nada y se explica el motivo.
4. **Given** un cobro en el local a la vez que el pago en línea, **When** ambos llegan, **Then** solo uno queda registrado.
5. **Given** una reparación ajena, ya pagada o que no está lista, **When** se intenta abrir el pago, **Then** se rechaza.

### Edge Cases

- Doble envío del código: se crea un solo pedido y un solo cobro.
- El precio, el stock o el cupón cambian entre la tarjeta y el código: no se cobra, el diálogo se cierra y el checkout explica el cambio.
- El stock se agota mientras se verifica: se vuelve al carrito con el aviso.
- Falla el registro del pedido: no queda cobro, ni número de operación gastado, ni verificación consumida.
- La verificación de un pedido no sirve para una reparación, ni al revés.
- La verificación de una reparación no sirve para otra reparación del mismo cliente.
- El formulario es más alto que la pantalla del teléfono: el contenido se desplaza dentro del diálogo.
- Se cierra el navegador con la verificación abierta: vence sola y no afecta nada.
- La división en cuotas no es exacta: cada cuota se muestra redondeada al céntimo y el total cobrado es el del pedido.
- Un pedido con pago pendiente que no se confirma en 24 horas se cancela como los demás (RN-12).
- El administrador rechaza un Yape de la pasarela: el pedido se cancela y devuelve el stock (RN-13).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (HU-70): La pantalla «Pago seguro» MUST indicar que está en modo de prueba y mostrar el total que se va a cobrar.
- **FR-002** (HU-70): MUST pedir número, nombre del titular, vencimiento, CVV, tipo de documento (DNI, CE o RUC) y número de documento.
- **FR-003** (HU-70): MUST reconocer Visa, Mastercard y American Express y mostrar la marca mientras se escribe.
- **FR-004** (HU-70): MUST validar Luhn, vencimiento futuro, CVV (3 dígitos; 4 en American Express) y documento (DNI 8 dígitos, CE 9 a 12 caracteres, RUC 11 que empieza en 10 o 20), en la pantalla y en el servidor.
- **FR-005** (HU-71): MUST ofrecer 1, 3, 6, 9 y 12 cuotas sin intereses con el monto de cada una; American Express y débito, solo 1.
- **FR-006** (HU-71): El servidor MUST rechazar una cuota que la tarjeta no admite.
- **FR-007** (HU-72, RN-16): El resultado MUST decidirlo el servidor según el nombre del titular: `APRO` aprobado, `CONT` pendiente, `OTHE`, `FUND`, `SECU`, `EXPI` y `CALL` rechazado con mensaje propio; cualquier otro, rechazado con indicación de la ayuda.
- **FR-008** (HU-73, RN-16): MUST aceptar solo las cuatro tarjetas de prueba publicadas; otro número se rechaza antes de guardar nada.
- **FR-009** (HU-73): De la tarjeta solo se guardan marca y 4 últimos dígitos; el número completo, el CVV, el nombre escrito y el documento MUST NOT guardarse ni registrarse.
- **FR-010** (HU-74): Antes del resultado MUST pedirse un código de 6 dígitos que la pantalla de prueba muestra.
- **FR-011** (HU-74): MUST permitir 3 intentos, vencer a los 10 minutos, usarse una sola vez y pertenecer a un solo cliente y a un solo destino (pedido o reparación).
- **FR-012** (HU-74): «Cancelar» MUST volver al pago sin cobrar.
- **FR-013** (HU-75): La pasarela MUST ofrecer Yape cuando ese método está activo, con celular de 9 dígitos y código de 6; el pedido queda Pendiente de pago y el celular no se guarda.
- **FR-014** (HU-76): Cada pago con tarjeta MUST tener un número de operación correlativo y sin saltos (`OP-000001`) generado por el servidor.
- **FR-015** (HU-76): El comprobante MUST mostrar número de operación, fecha y hora, medio, cuotas y monto en la confirmación, Mis pedidos, comprobante imprimible, detalle del pedido en el panel y detalle de la reparación.
- **FR-016** (HU-67): El pago en línea de una reparación MUST usar la misma pasarela, solo con tarjeta, y registrarse solo si queda aprobado.
- **FR-017** (principio VII): Pedido, pago, stock, cupón, número de operación y consumo de la verificación MUST ocurrir en una sola transacción.
- **FR-018** (HU-16): El pago con tarjeta anterior (números 4111 y 4000) queda reemplazado; no debe existir otra vía para marcar como Pagado un pedido con tarjeta.

### Key Entities *(include if feature involves data)*

- **Verificación de pago**: intento con tarjeta pendiente de código. Dueño, destino (pedido o reparación), marca, 4 últimos dígitos, cuotas, resultado que tendrá, código, intentos, vencimiento y estado (abierta, usada, cancelada).
- **Pago del pedido**: método, estado, monto y, con tarjeta, marca, cuotas y número de operación.
- **Reparación**: además de lo de la feature 005, marca, cuotas y número de operación de su pago.
- **Correlativo**: contador sin saltos; gana la serie de operaciones.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un cliente paga con tarjeta de prueba, desde «Pago seguro» hasta el comprobante, en menos de 1 minuto.
- **SC-002**: El 100 % de los 7 nombres de titular produce el resultado y el mensaje descritos.
- **SC-003**: En ningún registro guardado aparece un número de tarjeta completo, un CVV ni un documento escrito en la pasarela.
- **SC-004**: Un doble envío produce exactamente un pedido.
- **SC-005**: La pasarela se usa completa con teclado, sin violaciones WCAG 2.2 AA y se lee bien en móvil claro y en escritorio oscuro.
- **SC-006**: Los números de operación no tienen huecos aunque un pago falle a medias.

## Diseño de referencia

`docs/diseno/006-pasarela-pago/`. Sin imágenes todavía: se sigue el sistema de diseño de la tienda (tarjetas, campos con etiqueta y error, botones y diálogo existentes).

## Fuera de alcance

- Cobrar dinero real o conectar un proveedor de pagos.
- Intereses por cuota, devoluciones y anulaciones en línea.
- Guardar tarjetas para compras futuras.
- Yape para reparaciones.
- Usar el logo o la marca de algún proveedor de pagos.

## Assumptions

- No hay dinero ni pasarela real; la lógica queda separada para poder cambiarla por un proveedor real.
- Los métodos Yape o Plin con QR (HU-17), transferencia (HU-18) y WhatsApp (HU-20) siguen igual.
- Tarjetas de prueba: Visa crédito 4009 1753 3280 6176, Mastercard crédito 5031 7557 3453 0604, American Express 3711 803032 57522 y Visa débito 4002 7686 9439 5619; vencimiento 11/30; CVV 123 (1234 en American Express).
- La Mastercard de prueba empieza en 50, fuera del rango real 51 a 55; la detección de marca la admite.
- El código de verificación se muestra en pantalla porque no hay banco que lo envíe.
