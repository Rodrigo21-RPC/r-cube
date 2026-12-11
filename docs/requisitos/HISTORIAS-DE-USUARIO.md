# R Cube: historias de usuario

Tienda en línea de dispositivos electrónicos (celulares, laptops, tablets y accesorios) con un solo vendedor (R Cube), con experiencia tipo Amazon.

**Actores:** Visitante (sin sesión), Cliente (con sesión), Administrador y, desde la feature 005, Técnico (personal de un local).
**Prioridad:** A = imprescindible, M = importante.
**Feature:** 001 Tienda y compra, 002 Administración, 003 Experiencia avanzada, 004 Galería y destacados del producto, 005 Servicio técnico. Cada feature recorre todo el flujo SDD (specify, clarify, plan, tasks, analyze, implement) y se cierra antes de la siguiente.

---

## Feature 001: Tienda y compra

### Épica E1. Descubrir productos

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-01 | Como visitante quiero ver el catálogo paginado para explorar los productos | 12 productos por página; foto, nombre, precio y disponibilidad en cada tarjeta; solo se ven productos activos; estado vacío si no hay resultados | A |
| HU-02 | Como visitante quiero buscar por texto para encontrar un producto rápido | Busca en nombre, marca y descripción; tolera mayúsculas y tildes; muestra «N resultados para …»; mensaje claro si no hay coincidencias | A |
| HU-03 | Como visitante quiero filtrar por categoría, marca, rango de precio y disponibilidad para acotar resultados | Filtros combinables; los filtros activos se ven como etiquetas que se pueden quitar; la URL conserva los filtros; botón «Limpiar filtros» | A |
| HU-04 | Como visitante quiero ordenar por relevancia, precio (menor y mayor) y novedad para comparar | El orden se mantiene al paginar y filtrar | A |
| HU-05 | Como visitante quiero ver el detalle de un producto para decidir la compra | Galería de fotos, nombre, marca, precio con IGV, descripción, especificaciones, disponibilidad («Quedan N» si el stock es 5 o menos, «Agotado» si es 0), botón «Agregar al carrito» (deshabilitado si está agotado) | A |
| HU-06 | Como visitante quiero una página de inicio con secciones para descubrir ofertas | Secciones: categorías, ofertas (productos con precio anterior), más vendidos y novedades; cada tarjeta lleva al detalle | M |

### Épica E2. Cuenta del cliente

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-07 | Como visitante quiero registrarme para poder comprar | Nombre, correo, teléfono y contraseña (mínimo 8 caracteres); correo único; errores por campo; al terminar queda con sesión iniciada | A |
| HU-08 | Como cliente quiero iniciar y cerrar sesión para proteger mi cuenta | Mensaje genérico ante credenciales inválidas; bloqueo temporal tras 5 intentos fallidos; la sesión dura 7 días | A |
| HU-09 | Como cliente quiero ver y editar mi perfil para mantener mis datos al día | Edita nombre, teléfono y dirección de entrega; el correo se ve pero no se edita; confirmación al guardar | A |
| HU-10 | Como cliente quiero cambiar mi contraseña | Pide la contraseña actual; mínimo 8 caracteres; las demás sesiones se cierran | M |

### Épica E3. Carrito

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-11 | Como visitante o cliente quiero agregar, cambiar cantidad y quitar productos del carrito | Contador en el encabezado; la cantidad no supera el stock; subtotal por línea y total en soles con desglose de IGV | A |
| HU-12 | Como visitante quiero que mi carrito se conserve para no perder mi selección | Se guarda en el navegador; al iniciar sesión se fusiona con el carrito de la cuenta sin duplicar productos | A |
| HU-13 | Como cliente quiero que el carrito me avise de cambios para no sorprenderme | Si un precio cambió o el stock bajó, se muestra aviso y se ajusta; el precio y el total siempre los calcula el servidor | A |

