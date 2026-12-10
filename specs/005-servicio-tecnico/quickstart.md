# Quickstart: validar el servicio técnico

## Preparación

```
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Cuentas de demostración: `mateo@demo.pe` (cliente), `tecnico@rcube.pe` (técnico) y `admin@rcube.pe`, con las
contraseñas de `.env`.

## Recorrido

| Paso | Acción | Resultado esperado | HU |
|---|---|---|---|
| 1 | Como cliente, abrir «Servicio técnico» y enviar la solicitud | Código `RS-` y estado Solicitada | HU-61 |
| 2 | Sin sesión, consultar con el código y el DNI | Estado y línea de tiempo | HU-62 |
| 3 | Sin sesión, consultar con un DNI errado | «No encontramos una reparación con esos datos» | HU-62 |
| 4 | Como técnico, abrir el panel | Solo «Reparaciones» | HU-66 |
| 5 | Asignar, recibir y pasar a diagnóstico | La línea de tiempo suma cada cambio | HU-63 |
| 6 | Cotizar con un repuesto y mano de obra | Total y descuento del diagnóstico | HU-64 |
| 7 | Como cliente, ver la campana | Aviso de la cotización | HU-69 |
| 8 | Aprobar la cotización | Estado Aprobada | HU-65 |
| 9 | Como técnico, pasar a En reparación y Lista | Baja el stock del repuesto | HU-63, HU-64 |
| 10 | Como cliente, pagar con 4111 1111 1111 1111 | Reparación pagada | HU-67 |
| 11 | Como técnico, entregar | Garantía hasta 90 días después | HU-68 |

Repetir los pasos 1 a 6 y rechazar la cotización: el monto a pagar es solo el diagnóstico.

## Verificación automática

```
npm run check
npm run test:e2e
```
