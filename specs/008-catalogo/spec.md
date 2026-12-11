# Feature Specification: Catálogo y presentación profesional (R Cube)

**Feature Branch**: `008-catalogo`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "Catálogo y presentación profesional: categorías nuevas con productos de
demostración, ficha técnica por secciones según la categoría y su edición en el panel. HU-89 a HU-91."

## Contexto

La tienda vende celulares, laptops, tablets y accesorios. La constitución describe R Cube como una tienda
de dispositivos electrónicos que también ofrece relojes, audio, monitores y computadoras, pero esas
categorías no existen todavía. Además, la ficha de un producto es hoy una lista plana de pares de nombre y
valor, sin orden ni agrupación, y el administrador escribe cada nombre a mano, con lo que dos productos de
la misma categoría pueden llamar distinto al mismo dato (por ejemplo «SSD» y «Almacenamiento»).

Esta feature completa el surtido, ordena la ficha técnica y guía su carga. No cambia precios, carrito,
pago, pedidos, reparaciones ni stock.

**Fuera del alcance** (no se especifica ni se construye): comparador de productos, filtros por
especificación, presentación destacada con cifras grandes, cuotas, plazo de entrega y garantía junto al
precio, y rediseño de la identidad visual. Esas ideas quedan propuestas para una feature posterior y no
tienen historia en esta.

## Clarifications

### Session 2026-12-11

- Q: ¿Quién define las plantillas de ficha? → A: Vienen fijas con la tienda; el administrador no las edita.
- Q: ¿Qué categorías tienen plantilla? → A: Las siete de equipos; accesorios y repuestos usa la lista simple.
- Q: ¿Qué pasa con un dato que la plantilla no contempla? → A: Se conserva y se muestra en «Otras características».
- Q: ¿Los datos de la plantilla son obligatorios al guardar? → A: No; todos son opcionales y los vacíos no se guardan.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Encontrar más tipos de dispositivos (HU-89) (Priority: P1)

Un visitante que busca un reloj, unos audífonos, un monitor o una computadora de escritorio los encuentra
en la tienda con su propia categoría, igual que hoy encuentra un celular.

**Why this priority**: sin las categorías no hay productos nuevos que mostrar ni fichas que ordenar; es la
mejora que el visitante ve primero.

**Independent Test**: abrir la portada sin sesión, ver las ocho categorías, entrar en cada categoría nueva y
ver al menos tres productos con foto, nombre, precio y disponibilidad.

**Acceptance Scenarios**:

1. **Given** un visitante en la portada, **When** mira la sección de categorías, **Then** ve Celulares,
   Laptops, Tablets, Accesorios y repuestos, Smartwatches, Audio, Monitores y PC de escritorio, cada una con
   una imagen.
2. **Given** la portada, **When** elige «Smartwatches», **Then** llega al catálogo filtrado por esa categoría
   y ve al menos tres relojes.
3. **Given** el catálogo, **When** abre el filtro de categorías, **Then** aparecen las cuatro categorías
   nuevas junto a las anteriores.
4. **Given** el catálogo filtrado por «Audio», **When** combina el filtro con una marca o un rango de precio,
   **Then** los filtros actúan juntos y la dirección de la página los conserva.
5. **Given** una categoría nueva, **When** el visitante abre uno de sus productos, **Then** ve fotos, precio
   con IGV, disponibilidad, descripción, frase y destacados como en cualquier otro producto.
6. **Given** un producto de una categoría nueva con existencias, **When** lo agrega al carrito y compra,
   **Then** el flujo de compra funciona igual que con un celular.
7. **Given** una búsqueda por el nombre de un producto nuevo, **When** la envía, **Then** el producto aparece
   en los resultados sin importar mayúsculas ni tildes.

---

### User Story 2 - Ver la ficha técnica ordenada (HU-90) (Priority: P1)

Un visitante compara características leyendo la ficha de un producto, que agrupa los datos en secciones
reconocibles según el tipo de equipo en lugar de una lista mezclada.

**Why this priority**: es lo que distingue una tienda de tecnología de una lista de precios, y usa los datos
que los productos ya tienen.

**Independent Test**: abrir un celular y ver sus datos agrupados bajo «Pantalla», «Rendimiento», «Cámaras» y
«Batería»; abrir un accesorio y ver sus datos en una sola lista, sin secciones vacías.

**Acceptance Scenarios**:

1. **Given** un celular con pantalla, almacenamiento, cámara y batería, **When** el visitante abre su ficha,
   **Then** bajo «Especificaciones» ve las secciones «Pantalla», «Rendimiento», «Cámaras» y «Batería», en ese
   orden, cada una con sus datos.
2. **Given** un celular sin datos de conectividad, **When** abre su ficha, **Then** no aparece la sección
   «Conectividad» ni un encabezado vacío.
