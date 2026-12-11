# Implementation Plan: Catálogo y presentación profesional

**Branch**: `008-catalogo` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-catalogo/spec.md` (HU-89, HU-90, HU-91)

## Summary

Se agregan cuatro categorías con doce productos de demostración, la ficha técnica pasa a mostrarse por
secciones según la categoría y el formulario del panel ofrece los campos de esa plantilla. La decisión
central es que las plantillas viven en el código compartido y que los datos siguen guardados como la lista de
pares nombre y valor que ya existe: la agrupación se calcula al mostrar. Así no hay migración de base de
datos, no se mueve ningún dato existente y la rama no choca con las migraciones de la pasarela de pago ni del
correlativo de pedidos, que se desarrollan en paralelo.

## Technical Context

**Language/Version**: TypeScript estricto (Node 24 para las herramientas; runtime de Workers para la API).

**Primary Dependencies**: React 19 con Vite, React Router, TanStack Query, React Hook Form, Tailwind CSS,
Hono, Zod, Drizzle ORM. No se agrega ninguna dependencia.

**Storage**: PostgreSQL. Se usa la columna `product.specs` (JSON) tal como está. Sin cambios de esquema.

**Testing**: Vitest (proyectos `unit` y `api`) y Playwright (móvil claro y escritorio oscuro) con axe.

**Target Platform**: Cloudflare Workers con Hyperdrive hacia Neon; navegadores móviles y de escritorio.

**Project Type**: Aplicación web con un solo Worker que sirve la web y la API.

**Performance Goals**: la ficha se agrupa en memoria sobre un máximo de 30 datos; no agrega consultas ni
peticiones. Las fotos nuevas pesan hasta 200 KB y miden hasta 1 200 píxeles, como las existentes.

**Constraints**: ancho mínimo de 320 píxeles sin desplazamiento lateral; contraste AA en ambos temas; límite
de CPU del plan gratuito; datos de producción solo de demostración.

**Scale/Scope**: 8 categorías, 49 productos activos, 7 plantillas, 2 pantallas modificadas.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Evidencia |
|---|---|---|
| I. Simplicidad | Plantillas como constante en el código; sin tabla nueva, sin editor de plantillas, sin dependencias | `src/shared/spec-templates.ts` |
| II. Idioma y mercado | Secciones, campos y mensajes en español de Perú; precios en céntimos con IGV | Pruebas unitarias y de API |
| III. Cero alcance fantasma | HU-89 a HU-91 escritas antes de especificar; comparador, filtros y presentación destacada quedan fuera | `docs/requisitos/HISTORIAS-DE-USUARIO.md` |
| IV. Verificable sin código | Cada escenario se comprueba en la tienda o en el panel | `quickstart.md` |
| V. Datos y pagos | No se tocan pagos; no se agregan datos personales | Diff de la rama |
| VI. Pruebas primero | Pruebas de agrupación, de datos repetidos y de datos de demostración antes del código | `tasks.md`, fases 2 a 5 |
| VII. Integridad | El stock inicial de los productos nuevos entra por el mismo registro de movimientos | `tests/api/seed.test.ts` |
| VIII. Cloudflare | Solo código que ya corre en Workers; sin sistema de archivos en el Worker | `npm run build` |
| IX. Experiencia cuidada | Secciones con encabezado, valores largos que se parten, errores por dato | `e2e/ficha-tecnica.spec.ts` |
| X. Tema claro y oscuro | Solo variables de tema existentes; ningún color nuevo | `npm run contrast` |
| XI. Trazabilidad | Cada tarea y cada prueba nombra su HU | `npm run trazabilidad` |
| XII. Datos personales | Sin cambios en datos de personas | No aplica |
| XIII. Documentos y evidencia | spec, plan y tasks superan las 200 líneas con contenido verificable | `wc -l` |

**Resultado antes del diseño**: sin violaciones.

**Excepción declarada**: la numeración de historias salta de HU-69 a HU-89 mientras las features de pago y de
locales no estén fusionadas. `tests/unit/traceability.test.ts` admite ese tramo reservado de forma explícita
y vuelve a exigir numeración contigua al fusionar (ver «Fusión con las ramas paralelas»).

**Resultado después del diseño**: sin violaciones adicionales. El diseño no introduce capas, interfaces ni
configuración para un único caso de uso.

## Project Structure

### Documentation (this feature)

```text
specs/008-catalogo/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ficha.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── shared/
│   └── spec-templates.ts        # nuevo: plantillas, agrupación, separación y unión de datos
├── web/
│   ├── components/
│   │   └── SpecSheet.tsx        # nuevo: ficha por secciones en la tienda
│   ├── pages/Product.tsx        # usa SpecSheet
│   └── admin/
│       ├── components/SpecFields.tsx  # nuevo: campos de plantilla en el formulario
│       └── pages/ProductForm.tsx      # usa SpecFields
├── worker/
│   └── routes/admin/products.ts # rechaza nombres de dato repetidos
└── db/
    ├── seed-data.ts             # 4 categorías y 12 productos
    ├── gallery-data.ts          # frase, destacados y fotos de los 12
    └── seed-catalog.ts          # nuevo: agrega lo nuevo sin borrar nada (producción)

tests/
├── unit/spec-templates.test.ts  # nuevo
├── unit/gallery-data.test.ts    # 49 productos activos
├── unit/traceability.test.ts    # tramo reservado
├── api/admin/product-specs.test.ts  # nuevo
└── api/seed.test.ts             # 8 categorías y carga aditiva

