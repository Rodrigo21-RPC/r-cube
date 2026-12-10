# Feature Specification: Servicio técnico (R Cube)

**Feature Branch**: `005-servicio-tecnico`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "Servicio técnico de reparaciones: el cliente pide la reparación de un
equipo, sigue su estado con una línea de tiempo, aprueba o rechaza la cotización, paga y recibe garantía;
el personal técnico registra diagnóstico y cotización y mueve los estados desde su panel. HU-61 a HU-69."

## Clarifications

### Session 2026-12-10

- Q: ¿Cuándo se descuenta del stock un repuesto cotizado? → A: Al pasar la reparación a «En reparación», no al cotizar.
- Q: ¿Se puede cambiar una cotización ya enviada al cliente? → A: No; queda fija mientras el cliente decide.
- Q: ¿La cotización vence si el cliente no responde? → A: No; espera la decisión del cliente.
- Q: ¿Quién del taller puede actuar sobre una reparación? → A: Cualquier técnico o administrador; la asignación es informativa.
- Q: ¿El técnico ve solo las reparaciones de su local? → A: Ve las de todos los locales y puede filtrar por local.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Solicitar la reparación de un equipo (HU-61) (Priority: P1)

Un cliente con sesión describe el equipo que falla, qué le pasa, qué accesorios entrega, su DNI y el local
donde lo dejará. La tienda le entrega un código de seguimiento.

**Why this priority**: sin solicitudes no existe el servicio; es la entrada de todo el flujo.

**Independent Test**: enviar el formulario con datos válidos y ver el código `RS-000001`; enviar uno
incompleto y ver el error en cada campo.

**Acceptance Scenarios**:

1. **Given** un cliente con sesión, **When** completa tipo, marca, modelo, falla, DNI y local y envía,
   **Then** ve el código de seguimiento con formato `RS-000001` y el estado «Solicitada».
2. **Given** el formulario vacío, **When** envía, **Then** cada campo obligatorio muestra su mensaje y no se
   crea nada.
3. **Given** un DNI de 7 dígitos, **When** envía, **Then** el campo DNI pide 8 dígitos.
4. **Given** un visitante sin sesión, **When** abre la página de servicio técnico, **Then** ve la explicación
   del servicio y un acceso para ingresar o registrarse antes de solicitar.
5. **Given** dos clientes que envían a la vez, **When** se crean las solicitudes, **Then** cada una recibe un
   código distinto y correlativo.

---

### User Story 2 - Consultar el estado de la reparación (HU-62) (Priority: P1)

El cliente consulta sus reparaciones en «Mis reparaciones», o sin sesión con el código y su correo o DNI.

**Why this priority**: es la razón principal por la que un cliente vuelve a la tienda tras dejar su equipo.

**Independent Test**: consultar sin sesión con código y DNI correctos y ver estado, línea de tiempo y
cotización; con un dato errado, ver el mensaje genérico.

**Acceptance Scenarios**:

1. **Given** un cliente con reparaciones, **When** abre «Mis reparaciones», **Then** ve las suyas de la más
   nueva a la más antigua con código, equipo, estado y fecha.
2. **Given** un visitante, **When** consulta con un código y el DNI o correo correctos, **Then** ve el estado
   actual, la línea de tiempo, el local y la cotización si existe.
3. **Given** un visitante, **When** el código existe pero el dato no coincide, **Then** ve «No encontramos una
   reparación con esos datos», igual que si el código no existiera.
4. **Given** muchas consultas fallidas seguidas desde la misma red, **When** intenta otra, **Then** se le pide
   esperar un minuto.
5. **Given** un cliente, **When** abre la dirección de la reparación de otra persona, **Then** ve «No
   encontramos esa reparación».

---

### User Story 3 - Ver la línea de tiempo (HU-63) (Priority: P1)

Cada cambio de estado queda registrado con fecha, hora, autor y nota, y solo se permiten cambios válidos.

**Why this priority**: da confianza al cliente y orden al taller; sin transiciones válidas los datos pierden
sentido.

**Independent Test**: recorrer una reparación de «Solicitada» a «Entregada» y comprobar cada entrada.

**Acceptance Scenarios**:

1. **Given** una reparación «Solicitada», **When** el personal la recibe, **Then** pasa a «Recibida» y la
   línea de tiempo muestra la fecha, la hora y el nombre de quien la recibió.
2. **Given** una reparación «Recibida», **When** se intenta pasarla a «Lista para recoger», **Then** la acción
   no está disponible y el servidor la rechaza.
