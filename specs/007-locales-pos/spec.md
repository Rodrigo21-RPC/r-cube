# Feature Specification: Locales y punto de venta (R Cube)

**Feature Branch**: `007-locales-pos`

**Created**: 2026-12-11

**Status**: En desarrollo

**Input**: User description: "Locales y punto de venta (HU-77 a HU-88): locales administrables, stock por local con el total como suma, cuentas de cajero y técnico por local, caja con apertura y cierre, venta presencial con boleta o factura, cobro en efectivo, tarjeta o Yape, impresión en 80 mm y A4 con QR, reporte de ventas y recojo en el local elegido."

## Clarifications

### Session 2026-12-11

- Q: ¿El stock que ya existe se reemplaza por stock por local o el total se conserva? → A: El total del producto se conserva como suma y todas las unidades actuales pasan al local principal.
- Q: ¿La venta presencial es un pedido más o un registro propio? → A: Un registro propio (venta con su comprobante); el reporte junta ventas y pedidos.
- Q: ¿Qué pasa con un recojo si el cliente no indica local? → A: Se usa el local principal.
- Q: ¿El administrador puede vender en caja? → A: Sí, eligiendo el local al abrir; el cajero usa siempre el suyo.
- Q: ¿Qué pedidos en línea cuentan como venta en el reporte? → A: Pagado, Preparando, Enviado y Entregado; un envío se atribuye al local principal.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar los locales (HU-77) (Priority: P1)

El administrador mantiene la lista de locales de R Cube desde el panel.

**Why this priority**: el stock, la caja, el recojo y el personal cuelgan de un local.

**Independent Test**: crear un local, editarlo, desactivarlo y comprobar dónde deja de aparecer.

**Acceptance Scenarios**:

1. **Given** el panel, **When** el administrador abre «Locales», **Then** ve cada local con nombre, distrito, estado y si es el principal.
2. **Given** el formulario, **When** guarda sin nombre, dirección, distrito, horario o teléfono, **Then** ve el error junto a cada campo.
3. **Given** un local nuevo guardado, **When** se revisa el servicio técnico, **Then** aparece como opción, y en el recojo en cuanto tenga stock del carrito.
4. **Given** un local sin stock ni caja abierta, **When** lo desactiva, **Then** deja de aparecer en la tienda y no se puede vender en él.
5. **Given** el local principal, **When** intenta desactivarlo, **Then** se rechaza con la explicación.
6. **Given** un local con stock o con una caja abierta, **When** intenta desactivarlo, **Then** se rechaza e indica qué falta resolver.

### User Story 2 - Stock por local (HU-78) (Priority: P1)

Cada producto y variante tiene unidades en cada local; el total de la tienda es la suma.

**Why this priority**: sin esto no se puede vender en un local ni ofrecer recojo.

**Independent Test**: ajustar el stock de dos locales y comprobar el total en el catálogo y el panel.

**Acceptance Scenarios**:

1. **Given** el stock que existía antes de la feature, **When** se actualiza el sistema, **Then** todo queda en el local principal y los totales no cambian.
2. **Given** el panel de stock de un producto, **When** se abre, **Then** se ve la cantidad de cada local y el total.
3. **Given** un ajuste de +5 en Miraflores, **When** se guarda, **Then** sube Miraflores y el total, y el historial muestra el local.
4. **Given** un ajuste que dejaría un local en negativo, **When** se guarda, **Then** se rechaza aunque el total alcance.
5. **Given** un producto o variante nuevos con stock inicial, **When** se crean, **Then** las unidades quedan en el local principal.
6. **Given** cualquier venta, cancelación, ajuste o reparación, **When** termina, **Then** el total sigue siendo la suma de los locales.
7. **Given** un pedido en línea con envío, **When** el principal no alcanza, **Then** se completa con los demás locales en su orden.
8. **Given** un pedido cancelado, **When** se devuelve el stock, **Then** vuelve a los mismos locales de donde salió.

### User Story 3 - Cuentas del personal (HU-80) (Priority: P1)

El administrador crea cajeros y técnicos y los asigna a un local.

**Why this priority**: la caja necesita saber quién vende y dónde.

**Independent Test**: crear un cajero, ingresar con él y comprobar a qué páginas llega.

**Acceptance Scenarios**:

1. **Given** el panel «Personal», **When** crea una cuenta con nombre, correo, contraseña, rol y local, **Then** esa persona puede ingresar.
2. **Given** un correo ya usado, **When** intenta crear la cuenta, **Then** ve el error junto al correo.
3. **Given** un cajero, **When** entra, **Then** llega a «Caja» y no ve el panel de administración ni el taller.
4. **Given** un técnico, **When** entra, **Then** llega al taller y no ve la caja ni el panel.
5. **Given** un cliente o un visitante, **When** abre la dirección de la caja, **Then** se le niega sin mostrar datos.
6. **Given** una cuenta de personal bloqueada, **When** intenta ingresar, **Then** no puede.

