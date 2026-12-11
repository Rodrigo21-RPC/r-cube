# Tasks: Catálogo y presentación profesional

**Input**: Design documents from `/specs/008-catalogo/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ficha.md, quickstart.md

**Tests**: obligatorias por la constitución (principio VI). Cada prueba se escribe antes del código que
comprueba y se ejecuta una vez para verla fallar.

**Organization**: por historia de usuario. HU-90 (ficha) va antes que HU-89 (datos) en el código porque los
datos nuevos usan los nombres de campo de las plantillas.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otro archivo, sin dependencias abiertas)
- **[US1]**: HU-89, categorías y productos
- **[US2]**: HU-90, ficha técnica en la tienda
- **[US3]**: HU-91, plantilla en el panel

## Phase 1: Setup

**Purpose**: dejar la copia de trabajo aislada de la carpeta donde se desarrollan las otras features.

- [x] T001 Crear la rama `008-catalogo` y su copia de trabajo desde `main`, con respaldo `git bundle` previo
- [x] T002 Apuntar `DATABASE_URL` de `.env` y `.dev.vars` a la base `rcube_008` y crearla en el contenedor
- [x] T003 Apuntar `localConnectionString` de `wrangler.jsonc` a `rcube_008` solo en la copia, sin incluirlo en el commit
- [x] T004 Aplicar migraciones y datos de demostración con `npm run db:migrate` y `npm run db:seed`
- [x] T005 Registrar HU-89, HU-90 y HU-91 en `docs/requisitos/HISTORIAS-DE-USUARIO.md`
- [x] T006 Crear `docs/diseno/008-catalogo/.gitkeep`

**Checkpoint**: la copia arranca con su propia base y no toca la de la otra carpeta.

## Phase 2: Foundational

**Purpose**: reglas compartidas que usan las tres historias.

- [x] T007 Ajustar `tests/unit/traceability.test.ts` para admitir el tramo reservado HU-70 a HU-88: la lista
  esperada es HU-01 a HU-69 seguida de HU-89 a HU-91, con HU-19 como única retirada
- [x] T008 Escribir `tests/unit/spec-templates.test.ts` (HU-90, HU-91) con estos casos:
  - `labelKey` iguala «Batería», « bateria » y «BATERÍA»
  - ningún nombre de campo se repite dentro de una plantilla
  - `groupSpecs` respeta el orden de secciones y de campos
  - `groupSpecs` omite las secciones sin datos
  - los datos no previstos salen en «Otras características», en su orden de carga
  - categoría sin plantilla: un solo grupo sin título
  - lista vacía: ningún grupo
  - `duplicatedLabel` detecta repetidos con distinta capitalización
  - `splitSpecs` seguido de `joinSpecs` conserva todos los valores
  - cambiar de categoría no pierde ningún valor
  - `joinSpecs` descarta nombres o valores en blanco
- [x] T009 Ejecutar `npx vitest run --project unit` y confirmar que las pruebas nuevas fallan
- [x] T010 Crear `src/shared/spec-templates.ts` con `SPEC_TEMPLATES`, `OTHER_TITLE`, `labelKey`,
  `duplicatedLabel`, `groupSpecs`, `splitSpecs` y `joinSpecs`
- [x] T011 Ejecutar las pruebas unitarias y confirmar que pasan

**Checkpoint**: la agrupación está probada sin interfaz.

## Phase 3: User Story 2 - Ficha técnica ordenada (HU-90) (Priority: P1)

**Goal**: la ficha de cada producto se muestra por secciones.

**Independent Test**: abrir un celular y ver las secciones; abrir un accesorio y ver una lista simple.

### Tests for User Story 2

- [x] T012 [US2] Escribir en `e2e/ficha-tecnica.spec.ts` el recorrido HU-90: en «iPhone 15 Pro 256 GB» se
  ven los encabezados «Pantalla», «Rendimiento», «Cámaras» y «Batería»; en «Pasta térmica 4 g» no hay
  encabezados de sección; la página no se desplaza de lado

### Implementation for User Story 2

- [x] T013 [US2] Crear `src/web/components/SpecSheet.tsx`: título «Especificaciones», un encabezado de nivel 3
  y una tabla por grupo, valores largos que se parten, solo variables de tema
- [x] T014 [US2] Reemplazar la tabla de `src/web/pages/Product.tsx` por `SpecSheet` con la dirección de la
  categoría y los datos del producto

**Checkpoint**: HU-90 se comprueba en la tienda con los datos que ya existen.

## Phase 4: User Story 1 - Categorías y productos nuevos (HU-89) (Priority: P1)

**Goal**: ocho categorías, con tres productos en cada una de las nuevas.

**Independent Test**: portada con 8 categorías y 3 productos con foto en cada categoría nueva.

### Tests for User Story 1

- [x] T015 [US1] Actualizar `tests/api/seed.test.ts`: 8 categorías en orden, al menos 3 productos activos en
  `smartwatches`, `audio`, `monitores` y `pc-de-escritorio` (HU-89)
- [x] T016 [US1] Agregar a `tests/api/seed.test.ts` la carga aditiva: ejecutarla dos veces deja los mismos
  conteos y no borra pedidos (HU-89)
- [x] T017 [P] [US1] Actualizar `tests/unit/gallery-data.test.ts` a 49 productos activos, sin relajar las
  reglas de fotos, frase y destacados (HU-89)
- [x] T018 [US1] Ejecutar las pruebas y confirmar que fallan por falta de datos

### Implementation for User Story 1

- [x] T019 [US1] Agregar a `src/db/seed-data.ts` las categorías `cat-smartwatches`, `cat-audio`,
  `cat-monitores` y `cat-pc`, y sus marcas nuevas si hacen falta
- [x] T020 [US1] Elegir 12 modelos con foto de licencia libre en Wikimedia Commons con `npm run fotos:buscar`
- [x] T021 [US1] Agregar los 12 productos a `src/db/seed-data.ts` con datos que usan nombres de plantilla,
  precio, existencias (al menos uno agotado y uno con pocas unidades) y descripción
- [x] T022 [US1] Agregar a `src/db/gallery-data.ts` frase, destacados y tarjetas de los 12 productos; los
  números citados deben estar en sus datos
- [x] T023 [US1] Agregar las fotos con `npm run fotos:agregar`, generar tarjetas y archivos con
  `npm run fotos:tarjetas` y `npm run fotos:preparar`
- [x] T024 [US1] Crear `src/db/seed-catalog.ts` y el script `db:seed:catalogo` en `package.json`: inserta
  categorías, marcas, productos, fotos y stock inicial solo si faltan
- [x] T025 [US1] Añadir a `e2e/ficha-tecnica.spec.ts` el recorrido HU-89: la portada enlaza las categorías
  nuevas y «Audio» lista 3 productos

**Checkpoint**: la tienda muestra el surtido completo.

## Phase 5: User Story 3 - Plantilla en el panel (HU-91) (Priority: P2)

**Goal**: el administrador carga la ficha con los campos de la categoría.

**Independent Test**: crear un monitor, guardar y verlo agrupado en la tienda.

### Tests for User Story 3

- [x] T026 [US3] Escribir `tests/api/admin/product-specs.test.ts` (HU-91):
  - crear con dos datos de la misma clave responde 400 con el nombre repetido y no crea nada
  - editar con repetidos responde 400 y conserva los datos anteriores
  - crear y editar con datos válidos responde bien y queda en la auditoría
  - un cliente no puede cambiar la ficha
- [x] T027 [US3] Ejecutar la prueba de API y confirmar que falla
- [x] T028 [US3] Añadir a `e2e/ficha-tecnica.spec.ts` el recorrido HU-91: el administrador crea un producto en
  Monitores con campos de plantilla y un dato libre, y la tienda lo muestra agrupado

### Implementation for User Story 3

- [x] T029 [US3] Rechazar en `src/worker/routes/admin/products.ts` los nombres repetidos con el mensaje
  «El dato «Nombre» está repetido.», manteniendo los límites de 30 datos, 60 y 120 caracteres
- [x] T030 [US3] Crear `src/web/admin/components/SpecFields.tsx`: campos de plantilla por sección y datos
  libres bajo «Otras características»
- [x] T031 [US3] Usar `SpecFields` en `src/web/admin/pages/ProductForm.tsx`, conservando los valores al
  cambiar de categoría y mostrando el error del servidor en el bloque

**Checkpoint**: las tres historias funcionan juntas.

## Phase 6: Polish

- [x] T032 [P] Actualizar `specs/README.md` con la feature 008 y `README.md` con las categorías
- [x] T033 Ejecutar `npm run trazabilidad` y revisar que HU-89 a HU-91 tengan prueba
- [X] T034 Ejecutar `npm run check` en verde
- [X] T035 Ejecutar `npm run test:e2e` en un puerto propio y en verde
- [X] T036 Recorrer `quickstart.md` en claro y oscuro. Sobre la web publicada (11 de diciembre de 2026, solo lectura): 8 categorías
  en la portada, 3 productos en cada categoría nueva, secciones del iPhone 15 Pro y lista sin subtítulos de la pasta
  térmica, sin desplazamiento lateral a 320 px, en ambos temas. El alta con plantilla (HU-91) la cubren las pruebas
  de navegador, porque no se crean datos en producción.
- [x] T037 Revisar el diff (sin secretos y sin el cambio local de `wrangler.jsonc`), commit y push de la rama

## Dependencies

- Phase 1 antes que todo.
- Phase 2 bloquea las tres historias.
- HU-90 (Phase 3) no depende de HU-89.
- HU-89 (Phase 4) usa los nombres de campo de Phase 2.
- HU-91 (Phase 5) usa las plantillas de Phase 2 y puede ir antes o después de HU-89.
- Phase 6 al final.

```text
Setup ─> Foundational ─┬─> HU-90 ─┐
                       ├─> HU-89 ─┼─> Polish
                       └─> HU-91 ─┘