3. **Given** dos personas del taller con la misma reparación abierta, **When** la segunda cambia un estado que
   la primera ya cambió, **Then** recibe un aviso de que la reparación cambió y ve el estado actual.
4. **Given** una reparación «Entregada», **When** se abre en el panel, **Then** no ofrece más cambios.

---

### User Story 4 - Registrar diagnóstico y cotización (HU-64) (Priority: P1)

El técnico escribe lo que encontró, agrega repuestos del catálogo y la mano de obra, indica el plazo y envía
la cotización.

**Why this priority**: sin cotización el cliente no puede decidir y el taller no puede cobrar.

**Independent Test**: cotizar una reparación en diagnóstico con un repuesto y mano de obra y ver el total
calculado por la tienda.

**Acceptance Scenarios**:

1. **Given** una reparación «En diagnóstico», **When** el técnico guarda diagnóstico, repuestos, mano de obra y
   plazo, **Then** pasa a «Cotizada» y se muestra repuestos, mano de obra, diagnóstico, descuento del
   diagnóstico y total.
2. **Given** la configuración con diagnóstico de S/ 30.00, **When** se cotiza, **Then** ese monto queda fijo en
   la reparación aunque la configuración cambie después.
3. **Given** un repuesto con menos unidades que las pedidas, **When** guarda, **Then** ve cuántas quedan y la
   cotización no se guarda.
4. **Given** mano de obra cero y ningún repuesto, **When** guarda, **Then** se le pide al menos uno de los dos.
5. **Given** la configuración del panel, **When** el administrador cambia el costo del diagnóstico, **Then**
   queda en la auditoría y se usa en las cotizaciones siguientes.

---

### User Story 5 - Aprobar o rechazar la cotización (HU-65) (Priority: P1)

El cliente decide desde la reparación.

**Why this priority**: ninguna reparación se hace sin la conformidad del cliente.

**Independent Test**: aprobar una cotización y rechazar otra, y comprobar el monto a pagar de cada una.

**Acceptance Scenarios**:

1. **Given** una reparación «Cotizada», **When** el cliente pulsa «Aprobar» y confirma, **Then** pasa a
   «Aprobada» y el monto a pagar es el total de la cotización.
2. **Given** una reparación «Cotizada», **When** pulsa «Rechazar» y confirma, **Then** pasa a «Rechazada» y el
   monto a pagar es solo el diagnóstico.
3. **Given** una reparación que ya no está «Cotizada», **When** intenta decidir, **Then** ve el estado actual y
   no cambia nada.
4. **Given** un visitante que consulta con código, **When** ve la cotización, **Then** se le pide ingresar para
   aprobar o rechazar.

---

### User Story 6 - Panel de reparaciones del taller (HU-66) (Priority: P1)

El técnico y el administrador ven las reparaciones por estado, filtran por local y técnico, las asignan y las
mueven.

**Why this priority**: es la herramienta diaria del taller.

**Independent Test**: entrar con la cuenta del técnico, ver solo «Reparaciones», filtrar y asignar una.

**Acceptance Scenarios**:

1. **Given** un técnico con sesión, **When** abre el panel, **Then** ve solo el módulo de reparaciones.
2. **Given** un técnico, **When** intenta abrir otra página del panel o su información, **Then** ve «No tienes
   permiso».
3. **Given** un cliente, **When** intenta abrir el panel de reparaciones, **Then** ve «No tienes permiso».
4. **Given** reparaciones de varios locales, **When** filtra por local, estado o técnico, **Then** la lista
   muestra solo las que coinciden, paginada.
5. **Given** una reparación sin técnico, **When** la asigna, **Then** el nombre del técnico aparece en la lista
   y en el detalle.

---

### User Story 7 - Pagar la reparación (HU-67) (Priority: P2)

Cuando el equipo está listo, el cliente paga en línea con el pago de prueba, o el personal registra el cobro en
el local antes de entregar.

**Why this priority**: cierra el ingreso del servicio; la tienda funciona aunque el cliente pague en el local.

**Independent Test**: pagar una reparación lista con la tarjeta de prueba y ver el pago registrado.

**Acceptance Scenarios**:

1. **Given** una reparación «Lista para recoger» sin pagar, **When** el cliente paga con la tarjeta de prueba
   que aprueba, **Then** queda como pagada con los 4 últimos dígitos y la fecha.
2. **Given** la tarjeta de prueba que rechaza, **When** paga, **Then** ve el rechazo y sigue sin pagar.
3. **Given** una reparación sin pagar, **When** el personal la entrega sin marcar el cobro, **Then** no se
   permite entregar.
