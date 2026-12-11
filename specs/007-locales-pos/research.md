# Research: Locales y punto de venta

| Decisión | Motivo | Alternativa descartada |
|---|---|---|
| El principal es total menos los demás locales | La suma siempre cuadra y no se migran datos | Una fila por local incluido el principal |
| `INSERT ... ON CONFLICT DO UPDATE` para series | Sin huecos y sin sembrar filas por local | Secuencia de PostgreSQL |
| Identificador de ticket único | Reintentos de red sin venta doble | Solo deshabilitar el botón |
| `uqr` para el QR | Sin dependencias y corre en el navegador | Codificador propio |
| Hash de contraseña existente para el personal | Mismo formato que valida el ingreso | Invitación por correo |

## Dígito verificador del RUC

Pesos 5, 4, 3, 2, 7, 6, 5, 4, 3, 2 sobre los diez primeros dígitos; resto de la suma entre 11;
el dígito es 11 menos el resto, y 10 y 11 se escriben como 0 y 1.

## Operación gravada

`base = round(total / 1.18)` e `igv = total - base`, como en los pedidos (RN-14).