```

## Parallel Opportunities

- T017 es independiente de T015 y T016.
- La búsqueda de fotos (T020) puede avanzar mientras se escriben las pruebas del panel (T026).
- La documentación (T032) no depende del código de otra tarea.

## Implementation Strategy

1. **Mínimo demostrable**: Phase 2 y Phase 3 (ficha por secciones con los datos actuales).
2. **Segundo incremento**: Phase 4 (surtido nuevo).
3. **Tercer incremento**: Phase 5 (carga guiada en el panel).
4. Si el tiempo no alcanza, lo que no se termine sale de la rama y de las historias, no se entrega a medias.

## Trazabilidad

| Historia | Requisitos | Criterios | Tareas | Pruebas |
|---|---|---|---|---|
| HU-89 | FR-001 a FR-006 | SC-001, SC-006 | T015 a T025 | seed, gallery-data, ficha-tecnica |
| HU-90 | FR-007 a FR-013 | SC-002, SC-003, SC-005 | T008 a T014 | spec-templates, ficha-tecnica |
| HU-91 | FR-014 a FR-020 | SC-004 | T008, T010, T026 a T031 | product-specs, ficha-tecnica |

## Notes

- Ningún archivo de `drizzle/` cambia en esta feature.
- `wrangler.jsonc` solo se modifica en la copia local y se restaura antes del commit.
- No se fusiona a `main` ni se publica desde esta rama.
- T038 se agregó tras el análisis para cubrir SC-005.
- T034 a T036 (suites completas y recorrido manual) se ejecutan al fusionar; en la rama se corrieron las pruebas
  puntuales de la feature y de las pantallas que toca.

## Phase 7: Accesibilidad de las pantallas modificadas

- [x] T038 Añadir a `e2e/ficha-tecnica.spec.ts` la revisión con axe de la ficha de un celular y del
  formulario de producto, sin violaciones en móvil claro y escritorio oscuro (HU-90, HU-91, SC-005)

## Cobertura por requisito

| Requisito | Tareas | Cómo se comprueba |
|---|---|---|
| FR-001 | T019 | `seed.test.ts` compara los 8 nombres en orden |
| FR-002 | T021 | `seed.test.ts` cuenta 3 activos por categoría nueva |
| FR-003 | T021, T022 | `gallery-data.test.ts` exige frase y destacados respaldados |
| FR-004 | T023 | `gallery-data.test.ts` exige foto real, texto alternativo y crédito |
| FR-005 | T016, T021 | `seed.test.ts` repite la carga y busca agotados y ofertas |
| FR-006 | T025 | recorrido de la portada y del filtro |
| FR-007 | T008, T010 | prueba unitaria de las 7 plantillas |
| FR-008 | T008, T013 | orden de secciones y de campos |
| FR-009 | T008 | secciones vacías ausentes |
| FR-010 | T008 | datos libres al final y en su orden |
| FR-011 | T008, T012 | accesorio con una sola lista |
| FR-012 | T008 | claves sin tildes ni mayúsculas |
| FR-013 | T012, T038 | ancho de 320 píxeles y axe en ambos temas |
| FR-014 | T028, T030 | alta de un monitor desde el panel |
| FR-015 | T028, T030 | dato libre en el mismo alta |
| FR-016 | T008, T031 | ida y vuelta al cambiar de categoría |
| FR-017 | T008 | `joinSpecs` descarta vacíos |
| FR-018 | T026, T029 | respuesta 400 con el dato repetido |
| FR-019 | T026, T029 | límites sin cambios en el esquema de entrada |
| FR-020 | T026 | rol cliente rechazado y fila de auditoría |