3. **Given** un producto con un dato que la plantilla de su categoría no contempla, **When** abre la ficha,
   **Then** el dato aparece al final, en «Otras características».
4. **Given** un producto de una categoría sin plantilla (accesorios), **When** abre la ficha, **Then** ve sus
   datos en una sola lista bajo «Especificaciones», sin subtítulo «Otras características».
5. **Given** un producto sin ningún dato técnico, **When** abre la ficha, **Then** no aparece el bloque de
   especificaciones.
6. **Given** una ficha en una pantalla de 320 píxeles, **When** el visitante la lee, **Then** los datos se ven
   completos, sin desplazamiento lateral, aunque un valor sea largo.
7. **Given** la ficha en tema claro y en tema oscuro, **When** cambia de tema, **Then** los títulos y valores
   se leen con contraste suficiente en ambos.
8. **Given** una persona que usa lector de pantalla, **When** recorre la ficha, **Then** cada sección se
   anuncia con su título y cada dato con su nombre y su valor.

---

### User Story 3 - Cargar la ficha con la plantilla de la categoría (HU-91) (Priority: P2)

El administrador, al crear o editar un producto, ve los campos que corresponden a su categoría ya
nombrados y agrupados, y solo escribe los valores. Si necesita un dato que no está previsto, lo agrega.

**Why this priority**: evita nombres distintos para el mismo dato y ahorra escritura; depende de que las
plantillas ya existan para la tienda.

**Independent Test**: crear un monitor desde el panel rellenando dos campos de su plantilla, guardarlo y ver
esos datos agrupados en la tienda.

**Acceptance Scenarios**:

1. **Given** el formulario de producto nuevo con la categoría «Monitores», **When** el administrador lo mira,
   **Then** ve los campos de la plantilla de monitores agrupados por sección.
2. **Given** el formulario, **When** cambia la categoría a «Celulares», **Then** los campos cambian a los de
   celulares y los valores ya escritos cuyo nombre existe en la nueva plantilla se conservan en su campo.
3. **Given** un valor escrito que la nueva plantilla no contempla, **When** cambia de categoría, **Then** el
   dato no se pierde: aparece en «Otras características» con su nombre.
4. **Given** campos de plantilla en blanco, **When** guarda, **Then** esos datos no se almacenan ni aparecen
   en la tienda.
5. **Given** un producto existente con datos, **When** abre su edición, **Then** cada dato aparece en el campo
   que le corresponde y los no previstos aparecen en «Otras características».
6. **Given** dos datos con el mismo nombre, sin importar mayúsculas ni tildes, **When** guarda, **Then** el
   servidor lo rechaza con un mensaje que nombra el dato repetido y no se guarda nada.
7. **Given** un cambio en la ficha, **When** se guarda, **Then** queda registrado en la auditoría del panel.
8. **Given** una persona con rol cliente o técnico, **When** intenta cambiar la ficha, **Then** el sistema no
   se lo permite.

---

### Edge Cases

- Un dato escrito con otra capitalización o sin tilde («bateria», «RAM», «ram») se reconoce como el mismo
  campo de la plantilla y se muestra con el nombre oficial de la plantilla en la sección correcta.
- Un valor con 120 caracteres sin espacios se parte en varias líneas y no ensancha la página.
- Un producto con 30 datos (el máximo) se muestra completo; el dato 31 se rechaza al guardar.
- Una categoría creada por el administrador después de esta feature no tiene plantilla: sus productos usan
  la lista simple y el formulario ofrece solo datos libres.
- Una categoría cuyo nombre se edita conserva su plantilla, porque la plantilla depende de la dirección
  interna de la categoría y esa no cambia al renombrar.
- Una categoría desactivada deja de verse en la tienda con sus productos, como ocurre hoy.
- Un producto que cambia de categoría conserva todos sus datos.
- Un producto con variantes muestra la misma ficha para todas sus variantes; la capacidad elegida se sigue
  viendo en el selector de variantes.
- Un visitante que llega a una categoría sin resultados por los filtros ve el estado vacío con el botón para
  limpiar filtros.
- Si la ficha de un producto no se puede cargar, la pantalla muestra el error con opción de reintentar, como
  el resto del detalle.

## Requirements *(mandatory)*

### Functional Requirements

**Categorías y surtido (HU-89)**

- **FR-001**: La tienda MUST ofrecer las categorías Smartwatches, Audio, Monitores y PC de escritorio además
  de Celulares, Laptops, Tablets y Accesorios y repuestos.
- **FR-002**: Cada categoría nueva MUST tener al menos tres productos activos de demostración.
- **FR-003**: Cada producto nuevo MUST tener nombre, marca, precio en soles con IGV, existencias,
  descripción, frase destacada, de tres a cinco destacados y datos técnicos de su plantilla.
