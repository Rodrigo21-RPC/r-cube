# Cómo comprobarlo

1. `npm run db:migrate && npm run db:seed && npm run dev`.
2. Ingresar como cliente, agregar un producto y elegir «Pago seguro».
3. Visa 4009 1753 3280 6176, titular `APRO`, 11/30, CVV 123, DNI 70112233, 3 cuotas; escribir el código mostrado.
4. El pedido queda Pagado con número de operación, «Visa •••• 6176» y 3 cuotas.
5. Repetir con `FUND` (rechazo sin pedido) y con `CONT` (pendiente, en «Pagos por confirmar»).
