# Modelo de datos (migración 0007)

## payment_intent (nueva)

| Campo | Regla |
|---|---|
| id | texto, clave |
| user_id | dueño, obligatorio |
| purpose | `order` o `repair` |
| repair_id | solo si purpose = `repair` |
| brand | `visa`, `mastercard` o `amex` |
| last4 | 4 dígitos |
| installments | 1, 3, 6, 9 o 12 |
| holder | `APRO`, `CONT`, `OTHE`, `FUND`, `SECU`, `EXPI`, `CALL` u `OTRO` |
| code | 6 dígitos |
| attempts | 0 a 3 |
| status | `open`, `used` o `cancelled` |
| expires_at | creación + 10 minutos |

Transiciones: `open` → `used` (código correcto) o `cancelled` (tercer error). No hay vuelta atrás.

## payment (columnas nuevas, nulas en pagos anteriores)

`card_brand`, `installments`, `operation_number` (único).

## repair (columnas nuevas)

`card_brand`, `installments`, `operation_number`.

## correlative

Fila nueva `operation`, desde 0. Formato `OP-000001`.
