# Lista de requisitos de seguridad: Experiencia avanzada (003)

**Propósito**: Revisar la calidad de los requisitos de seguridad y privacidad de variantes, favoritos, reseñas, direcciones, cupones, comprobante y avisos.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Abuso y concurrencia

- [ ] CHK001 ¿Están definidos límites de intentos al aplicar cupones para impedir probar códigos por fuerza bruta? [Gap, Spec §FR-021]
- [ ] CHK002 ¿Está especificado el resultado esperado de cada pedido cuando dos compras simultáneas compiten por el último uso de un cupón? [Clarity, Spec §FR-023, §SC-004]

## Contenido del usuario y privacidad

- [ ] CHK003 ¿Especifica la spec el largo máximo y el tratamiento del texto de las reseñas (HTML, enlaces, lenguaje ofensivo)? [Clarity, Spec §FR-013]
- [ ] CHK004 ¿Define la spec si la reseña muestra el nombre completo del cliente o una forma abreviada? [Gap, Spec §FR-014]
- [ ] CHK005 ¿Se especifica que el comprobante no expone datos de pago más allá de los últimos 4 dígitos? [Completeness, Spec §FR-027, RNF-06]
- [ ] CHK006 ¿Están definidos los datos que un aviso puede mostrar sin abrir el pedido? [Gap, Spec §FR-029]

## Autorización

- [ ] CHK007 ¿Se define la autorización por recurso para direcciones, favoritos, avisos y comprobantes (solo los del propio cliente)? [Coverage, Spec §FR-016, §FR-027, §FR-031, §FR-032]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
