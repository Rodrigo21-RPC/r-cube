# Lista de requisitos de accesibilidad: Galería y destacados (004)

**Propósito**: Revisar la calidad de los requisitos de accesibilidad (WCAG 2.2 AA, RNF-03) de la galería, la vista ampliada, las tarjetas gráficas y el botón flotante.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Lector de pantalla

- [ ] CHK001 ¿Define la spec los nombres accesibles exactos de cada control de la galería (anterior, siguiente, miniatura N, ampliar)? [Clarity, Spec §FR-004]
- [ ] CHK002 ¿Está definido el anuncio del cambio de foto (región viva, texto «Foto 2 de 5») sin anuncios repetidos? [Clarity, Spec §FR-004]
- [ ] CHK003 ¿Están definidos los criterios del texto alternativo (qué describe, largo, caso de foto de otro modelo de la misma familia)? [Clarity, Spec §FR-028]
- [ ] CHK004 ¿Se especifica la accesibilidad de las tarjetas gráficas (su texto también está en la página o en el texto alternativo)? [Gap, Spec §FR-027, §FR-028]

## Teclado, foco y gestos

- [ ] CHK005 ¿Está definido el foco al abrir la vista ampliada, su retención dentro del diálogo y su retorno exacto al cerrar? [Completeness, Spec §FR-010, §FR-011]
- [ ] CHK006 ¿Se especifica una alternativa sin deslizar para todas las acciones de la galería (WCAG 2.5.7)? [Coverage, Spec §FR-002]
- [ ] CHK007 ¿Define la spec que el botón flotante no tapa el foco de otros controles en ningún ancho (WCAG 2.4.11)? [Gap, Spec §FR-038]
- [ ] CHK008 ¿Es coherente el área táctil de 44 px de la galería con la del resto de controles de la tienda? [Consistency, Spec §FR-009]

## Movimiento

- [ ] CHK009 ¿Está definida la reducción de movimiento para todas las transiciones nuevas, incluido el desplazamiento de las miniaturas? [Completeness, Spec §FR-013]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