4. **Given** una reparación ya pagada, **When** el cliente vuelve a la página, **Then** no aparece «Pagar».

---

### User Story 8 - Garantía de la reparación (HU-68) (Priority: P2)

Al entregar un equipo reparado, la tienda indica hasta cuándo tiene garantía.

**Why this priority**: protege al cliente y a la tienda con una fecha escrita.

**Independent Test**: entregar una reparación aprobada y ver la fecha 90 días después.

**Acceptance Scenarios**:

1. **Given** una reparación aprobada, reparada y pagada, **When** se entrega, **Then** muestra «Garantía hasta
   el» con la fecha 90 días después de la entrega, en hora de Lima.
2. **Given** una reparación rechazada que se devuelve sin reparar, **When** se entrega, **Then** no muestra
   garantía.

---

### User Story 9 - Avisos de cada cambio (HU-69) (Priority: P2)

Cada cambio que hace el personal genera un aviso dentro de la app que lleva a la reparación.

**Why this priority**: evita que el cliente tenga que preguntar.

**Independent Test**: cambiar un estado desde el panel y ver el aviso en la campana del cliente.

**Acceptance Scenarios**:

1. **Given** un cliente con una reparación, **When** el personal cambia su estado, **Then** la campana suma un
   aviso «Tu reparación RS-000001 está …».
2. **Given** ese aviso, **When** lo pulsa, **Then** se abre la reparación y queda como leído.
3. **Given** una decisión del propio cliente (aprobar o rechazar), **When** la toma, **Then** no se le envía un
   aviso de su propia acción.

### Edge Cases

- El técnico rechaza recibir un equipo («Solicitada» a «Rechazada»): la reparación termina ahí, sin cobro,
  porque el equipo nunca entró al taller.
- El cliente rechaza la cotización: la reparación pasa a «Lista para recoger» (devolución sin reparar) y al
  entregar se cobra solo el diagnóstico.
- El diagnóstico configurado es S/ 0.00: la devolución sin reparar no exige pago.
- Un repuesto se agota entre la cotización y el inicio de la reparación: no se puede pasar a «En reparación» y
  se informa qué repuesto falta.
- El repuesto cambia de precio en el catálogo después de cotizar: la cotización conserva el precio con el que
  se envió.
- El cliente queda bloqueado: no puede ingresar, pero el taller puede seguir su reparación.
- El código se escribe en minúsculas o con espacios en la consulta pública: se acepta igual.
- Dos cobros simultáneos (cliente en línea y personal en el local): solo uno queda registrado.
- Descripción de la falla muy larga: se limita a 1 000 caracteres con contador.
- Cuenta de administrador intentando solicitar una reparación: no puede, igual que no puede comprar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST permitir a un cliente con sesión crear una solicitud con tipo de equipo
  (celular, laptop, tablet, smartwatch u otro), marca, modelo, falla, accesorios opcionales, DNI y local activo.
- **FR-002**: El sistema MUST validar en el servidor: marca y modelo de 2 a 60 caracteres, falla de 10 a 1 000,
  accesorios hasta 300 y DNI de 8 dígitos.
- **FR-003**: El sistema MUST asignar a cada solicitud un código correlativo `RS-` de 6 cifras, sin saltos ni
  repetidos aunque dos solicitudes lleguen a la vez.
- **FR-004**: El sistema MUST mostrar a cada cliente solo sus reparaciones y responder como inexistente
  cualquier otra.
- **FR-005**: El sistema MUST ofrecer una consulta sin sesión por código más correo o DNI, que devuelve el
  mismo mensaje cuando falla cualquiera de los dos y no muestra nombres de personas, correo, DNI ni teléfono; en
  la línea de tiempo sin sesión el autor aparece como «Cliente» o «Taller».
- **FR-006**: El sistema MUST limitar la consulta sin sesión a 10 intentos por minuto y por dirección de red.
- **FR-007**: El sistema MUST aplicar solo las transiciones: Solicitada a Recibida o Rechazada; Recibida a En
  diagnóstico; En diagnóstico a Cotizada; Cotizada a Aprobada o Rechazada; Aprobada a En reparación; En
  reparación a Lista para recoger; Rechazada tras cotizar a Lista para recoger; Lista para recoger a Entregada.
- **FR-008**: El sistema MUST registrar cada cambio con estado anterior y nuevo, fecha y hora, autor, rol y
  nota opcional de hasta 300 caracteres.
