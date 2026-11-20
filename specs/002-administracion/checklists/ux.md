# Lista de requisitos de UX: Administración (002)

**Propósito**: Revisar la calidad de los requisitos de experiencia, accesibilidad y tiempos de tarea del panel de administración.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Coherencia

- [ ] CHK001 ¿Hay conflicto entre el tope de 6 fotos de FR-009 y el tope de 8 de HU-31 (ampliado en la feature 004), y está anotado en esta spec cuál prevalece? [Conflict, Spec §FR-009, HU-31]
- [ ] CHK002 ¿Están definidos los formatos de fecha, hora y zona horaria (America/Lima) en listas, filtros y CSV? [Clarity, Spec §FR-014, §FR-020]

## Completitud

- [ ] CHK003 ¿Se define el aviso de cambios sin guardar al salir del formulario de producto o de configuración? [Gap, Spec §FR-005, §FR-024]
- [ ] CHK004 ¿Están definidas las confirmaciones de las acciones destructivas o de alto impacto (borrar foto, rechazar pago, bloquear cliente, desactivar categoría) y su texto? [Completeness, Spec §FR-009, §FR-010, §FR-019, §FR-023]
- [ ] CHK005 ¿Se especifica el comportamiento del panel en móvil (tablas, filtros, acciones) o se declara que es solo de escritorio? [Clarity, Spec §FR-027]
- [ ] CHK006 ¿Se define qué ve el administrador cuando la exportación no tiene resultados o es muy grande? [Edge Case, Spec §FR-020]

## Accesibilidad del resumen

- [ ] CHK007 ¿Están definidas una alternativa textual o una tabla equivalente del gráfico de ventas de 30 días? [Gap, Spec §FR-004, RNF-03]
- [ ] CHK008 ¿Especifica la spec una paleta del gráfico apta para daltonismo y legible en ambos temas? [Gap, Spec §FR-004, §FR-027]

## Medición

- [ ] CHK009 ¿Son medibles los tiempos de tarea de SC-001 a SC-003 (punto de partida, perfil de la persona de prueba, número de intentos)? [Measurability, Spec §SC-001, §SC-002, §SC-003]
- [ ] CHK010 ¿Está cuantificado SC-004 («resumen completo en menos de 2 segundos») con condiciones de medición además de los datos de demostración? [Measurability, Spec §SC-004]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
