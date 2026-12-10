# Contrato de la API: Servicio técnico

Base `/api`. Errores con la forma `{ "error": { "code", "message", "fields?" } }`.

## Cliente y público

### `GET /repairs/options`

Público. Devuelve `{ stores: [{ id, name, address, district, hours, phone }], diagnosisFeeCents }`.

### `POST /repairs`

Cliente. Cuerpo `{ deviceType, brand, model, issue, accessories?, dni, storeId }`. Responde 201
`{ code }`. 400 `VALIDATION`, 401, 403.

### `GET /repairs`

Cliente. Lista propia: `[{ code, device, status, createdAt }]`.

### `GET /repairs/:code`

Cliente dueño. Detalle `Repair` con línea de tiempo, repuestos, montos, pago y garantía. 404 si es ajena.

### `POST /repairs/lookup`

Público. Cuerpo `{ code, document }`. Devuelve `PublicRepair` (sin nombres, correo, DNI ni teléfono; el autor
de cada evento es `Cliente` o `Taller`). 404 `REPAIR_NOT_FOUND` para código o dato errado; 429 `TOO_MANY_REQUESTS` tras 10 intentos por minuto.

### `POST /repairs/:code/decision`

Cliente dueño. Cuerpo `{ approve: boolean }`. 409 `STALE_STATUS` si ya no está cotizada.

### `POST /repairs/:code/pay`

Cliente dueño. Cuerpo `{ cardNumber, expMonth, expYear, cvv }`. 400 con el campo errado, 402
`CARD_REJECTED`, 409 `NOTHING_TO_PAY`.

## Taller (rol `tecnico` o `administrador`)

### `GET /workshop/options`

`{ stores, technicians: [{ id, name }], parts: [{ id, name, priceCents, stock }], diagnosisFeeCents }`.

### `GET /workshop/repairs?status&store&technician&page`

Página de 20: `{ items, total, page, pageSize }`.

### `GET /workshop/repairs/:code`

Detalle con datos del cliente (nombre, correo, teléfono, DNI).

### `PUT /workshop/repairs/:code/technician`

Cuerpo `{ technicianId | null }`.

### `POST /workshop/repairs/:code/status`

Cuerpo `{ to, expectedStatus, note? }`. 409 `STALE_STATUS`, 409 `INVALID_TRANSITION`, 409
`PAYMENT_PENDING`, 409 `NEGATIVE_STOCK`.

### `PUT /workshop/repairs/:code/quote`

Cuerpo `{ diagnosis, parts: [{ productId, quantity }], laborCents, estimatedDays }`. Pasa a cotizada.
409 `NOT_ENOUGH_STOCK`, 409 `INVALID_TRANSITION`.

### `POST /workshop/repairs/:code/collect`

Registra el cobro en el local. 409 `NOTHING_TO_PAY`.

## Administración

`PATCH /admin/settings` admite `diagnosisFeeCents` (entero de 0 a 100 000).