- **FR-009**: El sistema MUST rechazar un cambio si el estado de la reparación ya no es el que vio quien lo pide.
- **FR-010**: El personal MUST poder registrar diagnóstico (10 a 1 000 caracteres), repuestos del catálogo sin
  variantes con su cantidad, mano de obra y plazo de 1 a 60 días.
- **FR-011**: El servidor MUST calcular repuestos, diagnóstico, descuento y total en céntimos; el precio de cada
  repuesto y el costo del diagnóstico quedan congelados al cotizar. Una cotización enviada no se edita ni
  vence.
- **FR-012**: El sistema MUST descontar el stock de los repuestos al pasar a «En reparación», en una sola
  transacción con el cambio de estado, y registrar el movimiento de stock.
- **FR-013**: El cliente dueño MUST poder aprobar o rechazar una cotización con una confirmación previa.
- **FR-014**: El monto a pagar MUST ser el total si se aprobó y solo el diagnóstico si se rechazó.
- **FR-015**: El cliente MUST poder pagar en línea con la tarjeta de prueba cuando está «Lista para recoger»;
  nunca se guarda el número completo ni el CVV.
- **FR-016**: El personal MUST poder registrar el cobro en el local, y el sistema MUST impedir entregar una
  reparación con monto pendiente.
- **FR-017**: Al entregar una reparación aprobada, el sistema MUST fijar la garantía en 90 días desde la fecha
  de entrega en Lima.
- **FR-018**: Cada cambio de estado hecho por el personal MUST crear un aviso para el cliente que lleve a la
  reparación.
- **FR-019**: El rol Técnico MUST acceder únicamente al módulo de reparaciones del panel. El administrador MUST
  poder usar ese módulo además del resto del panel. Cualquier persona con uno de esos roles puede actuar sobre cualquier reparación de cualquier local; la asignación de
  técnico es informativa y queda visible.
- **FR-020**: El panel MUST listar reparaciones con filtros por estado, local y técnico, paginadas de 20 en 20.
- **FR-021**: El administrador MUST poder configurar el costo del diagnóstico, y el cambio queda en la auditoría.
- **FR-022**: La tienda MUST enlazar el servicio técnico desde el encabezado y el pie.
- **FR-023**: Cada pantalla nueva MUST tener estados de carga, vacío y error, funcionar en ambos temas y
  cumplir WCAG 2.2 AA.

### Key Entities *(include if feature involves data)*

- **Local**: punto de atención con nombre, dirección, distrito, horario, teléfono y estado. En esta feature se
  cargan como datos de demostración; su administración llega con la feature de locales.
- **Reparación**: equipo entregado por un cliente, con código, local, descripción, DNI, estado, técnico
  asignado, diagnóstico, montos, pago, entrega y garantía.
- **Repuesto de la reparación**: producto del catálogo usado, con nombre, precio unitario y cantidad.
- **Evento de la reparación**: cada cambio de estado con autor, rol, nota y momento.
- **Aviso**: mensaje para el cliente, ahora de un pedido o de una reparación.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un cliente completa la solicitud en menos de 2 minutos con teléfono.
- **SC-002**: La consulta sin sesión muestra el estado en menos de 2 segundos con los datos de demostración.
- **SC-003**: El 100 % de las transiciones no válidas es rechazado por el servidor.
- **SC-004**: El total cotizado coincide siempre con la suma de sus partes, sin diferencias de céntimos.
- **SC-005**: Las pantallas nuevas pasan la revisión automática de accesibilidad en ambos temas sin
  violaciones y no se desplazan de lado a 320 px.
- **SC-006**: Ninguna consulta sin sesión revela datos de una reparación sin los dos datos correctos.

## Diseño de referencia

Las pantallas de referencia de esta feature están en `docs/diseno/005-servicio-tecnico/`. Mientras la carpeta
no tenga imágenes, la interfaz sigue los componentes, tokens de color y patrones ya usados en la tienda y en
el panel; las imágenes se incorporan después sin cambiar el alcance de esta especificación.

## Assumptions

- El servicio recibe equipos en los locales de R Cube; no hay recojo a domicilio.
- No se adjuntan fotos del equipo: ninguna historia lo pide y la subida de archivos no está activa en la web.
- El pago en línea usa el pago con tarjeta de prueba ya existente (HU-16); la pasarela de la feature
  siguiente lo reemplazará.
- Los repuestos son productos sin variantes del catálogo.
- Un repuesto cotizado no se reserva: el stock se descuenta al empezar la reparación.
- Las cuentas de técnico son datos de demostración; el alta de personal llega con la feature de locales.
- No hay correos ni mensajes automáticos fuera de la app.