### User Story 4 - Abrir la caja (HU-81) (Priority: P1)

El cajero declara el efectivo inicial antes de vender.

**Why this priority**: sin caja abierta no hay venta presencial (RN-19).

**Independent Test**: intentar vender sin caja, abrirla y volver a intentar.

**Acceptance Scenarios**:

1. **Given** un cajero sin caja, **When** entra a «Caja», **Then** solo ve el formulario de apertura con su local.
2. **Given** un monto inicial de S/ 100.00, **When** abre, **Then** la caja queda abierta con fecha y hora.
3. **Given** una caja abierta, **When** intenta abrir otra, **Then** se rechaza.
4. **Given** un administrador, **When** abre caja, **Then** elige primero el local.
5. **Given** una petición de venta sin caja abierta, **When** llega al servidor, **Then** se rechaza.

### User Story 5 - Registrar la venta presencial (HU-82) (Priority: P1)

El cajero arma el ticket buscando productos por nombre o SKU.

**Why this priority**: es la operación principal del local.

**Independent Test**: vender dos productos, uno con variante, y revisar total y stock.

**Acceptance Scenarios**:

1. **Given** la caja abierta, **When** busca por nombre o SKU, **Then** ve los productos activos con su precio y el stock de su local.
2. **Given** un producto con variantes, **When** lo agrega, **Then** elige la variante.
3. **Given** una cantidad mayor que el stock del local, **When** intenta cobrar, **Then** se rechaza e indica cuántas hay.
4. **Given** el ticket, **When** cambia cantidades o quita una línea, **Then** el total se recalcula.
5. **Given** un precio que cambió mientras armaba el ticket, **When** cobra, **Then** se le avisa el nuevo total antes de registrar.
6. **Given** la venta registrada, **When** se revisa el historial de stock, **Then** aparece con su local y su cajero.

### User Story 6 - Boleta o factura (HU-83) (Priority: P1)

Cada venta presencial emite un comprobante con los datos que le corresponden.

**Why this priority**: es obligatorio entregar comprobante en cada venta.

**Independent Test**: emitir boletas y facturas con datos válidos e inválidos en dos locales.

**Acceptance Scenarios**:

1. **Given** una boleta de S/ 700.00 o menos sin datos, **When** cobra, **Then** se emite a «Clientes varios».
2. **Given** una venta de más de S/ 700.00, **When** emite boleta sin DNI de 8 dígitos y nombre, **Then** se rechaza en esos campos.
3. **Given** una factura, **When** el RUC no empieza en 10 o 20, no tiene 11 dígitos o su dígito verificador no cuadra, **Then** ve el error.
4. **Given** una factura sin razón social o dirección, **When** cobra, **Then** ve el error en el campo que falta.
5. **Given** dos boletas seguidas del mismo local, **When** compara sus números, **Then** son consecutivos (`B001-00000001`, `B001-00000002`).
6. **Given** otro local, **When** emite, **Then** usa su propia serie (`B002`, `F002`).
7. **Given** una venta que falla, **When** se emite la siguiente, **Then** no falta ningún número.

### User Story 7 - Cobrar (HU-84) (Priority: P1)

El cajero cobra en efectivo, con tarjeta o con Yape.

**Why this priority**: completa la venta.

**Independent Test**: una venta con cada medio y revisión del vuelto.

**Acceptance Scenarios**:

1. **Given** efectivo, **When** escribe un monto recibido menor que el total, **Then** se rechaza.
2. **Given** efectivo con S/ 100.00 para una venta de S/ 79.90, **When** cobra, **Then** el vuelto es S/ 20.10.
3. **Given** tarjeta, **When** el terminal simulado aprueba, **Then** la venta queda con un número de operación.
4. **Given** Yape, **When** no escribe un código de operación de 6 a 12 dígitos, **Then** ve el error.
5. **Given** un doble clic en «Cobrar», **When** llegan dos envíos iguales, **Then** se registra una sola venta.

### User Story 8 - Imprimir el comprobante (HU-85) (Priority: P2)

El comprobante se imprime en ticket de 80 mm o en A4.

**Why this priority**: es lo que el cliente se lleva.

**Independent Test**: abrir el comprobante de una venta y alternar los dos formatos.

**Acceptance Scenarios**:

1. **Given** una venta, **When** abre su comprobante, **Then** ve emisor, local, cliente, líneas, operación gravada, IGV 18 % y total.
2. **Given** el total, **When** se muestra, **Then** también aparece en letras («SON: SETENTA Y NUEVE CON 90/100 SOLES»).
3. **Given** el comprobante, **When** se ve, **Then** incluye un código QR y «Documento de prueba sin validez tributaria».
4. **Given** el selector de formato, **When** elige 80 mm o A4 e imprime, **Then** solo se imprime el comprobante.

### User Story 9 - Cerrar la caja (HU-86) (Priority: P2)

El cajero cuenta el efectivo y cierra.

**Why this priority**: permite cuadrar el día.

**Independent Test**: vender con los tres medios y cerrar con un efectivo distinto del esperado.

**Acceptance Scenarios**:

1. **Given** ventas en la caja, **When** abre el cierre, **Then** ve cantidad y monto por medio de pago.
2. **Given** apertura de S/ 100.00 y S/ 79.90 en efectivo, **When** cierra, **Then** el efectivo esperado es S/ 179.90.
3. **Given** un contado de S/ 179.00, **When** confirma, **Then** la diferencia es -S/ 0.90 y queda registrada.
4. **Given** una caja cerrada, **When** intenta vender o volver a cerrarla, **Then** se rechaza.

### User Story 10 - Reporte de ventas (HU-87) (Priority: P2)

El administrador revisa lo vendido en los locales y en línea.

**Why this priority**: es la vista del negocio completo.

**Independent Test**: filtrar por fecha, local, cajero y canal, y exportar.

**Acceptance Scenarios**:

1. **Given** ventas presenciales y pedidos pagados, **When** abre «Ventas», **Then** ve ambos con fecha, canal, número, local, medio y total.
2. **Given** un filtro por local, **When** lo aplica, **Then** ve las ventas de ese local y su total sumado.
3. **Given** un filtro por cajero, **When** lo aplica, **Then** solo ve ventas presenciales de esa persona.
4. **Given** pedidos pendientes de pago o cancelados, **When** mira el reporte, **Then** no cuentan.
5. **Given** el reporte filtrado, **When** exporta, **Then** descarga un CSV con las mismas filas.

### User Story 11 - Recoger en el local elegido (HU-88) (Priority: P1)

El cliente elige en qué local recoge su compra.

**Why this priority**: es el beneficio visible de tener varios locales.

**Independent Test**: repartir stock y comprobar qué locales se ofrecen para un carrito.

**Acceptance Scenarios**:

1. **Given** el checkout con recojo en tienda, **When** se muestra, **Then** aparecen solo los locales activos con stock de todo el carrito.
2. **Given** ningún local con todo, **When** elige recojo, **Then** se le explica y se le ofrece el envío.
3. **Given** un local elegido, **When** confirma, **Then** el pedido guarda ese local y descuenta su stock.
4. **Given** un local que se quedó sin stock antes de confirmar, **When** confirma, **Then** se rechaza sin cobrar.
5. **Given** el detalle de un producto, **When** se muestra, **Then** indica en cuántos locales está disponible.

### Edge Cases

