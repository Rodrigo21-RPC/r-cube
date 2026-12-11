# Research: Catálogo y presentación profesional

## R1. Dónde viven las plantillas

- **Decisión**: constante en `src/shared/spec-templates.ts`, indexada por la dirección interna de la categoría.
- **Por qué**: son 7 plantillas fijas, las usan la tienda, el panel, la API y los datos de demostración, y no
  hay historia que pida editarlas.
- **Descartado**: tabla `spec_template` con editor en el panel (migración, pantallas y pruebas sin historia).

## R2. Cómo se guarda la ficha

- **Decisión**: la lista de pares nombre y valor que ya existe en `product.specs`; la sección se calcula.
- **Por qué**: sin migración, sin conversión de los datos de 38 productos y sin choques con ramas paralelas.
- **Descartado**: objeto anidado por sección (obliga a migrar y duplica la plantilla en cada producto).

## R3. Cómo se reconoce un campo

- **Decisión**: comparar sin tildes, sin mayúsculas y sin espacios sobrantes.
- **Por qué**: los datos antiguos y los escritos a mano varían en eso.
- **Descartado**: sinónimos («SSD» como «Almacenamiento»), porque cambian el nombre que el administrador puso.

## R4. Fotos de los productos nuevos

- **Decisión**: archivos con licencia libre de Wikimedia Commons con las herramientas `fotos:*` existentes.
- **Por qué**: la galería ya exige autor, licencia y enlace, y la página de créditos los muestra.
- **Descartado**: imágenes de tiendas ajenas (sin licencia) e ilustraciones propias (menos creíbles).

## R5. Carga en producción

- **Decisión**: script aditivo `src/db/seed-catalog.ts`.
- **Por qué**: el script completo vacía las tablas; la base publicada ya tiene pedidos de demostración.
