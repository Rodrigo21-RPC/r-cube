# Data model: Servicio técnico

Migración `drizzle/0005_servicio_tecnico.sql`. Solo agrega: el Worker anterior sigue funcionando.

## Tablas nuevas

### `store` (local)

| Columna | Tipo | Regla |
|---|---|---|
| `id` | text | clave primaria |
| `name`, `address`, `district`, `hours`, `phone` | text | obligatorios |
| `active` | boolean | por defecto verdadero |
| `is_main` | boolean | un solo local principal |
| `sort_order` | integer | orden de la lista |

### `repair` (reparación)

| Columna | Tipo | Regla |
|---|---|---|
| `id` | text | clave primaria |
| `code` | text | único, `RS-000001` |
| `user_id` | text | dueño |
| `store_id` | text | local de entrega |
| `device_type` | text | celular, laptop, tablet, smartwatch u otro |
| `device_brand`, `device_model` | text | 2 a 60 caracteres |
| `issue` | text | 10 a 1 000 caracteres |
| `accessories` | text | hasta 300 caracteres |
| `owner_dni` | text | 8 dígitos |
| `status` | text | ver estados |
| `technician_id` | text | opcional |
| `diagnosis` | text | vacío hasta cotizar |
| `approved` | boolean | decisión del cliente; nulo hasta que decide |
| `estimated_days` | integer | 1 a 60, opcional |
| `labor_cents`, `parts_cents`, `total_cents` | integer | no negativos |
| `diagnosis_fee_cents` | integer | copiado de la configuración al cotizar |
| `quoted_at`, `paid_at`, `delivered_at` | timestamptz | opcionales |
| `paid_cents` | integer | monto cobrado |
| `pay_method` | text | `card` o `local` |
| `card_last4` | text | solo con tarjeta |
| `warranty_until` | date | solo si se reparó |
| `created_at`, `updated_at` | timestamptz | ordenan las listas; por defecto la hora actual |

### `repair_part`

`id`, `repair_id`, `product_id`, `product_name`, `unit_price_cents`, `quantity` (mayor que cero).

### `repair_event`

`id`, `repair_id`, `from_status` (nulo en la creación), `to_status`, `actor_type` (`cliente`, `tecnico` o
`administrador`), `actor_user_id`, `note` (hasta 300), `created_at`.

### `correlative` (correlativos)

| Columna | Tipo | Regla |
|---|---|---|
| `name` | text | clave primaria; `repair` en esta feature |
| `last_value` | integer | último número entregado; empieza en 0 |

La migración inserta la fila `repair`.

## Cambios en tablas existentes

| Tabla | Cambio |
|---|---|
| `store_settings` | `diagnosis_fee_cents integer not null default 3000` |
| `stock_movement` | `repair_id` opcional; origen `reparacion` |
| `notification` | `order_id` y `order_number` opcionales; `repair_id` y `repair_code`; exactamente un destino |
| `user` | `role` admite `tecnico` (sin cambio de columna) |

## Estados y transiciones

`requested`, `received`, `diagnosing`, `quoted`, `approved`, `rejected`, `repairing`, `ready`, `delivered`.
La tabla de transiciones está en `plan.md` y en `docs/requisitos/REQUISITOS.md` sección 7.

## Invariantes

1. Una reparación tiene al menos un evento y el último coincide con su estado.
2. `total_cents = parts_cents + labor_cents`.
3. No hay `delivered` con monto pendiente.
4. `warranty_until` solo existe en reparaciones entregadas que pasaron por `approved`.
5. Un aviso apunta a un pedido o a una reparación, nunca a ambos.