- Dos cajeros venden la última unidad del mismo local a la vez: solo una venta se registra.
- Una venta en línea y una presencial compiten por la última unidad: solo una la obtiene.
- Un producto desactivado no se puede vender en la caja.
- Un local desactivado después de crear un pedido de recojo: el pedido conserva el nombre y la dirección.
- Una devolución de stock a un local desactivado va al local principal.
- El cajero cambia de local con la caja abierta: la caja y sus ventas siguen en el local donde se abrió.
- Un pedido anterior a la feature se cancela: las unidades vuelven al local principal.
- Una reparación usa repuestos: salen primero del local de la reparación.
- El monto del total en letras con millares, cero céntimos y un solo sol se escribe correctamente.
- Una venta de exactamente S/ 700.00 no exige DNI.
- El número de documento se escribe con espacios alrededor: se aceptan y se recortan.
- La sesión vence con un ticket armado: al volver a ingresar la caja sigue abierta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (HU-77): El administrador MUST poder crear y editar locales con nombre, dirección, distrito, horario, teléfono y estado.
- **FR-002** (HU-77): El local principal MUST NOT desactivarse; otro local solo se desactiva sin stock y sin caja abierta.
- **FR-003** (HU-78, RN-17): El stock total de un producto o variante MUST ser siempre la suma de su stock por local.
- **FR-004** (HU-78): Ningún local MUST quedar con stock negativo; los ajustes se hacen por local y quedan en el historial.
- **FR-005** (HU-78, RN-17): Envío en línea descuenta del principal y completa con los demás; recojo descuenta del local elegido; la cancelación devuelve al origen.
- **FR-006** (HU-80): El administrador MUST poder crear cuentas de cajero y técnico con local, cambiarlas de local y bloquearlas.
- **FR-007** (HU-80): Cada rol MUST ver solo sus módulos; el servidor lo verifica en cada petición y un cajero solo ve sus propias ventas.
- **FR-008** (HU-81, RN-19): Sin caja abierta MUST NOT registrarse ninguna venta; solo una caja abierta por persona.
- **FR-009** (HU-82): La búsqueda MUST encontrar por nombre o SKU y mostrar precio y stock del local de la caja.
- **FR-010** (HU-82): Precios y totales MUST calcularlos el servidor; un total distinto del que vio el cajero se rechaza.
- **FR-011** (HU-83, RN-18): Boleta con DNI y nombre obligatorios si el total supera S/ 700.00.
- **FR-012** (HU-83, RN-18): Factura con RUC de 11 dígitos que empieza en 10 o 20 con dígito verificador válido, razón social y dirección.
- **FR-013** (HU-83): Cada local MUST tener series propias de boleta y factura con correlativo sin saltos.
- **FR-014** (HU-84): Efectivo exige monto recibido suficiente y muestra el vuelto; Yape exige código de operación; tarjeta usa un terminal simulado.
- **FR-015** (HU-84, RN-19): Venta, líneas, comprobante, número, movimiento de stock y descuento MUST ocurrir en una sola transacción.
- **FR-016** (HU-84): Un envío repetido de la misma venta MUST NOT crear una segunda.
- **FR-017** (HU-85): El comprobante MUST mostrar los datos pedidos, el total en letras, un QR y la leyenda de documento de prueba, en 80 mm y A4.
- **FR-018** (HU-86): El cierre MUST mostrar el resumen por medio, el efectivo esperado, el contado y la diferencia, y quedar inmutable.
- **FR-019** (HU-87): El reporte MUST filtrar por fechas, local, cajero y canal, sumar el total y exportar CSV sin fórmulas ejecutables.
- **FR-020** (HU-88): El recojo MUST ofrecer solo locales activos con stock de todo el carrito y validarlo otra vez al confirmar.
- **FR-021** (HU-88): El detalle del producto MUST indicar en cuántos locales está disponible.
- **FR-022** (principio XI): Toda venta, apertura, cierre, ajuste y cambio de local o de personal MUST quedar atribuida a quien la hizo.

### Key Entities *(include if feature involves data)*

- **Local**: nombre, dirección, distrito, horario, teléfono, activo, principal, orden y número de serie.
- **Stock por local**: local, producto, variante (si tiene) y cantidad no negativa.
- **Cuenta de personal**: usuario con rol cajero o técnico y local asignado.
- **Caja**: local, cajero, monto inicial, apertura, cierre, efectivo contado, esperado y diferencia.
- **Venta presencial**: caja, local, cajero, líneas, total, medio de pago, recibido, vuelto y fecha.
- **Comprobante**: tipo, serie, número, documento y nombre del cliente, dirección y montos.
- **Movimiento de stock**: además de lo existente, el local del que salió o al que entró.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un cajero registra y cobra una venta de dos productos en menos de 1 minuto.
- **SC-002**: En el 100 % de las operaciones probadas el stock total coincide con la suma de los locales.
- **SC-003**: Las series de comprobantes no tienen huecos ni repetidos, aun con ventas fallidas o simultáneas.
- **SC-004**: Ninguna venta se registra sin caja abierta ni con stock insuficiente.
- **SC-005**: La caja y el comprobante se usan con teclado, sin violaciones WCAG 2.2 AA, en móvil claro y escritorio oscuro.
- **SC-006**: El cierre de caja cuadra al céntimo con las ventas registradas.

## Diseño de referencia

`docs/diseno/007-locales-pos/`. Sin imágenes todavía: se sigue el sistema de diseño del panel de administración.

## Fuera de alcance

- Transferencias de stock entre locales (HU-79), que quedan para una versión posterior.
- Facturación electrónica real, envío a SUNAT y notas de crédito.
- Anular ventas presenciales o devolver productos en la caja.
- Cupones y descuentos en el punto de venta.
- Terminal de tarjetas real y cajón de dinero.

## Assumptions

- Los tres locales de demostración de la feature 005 son los iniciales y Lince es el principal.
- El emisor es «R Cube» con un RUC de demostración válido en su dígito verificador.
- Los precios incluyen IGV; la operación gravada es el total entre 1,18 redondeado (RN-14).
- La fecha del reporte y de los comprobantes usa la zona horaria de Lima.
- No hay datos reales de clientes; los comprobantes no tienen validez tributaria.