e2e/ficha-tecnica.spec.ts        # nuevo
public/img/productos/galeria/    # fotos y tarjetas de los 12 productos
```

**Structure Decision**: se respeta la estructura del repositorio. La lógica de la ficha va en `src/shared`
porque la usan la tienda, el panel, la API y los datos de demostración; las dos vistas quedan en componentes
propios para que `Product.tsx` y `ProductForm.tsx` crezcan lo mínimo.

## Diseño

### Plantillas

Una constante indexa por la dirección interna de la categoría (`celulares`, `laptops`, `tablets`,
`smartwatches`, `audio`, `monitores`, `pc-de-escritorio`). Cada entrada es una lista ordenada de secciones y
cada sección una lista ordenada de nombres de campo. La dirección interna no cambia al renombrar una
categoría, por lo que la plantilla sobrevive a esa edición.

### Operaciones compartidas

| Función | Entrada | Salida | Uso |
|---|---|---|---|
| `labelKey` | nombre de dato | clave sin tildes, sin mayúsculas y sin espacios sobrantes | comparar nombres |
| `duplicatedLabel` | lista de datos | primer nombre repetido o nada | API del panel |
| `groupSpecs` | categoría y datos | secciones con datos, en orden | ficha de la tienda |
| `splitSpecs` | categoría y datos | valores de plantilla y datos libres | abrir el formulario |
| `joinSpecs` | categoría, valores y libres | lista de datos sin vacíos | guardar el formulario |

Cambiar de categoría en el formulario es `joinSpecs` con la anterior seguido de `splitSpecs` con la nueva, de
modo que ningún valor escrito se pierde (FR-016).

### Ficha en la tienda

`SpecSheet` conserva el título «Especificaciones» y el aspecto de tabla actual. Cada sección tiene un
encabezado de nivel 3 y su propia tabla; los datos libres van en «Otras características». Cuando la categoría
no tiene plantilla o solo hay datos libres, se muestra una tabla sin subtítulos (FR-011). Sin datos no se
dibuja nada.

### Formulario del panel

`SpecFields` recibe la plantilla y los valores. Dibuja un grupo por sección con sus campos rotulados y, debajo,
los datos libres con nombre y valor, que son los que ya existían. El nombre del dato de plantilla no se
escribe. El mensaje de dato repetido que devuelve el servidor se muestra sobre el bloque.

### Datos de demostración

Cuatro categorías con tres productos cada una. Cada producto sigue las reglas de la galería de la feature 004:
frase, de tres a cinco destacados respaldados por sus datos, al menos una foto con licencia libre y su
crédito, y las tres tarjetas generadas. El script aditivo inserta categorías, productos, fotos y movimiento de
stock inicial solo si no existen, para poder cargar producción sin borrar pedidos ni cuentas.

## Estrategia de pruebas

| Nivel | Archivo | Qué comprueba | HU |
|---|---|---|---|
| Unitaria | `tests/unit/spec-templates.test.ts` | orden de secciones, vacías ocultas, libres al final, tildes y mayúsculas, ida y vuelta al cambiar de categoría, repetidos | HU-90, HU-91 |
| Unitaria | `tests/unit/gallery-data.test.ts` | fotos, frase y destacados de los 49 productos | HU-89 |
| API | `tests/api/admin/product-specs.test.ts` | repetidos rechazados, límites, rol, auditoría | HU-91 |
| API | `tests/api/seed.test.ts` | 8 categorías, 3 productos por categoría nueva, carga aditiva repetible | HU-89 |
| Navegador | `e2e/ficha-tecnica.spec.ts` | categorías en la portada, ficha por secciones, alta desde el panel | HU-89, HU-90, HU-91 |
| Navegador | pruebas existentes | accesibilidad, ancho mínimo y flujo de compra siguen en verde | SC-005, SC-006 |

## Riesgos y mitigaciones

| Riesgo | Efecto | Mitigación |
|---|---|---|
| Un archivo libre no existe para un modelo nuevo | Producto sin foto real | Elegir modelos con foto disponible en Wikimedia Commons antes de escribir sus datos |
| Commons limita las descargas (error 429) | La preparación de fotos se detiene | Preparar producto por producto con `--solo` y reintentar |
| Pruebas que cuentan 4 categorías o 37 productos | Rojo en la suite | Actualizar esas cifras en la tarea de datos, sin relajar las reglas |
| Dos copias comparten el contenedor de PostgreSQL | Una pisa los datos de la otra | Base `rcube_008` propia para esta copia |
| Dos servidores de navegador en el mismo puerto | Se prueba el código equivocado | Puerto propio para las pruebas de esta copia |
| La carga de producción con el script completo borra pedidos | Pérdida de datos de demostración | Usar el script aditivo y respaldar antes |

## Fusión con las ramas paralelas

1. Fusionar primero el correlativo de pedidos y las features de pago y locales, si entran.
2. Traer `main` a esta rama y resolver `seed-data.ts` conservando ambos bloques.
3. Renumerar HU-89 a HU-91 al número que siga al último vigente y quitar el tramo reservado de la prueba de
   trazabilidad.
4. Ejecutar `npm run trazabilidad`, `npm run check` y `npm run test:e2e`.

No hay migraciones que regenerar en esta rama.

## Despliegue

Tras fusionar: respaldo de la base, `npm run db:seed:catalogo` contra la base publicada, `npm run deploy` y
comprobación de `/api/health`, de la portada con 8 categorías y de una ficha por secciones. El orden es seguro
porque el código publicado hoy ya muestra categorías y productos nuevos como cualquier otro.

## Complexity Tracking

No aplica: no hay violaciones de la constitución que justificar.