- **FR-004**: Cada producto nuevo MUST mostrar fotos que se sirven desde la propia tienda, con texto
  alternativo en español y, cuando la foto es de terceros, su autor y licencia en la página de créditos.
- **FR-005**: Los datos de demostración MUST seguir incluyendo productos agotados, con pocas unidades y en
  oferta, y MUST poder cargarse varias veces con el mismo resultado.
- **FR-006**: Las categorías nuevas MUST aparecer en la portada, en el filtro del catálogo y en la gestión de
  categorías del panel, sin pantallas aparte.

**Ficha técnica (HU-90)**

- **FR-007**: El sistema MUST definir una plantilla de ficha para Celulares, Laptops, Tablets, Smartwatches,
  Audio, Monitores y PC de escritorio, con secciones ordenadas y campos ordenados dentro de cada sección.
- **FR-008**: La ficha MUST agrupar cada dato en la sección de su campo, respetando el orden de la plantilla.
- **FR-009**: La ficha MUST omitir las secciones sin datos.
- **FR-010**: Los datos que la plantilla no contempla MUST mostrarse al final en «Otras características», en
  el orden en que fueron cargados.
- **FR-011**: En categorías sin plantilla, la ficha MUST mostrar una sola lista sin subtítulos.
- **FR-012**: El reconocimiento de un dato como campo de la plantilla MUST ignorar mayúsculas, tildes y
  espacios sobrantes.
- **FR-013**: La ficha MUST ser legible a 320 píxeles de ancho, en ambos temas y con lector de pantalla.

**Panel (HU-91)**

- **FR-014**: El formulario de producto MUST mostrar los campos de la plantilla de la categoría elegida,
  agrupados por sección y con el nombre del dato como etiqueta.
- **FR-015**: El formulario MUST permitir agregar, editar y quitar datos libres además de los de la
  plantilla.
- **FR-016**: Al cambiar de categoría, el formulario MUST conservar todos los valores escritos.
- **FR-017**: Los campos de plantilla en blanco MUST no guardarse.
- **FR-018**: El servidor MUST rechazar nombres de dato repetidos, ignorando mayúsculas y tildes, con un
  mensaje que identifique el dato.
- **FR-019**: El servidor MUST mantener los límites actuales: hasta 30 datos, nombre de hasta 60 caracteres y
  valor de hasta 120.
- **FR-020**: Solo el administrador MUST poder cambiar la ficha, y el cambio MUST quedar en la auditoría.

### Key Entities *(include if feature involves data)*

- **Categoría**: grupo de productos con nombre, dirección interna, orden y estado. Se agregan cuatro.
- **Producto**: ya existe; conserva su lista de datos técnicos como pares de nombre y valor.
- **Plantilla de ficha**: lista fija de secciones y campos asociada a una categoría por su dirección interna.
  La define la tienda; el administrador no la edita en esta feature.
- **Sección de ficha**: título y datos que se muestran juntos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: La portada muestra 8 categorías y cada una de las 4 nuevas contiene al menos 3 productos.
- **SC-002**: El 100 % de los productos de las siete categorías con plantilla muestran sus datos agrupados,
  sin secciones vacías.
- **SC-003**: Ningún dato de los productos que ya existían desaparece de su ficha tras el cambio.
- **SC-004**: Un administrador carga la ficha de un producto nuevo sin escribir ningún nombre de dato cuando
  todos sus datos están en la plantilla.
- **SC-005**: La ficha y el formulario no producen desplazamiento lateral a 320 píxeles y no tienen
  violaciones de accesibilidad en las comprobaciones automáticas, en ambos temas.
- **SC-006**: Las comprobaciones automáticas del proyecto siguen en verde tras agregar la feature.

## Assumptions

- Los datos técnicos de demostración son orientativos y no sustituyen la ficha del fabricante.
- Las fotos de los productos nuevos salen de archivos con licencia libre, con su crédito, igual que las de la
  galería existente.
- Los nombres de dato que ya usan los productos (Pantalla, RAM, Almacenamiento, SSD, GPU, Cámara, Batería,
  Resistencia, Garantía) forman parte de las plantillas, para que nada quede en «Otras características» sin
  necesidad.
- Las plantillas son fijas; editarlas desde el panel no forma parte de esta feature.
- No cambia la estructura de los datos guardados, de modo que la feature convive con las que se desarrollan
  en paralelo sin migración propia.
- La numeración HU-89 a HU-91 deja reservado el tramo HU-70 a HU-88 para la pasarela de pago y los locales.
  Al fusionar, si esas features no entran, las historias se renumeran de forma correlativa.

## Dependencias

- Catálogo, filtros y detalle de producto (feature 001).
- Panel de productos y auditoría (feature 002).
- Galería, frase, destacados y créditos de fotos (feature 004).

## Diseño de referencia

Las pantallas de referencia van en `docs/diseno/008-catalogo/`. La feature se construye con los componentes y
variables de tema que ya existen.