### Épica E4. Compra y pagos

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-14 | Como cliente quiero elegir cómo recibir mi pedido | Opciones: recojo en tienda (sin costo) o delivery con costo fijo según la zona configurada; el costo se suma al total antes de pagar | A |
| HU-15 | Como cliente quiero indicar la dirección de entrega | Se precarga con la del perfil; campos: nombre, teléfono, dirección, distrito y referencia; obligatorios si hay delivery | A |
| HU-16 | Como cliente quiero pagar con tarjeta para recibir mi pedido enseguida | Pasarela simulada en modo de prueba (HU-70 a HU-76); nunca se guarda el número completo ni el CVV; aviso «Pago simulado, no se cobra dinero real»; si aprueba, el pedido pasa a Pagado | A |
| HU-17 | Como cliente quiero pagar con Yape o Plin | Muestra el QR y el número de ejemplo de R Cube y pide el código de operación; el pedido queda en «Pendiente de pago» hasta que el administrador lo confirme; aviso de modo de prueba | A |
| HU-18 | Como cliente quiero pagar por transferencia bancaria | Muestra los datos de la cuenta de la tienda (de ejemplo) y el monto; el pedido queda en «Pendiente de pago» hasta confirmación del administrador | A |
| HU-19 | Retirada | Se retiró el pago contra entrega: todo pedido se paga por adelantado (RN-11). El número se conserva para no alterar la numeración | No aplica |
| HU-20 | Como cliente quiero coordinar mi pedido por WhatsApp | Botón «Coordinar por WhatsApp» que abre `wa.me` con el número de la tienda y un mensaje con el resumen del pedido (N.º, productos, cantidades, total, método y entrega); el pedido queda en «Pendiente de pago» | A |
| HU-21 | Como cliente quiero confirmar mi pedido con un resumen para tener certeza | Pantalla final con N.º de pedido, productos, desglose (subtotal, IGV, envío, total), método de pago, entrega y siguientes pasos; si el pago queda pendiente, avisa que el pedido se cancela si no se paga en 24 horas; el stock se descuenta al crear el pedido; no se puede comprar más que el stock | A |

### Épica E5. Mis pedidos y experiencia

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-22 | Como cliente quiero ver mis pedidos para seguir mis compras | Lista del más nuevo al más antiguo con N.º, fecha, total y estado; solo ve los suyos | A |
| HU-23 | Como cliente quiero ver el detalle y la línea de tiempo de un pedido | Productos, montos, método de pago, dirección y línea de tiempo con fecha y hora de cada cambio de estado | A |
| HU-24 | Como cliente quiero cancelar un pedido que aún no se envió | Solo en Pendiente de pago, Pagado o Preparando; devuelve el stock; pide confirmación; queda Cancelado con motivo | M |
| HU-25 | Como usuario quiero cambiar entre tema claro y oscuro | Interruptor visible en tienda y administración; sigue la preferencia del sistema; recuerda la elección; sin parpadeo al cargar; contraste AA en ambos temas | A |

---

## Feature 002: Administración

### Épica E6. Acceso y resumen

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-26 | Como administrador quiero iniciar sesión en un panel separado para gestionar la tienda | Solo el rol administrador entra a `/admin`; un cliente recibe «sin permiso»; las rutas `/api/admin/*` lo exigen en el servidor | A |
| HU-27 | Como administrador quiero un resumen de la tienda para ver cómo va el negocio | Tarjetas: ventas de hoy, pedidos por preparar, pagos por confirmar, clientes registrados, productos con stock bajo; gráfico de ventas de los últimos 30 días; ventas por categoría; 5 productos más vendidos; últimos pedidos | A |

### Épica E7. Catálogo

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-28 | Como administrador quiero crear y editar productos | Campos: nombre, marca, categoría, descripción, especificaciones, precio, precio anterior opcional y stock; validación en servidor; precio mayor que 0 | A |
| HU-29 | Como administrador quiero activar o desactivar productos sin borrarlos | El producto desactivado desaparece de la tienda pero conserva su historial de pedidos | A |
| HU-30 | Como administrador quiero buscar y filtrar la lista de productos | Por nombre, categoría, estado y stock bajo; paginada | A |
| HU-31 | Como administrador quiero subir las fotos de un producto | Hasta 8 fotos por producto (antes 6, ampliado en la feature 004); JPG, PNG o WebP de hasta 2 MB; se elige la principal y se reordenan; se guardan en R2 | A |
| HU-32 | Como administrador quiero gestionar categorías y marcas | Crear, renombrar y desactivar; no se puede desactivar una con productos activos sin avisar | M |
| HU-33 | Como administrador quiero ajustar el stock con historial | Cada ajuste pide cantidad y motivo; se guarda quién, cuándo y cuánto; el stock no puede quedar negativo | A |

