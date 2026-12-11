# Data Model: Locales y punto de venta

## Cambios en tablas existentes

| Tabla | Columna | Detalle |
|---|---|---|
| `user` | `role` | suma `cajero` |
| `user` | `store_id` | local del cajero o técnico; vacío en los demás |
| `store` | `series_number` | entero mayor que 0, único: define `B00n` y `F00n` |
| `orders` | `pickup_store_id` | local elegido en un recojo |
| `stock_movement` | `store_id` | local afectado; vacío equivale al principal |

## `store_stock`

`store_id`, `product_id`, `variant_id` (vacío si el producto no tiene variantes), `quantity` no
negativa. Una fila por local no principal y producto o variante (dos índices únicos parciales).
Invariante: la suma de filas nunca supera el total; el resto es del local principal.

## `cash_session`

`id`, `store_id`, `user_id`, `opening_cents` ≥ 0, `opened_at`, `closed_at`, `counted_cents`,
`expected_cents`, `difference_cents`. Índice único: una sin cerrar por usuario. Estados: abierta
a cerrada, sin vuelta atrás.

## `sale`

`id`, `request_id` único, `session_id`, `store_id`, `user_id`, `total_cents`, `payment_method`
(`cash`, `card`, `yape`), `received_cents`, `change_cents`, `reference`, `doc_type` (`boleta`,
`factura`), `series`, `number`, `customer_document`, `customer_name`, `customer_address`,
`created_at`. Único: `series` con `number`.

## `sale_item`

`id`, `sale_id`, `product_id`, `variant_id`, `name`, `variant_label`, `sku`, `unit_price_cents`,
`quantity` > 0. Los textos y precios quedan congelados (RN-07).
