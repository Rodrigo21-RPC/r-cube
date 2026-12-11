# Data Model: Catálogo y presentación profesional

Sin cambios de esquema ni migraciones.

## Categoría (existente)

Filas nuevas:

| id | nombre | dirección interna | orden |
|---|---|---|---|
| `cat-smartwatches` | Smartwatches | `smartwatches` | 5 |
| `cat-audio` | Audio | `audio` | 6 |
| `cat-monitores` | Monitores | `monitores` | 7 |
| `cat-pc` | PC de escritorio | `pc-de-escritorio` | 8 |

## Producto (existente)

`specs`: lista de hasta 30 elementos `{ label, value }`; `label` de 1 a 60 caracteres y `value` de 1 a 120.
Regla nueva: no hay dos `label` con la misma clave (sin tildes ni mayúsculas).

## Plantilla de ficha (en código)

`Record<direcciónDeCategoría, { title: string; fields: string[] }[]>`

| Categoría | Secciones |
|---|---|
| celulares, tablets | Pantalla, Rendimiento, Cámaras, Batería, Conectividad, General |
| laptops | Pantalla, Rendimiento, Batería, Conectividad, General |
| smartwatches | Pantalla, Salud y deporte, Batería, Conectividad, General |
| audio | Sonido, Batería, Conectividad, General |
| monitores | Pantalla, Conectividad, General |
| pc-de-escritorio | Rendimiento, Conectividad, General |

Un nombre de campo pertenece a una sola sección dentro de su plantilla.
