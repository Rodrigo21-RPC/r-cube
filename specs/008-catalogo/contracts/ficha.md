# Contrato: ficha técnica

## API (sin rutas nuevas)

- `GET /api/catalog/products/:slug` devuelve, como hoy, `specs: { label, value }[]` y `category: { name, slug }`.
  La web agrupa con esos dos datos.
- `POST /api/admin/products` y `PATCH /api/admin/products/:id` reciben `specs` como hoy. Si hay dos datos con la
  misma clave responden 400 con `fields.specs = "El dato «Nombre» está repetido."` y no guardan nada.

## Interfaz

- Tienda: bloque «Especificaciones»; un encabezado por sección con datos; «Otras características» al final.
- Panel: bloque «Ficha técnica» con los campos de la plantilla agrupados y «Otras características» con
  «Agregar especificación».
