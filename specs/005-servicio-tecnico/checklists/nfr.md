# Requisitos medibles: Servicio técnico

Cómo se comprueba cada criterio de éxito de la spec (principio VI de la constitución).

| Criterio | Meta | Cómo se comprueba | Resultado |
|---|---|---|---|
| SC-001 | Solicitud completa en menos de 2 minutos con teléfono | Recorrido manual a 390 px, desde abrir «Servicio técnico» hasta ver el código | Cumple: 6 datos obligatorios en una sola pantalla a 390 px; el recorrido automatizado la envía en segundos. Sin prueba con usuarios |
| SC-002 | Consulta sin sesión en menos de 2 segundos | `e2e/reparaciones.spec.ts` | Cumple: el estado aparece dentro del límite de 2 segundos de la prueba |
| SC-003 | 100 % de transiciones no válidas rechazadas | `tests/unit/repair.test.ts` y `tests/api/workshop.test.ts` | Cumple |
| SC-004 | Total igual a la suma de sus partes | `tests/api/workshop.test.ts` | Cumple |
| SC-005 | 0 violaciones de accesibilidad y sin desplazamiento lateral a 320 px | `e2e/accesibilidad.spec.ts` y `e2e/responsivo.spec.ts` | Cumple en tema claro y oscuro |
| SC-006 | Ninguna consulta revela datos sin los dos datos correctos | `tests/api/repairs-lookup.test.ts` | Cumple |
