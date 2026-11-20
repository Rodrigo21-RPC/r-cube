# Lista de requisitos de UX: Experiencia avanzada (003)

**Propósito**: Revisar la calidad de los requisitos de experiencia de usuario de variantes, favoritos, reseñas, direcciones, cupones, relacionados, comprobante y avisos.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Completitud

- [ ] CHK001 ¿Define la spec si el promedio y la cantidad de reseñas aparecen también en las tarjetas del catálogo o solo en el detalle? [Gap, Spec §FR-014]
- [ ] CHK002 ¿Está definido el estado vacío de reseñas con una acción útil para quien sí puede reseñar? [Completeness, Spec §FR-014]
- [ ] CHK003 ¿Se define el límite de 10 direcciones y qué se muestra al alcanzarlo? [Edge Case, Spec §FR-016]

## Claridad

- [ ] CHK004 ¿Se especifica cómo se presenta una variante agotada en el selector (deshabilitada, tachada, con texto) sin depender del color? [Clarity, Spec §FR-005]
- [ ] CHK005 ¿Están definidos los mensajes de cupón inválido para cada causa (vencido, sin usos, inactivo, inexistente) o un mensaje único? [Clarity, Spec §FR-021]
- [ ] CHK006 ¿Están definidos los criterios de orden de los productos relacionados cuando hay más de 4 candidatos? [Clarity, Spec §FR-026]

## Coherencia

- [ ] CHK007 ¿Es coherente la presentación del favorito entre tarjeta y detalle, incluidos el nombre accesible y el estado activo? [Consistency, Spec §FR-009]

## Medición

- [ ] CHK008 ¿Es medible SC-006 (aviso en 1 minuto) y está definido el mecanismo de actualización que lo cumple, con su intervalo? [Measurability, Spec §SC-006]
- [ ] CHK009 ¿Se especifican las condiciones para comprobar SC-007 (una hoja A4 con hasta 10 productos): navegador, márgenes y tamaño de letra? [Measurability, Spec §SC-007]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
