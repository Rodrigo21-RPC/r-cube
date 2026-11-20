# Lista de requisitos de seguridad: Tienda y compra (001)

**Propósito**: Revisar la calidad de los requisitos de seguridad y privacidad (RNF-05, RNF-06, RNF-07) de la feature 001.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Autenticación y sesión

- [ ] CHK001 ¿Están cuantificados el bloqueo tras intentos fallidos (umbral, duración, alcance por cuenta o por IP) y su mensaje? [Clarity, Spec §FR-008]
- [ ] CHK002 ¿Especifica la spec los atributos de la cookie de sesión (HttpOnly, Secure, SameSite), su duración y su renovación? [Completeness, Spec §FR-011, HU-08]
- [ ] CHK003 ¿Se especifican las reglas de contraseña (largo mínimo y máximo, contraseñas comunes) y el cierre de otras sesiones al cambiarla? [Clarity, Spec §FR-010]
- [ ] CHK004 ¿Se define que los mensajes de error no revelan si un correo está registrado ni detalles internos del sistema? [Coverage, Spec §FR-007, §FR-008]

## Protección de las operaciones

- [ ] CHK005 ¿Están enumeradas las cabeceras de seguridad que exige RNF-05 (CSP, HSTS, frame-ancestors, Referrer-Policy)? [Clarity, RNF-05]
- [ ] CHK006 ¿Define la spec la protección contra solicitudes cruzadas (CSRF) en las operaciones que cambian datos? [Gap, RNF-05]
- [ ] CHK007 ¿Están especificados límites de frecuencia para operaciones distintas del inicio de sesión (registro, checkout, cupones)? [Gap, RNF-05]
- [ ] CHK008 ¿Especifica la spec que los montos enviados por el navegador se ignoran y qué campos acepta la solicitud de pedido? [Clarity, Spec §FR-015, §FR-024, RNF-07]
- [ ] CHK009 ¿Está definida la autorización por recurso (un cliente no accede a pedidos ni comprobantes ajenos aunque conozca su número)? [Coverage, Spec §FR-028, RN-08]

## Datos de pago y datos personales

- [ ] CHK010 ¿Se define qué datos de la tarjeta se guardan (últimos 4 dígitos, marca) y que el número completo y el CVV nunca se registran, tampoco en los registros del servidor? [Completeness, Spec §FR-020, RNF-06]
- [ ] CHK011 ¿Están definidos la finalidad, el consentimiento, la retención y la eliminación de los datos personales conforme a la Ley 29733? [Gap]

## Trazabilidad

- [ ] CHK012 ¿Está documentado un modelo de amenazas (STRIDE u otro) del que se deriven estos requisitos? [Traceability, Gap]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