### Épica E8. Pedidos y pagos

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-34 | Como administrador quiero listar y filtrar pedidos | Por estado, método de pago, fecha y texto (N.º o cliente); paginada | A |
| HU-35 | Como administrador quiero ver el detalle de un pedido y cambiar su estado | Solo transiciones válidas (ver REQUISITOS); cada cambio queda en la línea de tiempo con autor y hora; cancelar devuelve el stock | A |
| HU-36 | Como administrador quiero confirmar pagos por Yape, Plin o transferencia | Lista de «Pagos por confirmar» con el código de operación; al confirmar, el pedido pasa a Pagado; también puede rechazar con motivo, y entonces el pedido pasa a Cancelado y devuelve el stock; se muestra cuánto falta para el vencimiento de 24 horas | A |
| HU-37 | Como administrador quiero exportar pedidos a CSV | Respeta los filtros activos; columnas: N.º, fecha, cliente, total, método, estado | M |

### Épica E9. Clientes y configuración

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-38 | Como administrador quiero ver la lista de clientes | Buscar por nombre o correo; total gastado y N.º de pedidos por cliente; paginada | A |
| HU-39 | Como administrador quiero ver el detalle de un cliente | Datos, historial de pedidos y fecha de registro | A |
| HU-40 | Como administrador quiero bloquear o reactivar a un cliente | El cliente bloqueado no puede iniciar sesión ni comprar y ve un mensaje claro | M |
| HU-41 | Como administrador quiero configurar la tienda | Número de WhatsApp, datos de Yape, Plin y cuenta bancaria, costo de delivery por zona, métodos de pago activos; los cambios se reflejan en el checkout | A |
| HU-42 | Como administrador quiero un registro de auditoría | Lista de acciones del panel (quién, qué, cuándo): cambios de precio, stock, estado y configuración | M |

---

## Feature 003: Experiencia avanzada

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-43 | Como administrador quiero definir variantes de un producto (color, almacenamiento, RAM) | Cada variante tiene su precio, stock y SKU; el producto muestra el rango de precios | A |
| HU-44 | Como cliente quiero elegir la variante de un producto | Selector en el detalle; el precio, la foto y la disponibilidad cambian con la variante; el carrito guarda la variante | A |
| HU-45 | Como cliente quiero guardar productos en una lista de deseos | Corazón en la tarjeta y el detalle; página «Mis favoritos»; pasar un favorito al carrito | M |
| HU-46 | Como cliente quiero calificar y reseñar productos que compré | Solo si el pedido está Entregado; 1 a 5 estrellas y comentario; una reseña por producto y cliente; el detalle muestra promedio y cantidad | A |
| HU-47 | Como administrador quiero moderar reseñas | Ocultar o mostrar una reseña; se registra en la auditoría | M |
| HU-48 | Como cliente quiero guardar varias direcciones | Crear, editar, borrar y marcar una como predeterminada; elegir una en el checkout | M |
| HU-49 | Como cliente quiero aplicar un cupón de descuento | Código válido, vigente y con usos disponibles; descuento visible en el desglose; mensaje claro si no es válido | M |
| HU-50 | Como administrador quiero crear y administrar cupones | Código, porcentaje o monto, vigencia, usos máximos y estado | M |
| HU-51 | Como cliente quiero ver productos relacionados | En el detalle, hasta 4 productos de la misma categoría | M |
| HU-52 | Como cliente quiero un comprobante imprimible de mi pedido | Vista de impresión con datos de la tienda, cliente, productos y desglose de IGV | M |
| HU-53 | Como cliente quiero avisos dentro de la app cuando cambia mi pedido | Campana con contador; cada aviso lleva al pedido; se puede marcar como leído | M |

---

## Feature 004: Galería y destacados del producto

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-54 | Como cliente quiero ver varias fotos de un producto en una galería | Foto grande con flechas anterior y siguiente, deslizar con el dedo, contador («2 de 5») y miniaturas; todo se maneja con teclado y lector de pantalla; la primera foto es la principal; al elegir una variante con foto propia, la galería muestra esa foto | A |
| HU-55 | Como cliente quiero ampliar una foto del producto | Vista a pantalla completa con flechas y teclado; se cierra con Escape o con un botón y el foco vuelve al lugar de donde salió | M |
| HU-56 | Como cliente quiero ver una frase y destacados breves del producto | Bajo el nombre: una frase de hasta 90 caracteres y hasta 5 viñetas de hasta 60 caracteres cada una; si el producto no los tiene, no se muestra el bloque | A |
| HU-57 | Como administrador quiero editar la frase y los destacados de un producto | Se editan en el formulario del producto; el servidor valida los límites; el cambio queda en la auditoría | M |
| HU-58 | Como cliente quiero conocer el crédito de las fotos | Página «Créditos de las fotos» con autor, licencia y enlace de origen de cada foto tomada de una fuente libre; enlace en el pie de página | M |
| HU-59 | Como cliente quiero contactar a la tienda por WhatsApp | Botón «Consultar por WhatsApp» en el detalle con un mensaje que nombra el producto, la variante elegida y el enlace; botón flotante «Escríbenos por WhatsApp» en la tienda (no en el checkout, el comprobante ni el panel); el número es el de la configuración de la tienda; sin número no se muestra | M |
| HU-60 | Como administrador quiero escribir al cliente por WhatsApp desde el panel | Botón «Escribir por WhatsApp» en el detalle del pedido y en el del cliente, con su celular (51 más 9 dígitos) y un saludo con su nombre y, en el pedido, su número; sin celular válido el botón queda deshabilitado | M |

