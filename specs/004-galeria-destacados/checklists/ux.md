# Lista de requisitos de UX: Galería y destacados (004)

**Propósito**: Revisar la calidad de los requisitos de experiencia de usuario de la galería, los destacados, los créditos y el contacto por WhatsApp.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Medición y claridad

- [ ] CHK001 ¿Es medible SC-003 («la primera foto es la más llamativa») con criterios objetivos (fondo, encuadre, producto completo, sin manos)? [Measurability, Spec §SC-003]
- [ ] CHK002 ¿Define la spec reglas de uniformidad para la foto principal entre productos (proporción, fondo, margen)? [Gap, Spec §FR-025, §FR-026]

## Jerarquía y convivencia de acciones

- [ ] CHK003 ¿Está definida la jerarquía entre «Consultar por WhatsApp» y «Agregar al carrito» (tamaño, color, posición)? [Gap, Spec §FR-037]
- [ ] CHK004 ¿Se especifica la convivencia del botón flotante con el botón «Consultar por WhatsApp» del detalle y con el contenido que puede tapar en móvil? [Conflict, Spec §FR-037, §FR-038]
- [ ] CHK005 ¿Son coherentes los textos de los botones de WhatsApp en la tienda («Consultar por WhatsApp», «Escríbenos por WhatsApp») y en el panel («Escribir por WhatsApp»)? [Consistency, Spec §FR-037, §FR-038, §FR-040]

## Cobertura de casos

- [ ] CHK006 ¿Define la spec qué pasa con las tarjetas gráficas cuando el administrador cambia el precio o los destacados (se regeneran o quedan desactualizadas)? [Edge Case, Spec §FR-027]
- [ ] CHK007 ¿Está definido el contenido del mensaje de WhatsApp para un producto sin variantes, con variantes y agotado? [Coverage, Spec §FR-037]
- [ ] CHK008 ¿Se especifica el tratamiento de una foto que no carga (imagen de reemplazo, texto, espacio reservado)? [Edge Case, Spec §FR-005, §FR-008]

## Estructura del documento

- [ ] CHK009 ¿Están numerados en orden los requisitos funcionales? (FR-037 a FR-041 aparecen antes que FR-033 a FR-036.) [Consistency, Spec §Requirements]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
