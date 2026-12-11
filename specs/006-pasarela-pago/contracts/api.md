# Contratos

## POST /api/payments/card (cliente)

Entrada: `{ number, holder, expMonth, expYear, cvv, documentType: "DNI"|"CE"|"RUC", document, installments, repairCode? }`.
Salida 201: `{ intentId, brand, last4, testCode }` (`testCode` se muestra porque es una pasarela de prueba).
Errores 400 `VALIDATION` por campo; número no publicado: «Esta pasarela es de prueba: usa una tarjeta de prueba».
Con `repairCode`, la reparación debe ser del cliente y tener saldo por pagar.

## POST /api/checkout/orders

`payment` con tarjeta: `{ method: "card", intentId, code }`.
Yape de la pasarela: `{ method: "yape_plin", phone, operationCode }` con celular de 9 dígitos y código de 6.

| Caso | Respuesta |
|---|---|
| Código incorrecto, quedan intentos | 400 `VALIDATION` en `payment.code` |
| Tercer error, vencida, usada o ajena | 409 `VERIFICATION_FAILED` |
| Titular con rechazo | 402 `CARD_REJECTED` con el motivo |
| `APRO` | 201, pedido Pagado |
| `CONT` | 201, pedido Pendiente de pago |

## POST /api/repairs/:code/pay

Entrada: `{ intentId, code }`. Mismos errores; `CONT` responde 402 `PAYMENT_PENDING` sin registrar nada.

## Detalle de pedido y de reparación

`payment` añade `cardBrand`, `installments`, `operationNumber` y `paidAt`.