---

## Feature 005: Servicio técnico

Pantallas de referencia en `docs/diseno/005-servicio-tecnico/`.

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-61 | Como cliente quiero solicitar la reparación de un equipo | Pide tipo de equipo, marca, modelo, descripción de la falla, accesorios que entrega, DNI del titular y local donde lo deja; errores por campo; al enviar recibe un código de seguimiento con formato `RS-000001` | A |
| HU-62 | Como cliente quiero consultar el estado de mi reparación | Con sesión, en «Mis reparaciones»; sin sesión, con el código y el correo o el DNI; muestra estado actual, línea de tiempo y cotización; si algún dato no coincide, el mensaje es el mismo | A |
| HU-63 | Como cliente quiero ver la línea de tiempo de mi reparación | Estados: Solicitada, Recibida, En diagnóstico, Cotizada, Aprobada, Rechazada, En reparación, Lista para recoger, Entregada; solo transiciones válidas; cada cambio con fecha, hora, autor y nota | A |
| HU-64 | Como técnico quiero registrar el diagnóstico y la cotización | Diagnóstico escrito, repuestos del catálogo y mano de obra, plazo estimado en días; el costo del diagnóstico sale de la configuración de la tienda y se descuenta del total si el cliente aprueba | A |
| HU-65 | Como cliente quiero aprobar o rechazar la cotización en línea | Botones «Aprobar» y «Rechazar» en la reparación con confirmación; si rechaza, solo paga el diagnóstico; la decisión queda en la línea de tiempo | A |
| HU-66 | Como técnico quiero un panel de reparaciones | Lista por estado con filtro por local y por técnico; asignar una reparación a un técnico; solo entra el personal con rol Técnico o Administrador, y el técnico no ve el resto del panel | A |
| HU-67 | Como cliente quiero pagar la reparación en línea cuando está lista | Botón «Pagar» con el pago de prueba de la tienda cuando la reparación está Lista para recoger; el pago queda en la reparación; si no pagó en línea, el personal registra el cobro en el local antes de entregar | M |
| HU-68 | Como cliente quiero conocer la garantía de la reparación | Al entregar un equipo reparado, garantía de 90 días con su fecha de vencimiento visible en la reparación | M |
| HU-69 | Como cliente quiero un aviso cuando cambia mi reparación | Aviso dentro de la app (HU-53) en cada cambio de estado hecho por el personal, que lleva a la reparación | M |

---

## Feature 006: Pasarela de pago de prueba

Pantallas de referencia en `docs/diseno/006-pasarela-pago/`.

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-70 | Como cliente quiero pagar con tarjeta en una pasarela segura con un flujo como el de las pasarelas reales | Pantalla «Pago seguro» indicada como modo de prueba; número, nombre del titular, vencimiento, CVV, tipo y número de documento; reconoce la marca (Visa, Mastercard, American Express) y muestra su ícono; valida el número (algoritmo de Luhn), que el vencimiento sea futuro y la longitud del CVV; errores por campo | A |
| HU-71 | Como cliente quiero elegir en cuántas cuotas pago | Opciones 1, 3, 6, 9 y 12 cuotas con el monto de cada cuota y el total; sin intereses; American Express y débito solo en 1 cuota | M |
| HU-72 | Como cliente quiero saber al instante si mi pago fue aprobado, quedó pendiente o fue rechazado | El resultado depende del nombre del titular, como en los entornos de prueba de las pasarelas: APRO aprobado, CONT pendiente, OTHE, FUND, SECU, EXPI y CALL rechazado con su mensaje propio; aprobado deja el pedido en Pagado; pendiente, en Pendiente de pago; un rechazo no crea pedido pagado y permite reintentar con otra tarjeta | A |
| HU-73 | Como cliente quiero que la pasarela nunca exponga una tarjeta real | Solo acepta las tarjetas de prueba publicadas en la ayuda de la pasarela; cualquier otro número se rechaza con «Esta pasarela es de prueba: usa una tarjeta de prueba»; nunca se guarda el número completo ni el CVV, solo la marca y los 4 últimos dígitos | A |
| HU-74 | Como cliente quiero una verificación de seguridad antes de confirmar el pago | Después de enviar la tarjeta aparece una verificación con un código de 6 dígitos que la pantalla de prueba muestra; 3 intentos; «Cancelar» vuelve al pago sin cobrar | M |
| HU-75 | Como cliente quiero pagar con Yape dentro de la misma pasarela | Celular de 9 dígitos y código de aprobación de 6 dígitos; el pedido queda en Pendiente de pago y se confirma en «Pagos por confirmar» (HU-36) | M |
| HU-76 | Como cliente quiero un comprobante del pago | Número de operación, fecha y hora, medio (por ejemplo «Visa •••• 6176»), cuotas y monto; visible en la confirmación, en Mis pedidos y para el administrador en el detalle del pedido | A |

