# Investigación

| Decisión | Motivo | Alternativas descartadas |
|---|---|---|
| Interfaz `PaymentGateway.authorize` con una implementación de prueba | Permite cambiarla por un proveedor real sin tocar el pedido | Dejar la lógica dentro de la ruta del checkout |
| Verificación guardada en `payment_intent` | Los intentos, el vencimiento y el uso único se controlan en el servidor | Token firmado en el navegador (no limita intentos ni reutilización) |
| El pedido se crea al confirmar el código | Un rechazo o una cancelación no dejan pedido ni stock reservado | Crear el pedido pendiente antes de verificar |
| Número de operación con el correlativo `operation` | Sin saltos (principio VII), igual que pedidos y reparaciones | Secuencia de PostgreSQL |
| Diálogo «Pago seguro» reutilizable | Sirve al checkout y a la reparación, sin rutas nuevas | Página aparte con el estado del checkout en la URL |
| Yape de la pasarela usa el método `yape_plin` | El flujo de confirmación del administrador ya existe | Método nuevo en la base |