---

## Feature 007: Locales y punto de venta

Pantallas de referencia en `docs/diseno/007-locales-pos/`.

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-77 | Como administrador quiero registrar los locales de R Cube | Nombre, dirección, distrito, horario, teléfono y estado activo; un local desactivado no vende ni aparece en la tienda; el local principal no se desactiva | A |
| HU-78 | Como administrador quiero manejar el stock por local | Cada producto y variante tiene stock por local; el stock total es la suma; ajustes por local con historial | A |
| HU-79 | Retirada | Transferir stock entre locales queda fuera de la versión mínima; el administrador ajusta cada local por separado | M |
| HU-80 | Como administrador quiero crear las cuentas del personal | Roles Cajero y Técnico asignados a un local; el personal entra solo a sus módulos | A |
| HU-81 | Como cajero quiero abrir mi caja antes de vender | Monto inicial en efectivo; sin caja abierta no se puede vender; una caja abierta por cajero | A |
| HU-82 | Como cajero quiero registrar una venta presencial | Buscar por nombre o SKU; agregar al ticket; cantidad limitada al stock de su local; total con IGV incluido calculado por el servidor | A |
| HU-83 | Como cajero quiero emitir boleta o factura | Boleta: DNI de 8 dígitos, obligatorio si el total supera S/ 700; factura: RUC de 11 dígitos que empieza en 10 o 20 con dígito verificador válido, razón social y dirección; serie por local (`B001`, `F001`) y correlativo sin saltos | A |
| HU-84 | Como cajero quiero cobrar en efectivo, con tarjeta o con Yape | Efectivo con monto recibido y vuelto; tarjeta con terminal simulado; Yape con código de operación; la venta descuenta el stock del local en una sola transacción | A |
| HU-85 | Como cajero quiero imprimir el comprobante | Formato ticket de 80 mm y A4: datos del emisor, cliente, productos, operación gravada, IGV 18 %, total en números y en letras y código QR; indica que es un documento de prueba sin validez tributaria | A |
| HU-86 | Como cajero quiero cerrar mi caja | Resumen por medio de pago, efectivo esperado frente al contado y diferencia; el cierre queda registrado | M |
| HU-87 | Como administrador quiero ver las ventas por local, cajero y día | Reporte filtrable que incluye ventas presenciales y en línea; exportación a CSV | M |
| HU-88 | Como cliente quiero recoger mi compra en el local que elija | En el checkout, retiro en tienda con la lista de locales que tienen stock de todo el carrito; el detalle del producto indica en cuántos locales está disponible | A |

---

## Feature 008: Catálogo y presentación profesional

| ID | Historia | Criterios de aceptación | P |
|---|---|---|---|
| HU-89 | Como visitante quiero encontrar más tipos de dispositivos electrónicos | Categorías nuevas Smartwatches, Audio, Monitores y PC de escritorio, además de Celulares, Laptops, Tablets y Accesorios; se ven en la portada y en el filtro del catálogo; al menos 3 productos de demostración en cada categoría nueva | A |
| HU-90 | Como visitante quiero ver la ficha técnica de un producto ordenada por secciones | Los datos se agrupan según la plantilla de su categoría (en celulares: Pantalla, Rendimiento, Cámaras, Batería, Conectividad y General); las secciones sin datos no se muestran; un dato que la plantilla no contempla aparece en «Otras características» | A |
| HU-91 | Como administrador quiero cargar la ficha técnica con la plantilla de la categoría | El formulario del producto muestra los campos de la plantilla de su categoría agrupados por sección y permite agregar datos propios; al guardar, la tienda muestra la ficha; el servidor rechaza datos repetidos; el cambio queda en la auditoría | A |
