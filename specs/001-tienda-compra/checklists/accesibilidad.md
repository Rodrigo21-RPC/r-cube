# Lista de requisitos de accesibilidad: Tienda y compra (001)

**Propósito**: Revisar la calidad de los requisitos de accesibilidad (WCAG 2.2 AA, RNF-03) de la feature 001.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Claridad y medición

- [ ] CHK001 ¿Indica la spec el nivel y la versión exactos (WCAG 2.2 AA) para todas las pantallas, incluidos los diálogos y el comprobante? [Clarity, Spec §SC-006, RNF-03]
- [ ] CHK002 ¿Se define cómo se comprueba SC-006 (herramienta automática, revisión manual con teclado y lector de pantalla, pantallas incluidas)? [Measurability, Spec §SC-006]
- [ ] CHK003 ¿Están definidos los requisitos de mensajes de error por campo: texto, asociación con el campo y foco en el primer error? [Clarity, Spec §FR-007, §FR-018, §FR-020]

## Cobertura de criterios WCAG 2.2

- [ ] CHK004 ¿Están definidos los requisitos de foco no tapado (WCAG 2.4.11) frente al encabezado fijo y al botón flotante? [Gap, Spec §SC-006]
- [ ] CHK005 ¿Se especifica el tamaño mínimo de los objetivos táctiles (WCAG 2.5.8) para todos los controles y no solo para la galería? [Consistency, Spec §SC-006; 004 §FR-009]
- [ ] CHK006 ¿Se especifica que el inicio de sesión no exige pruebas cognitivas y admite pegar y gestores de contraseñas (WCAG 3.3.8)? [Gap, Spec §FR-008]
- [ ] CHK007 ¿Se especifica el comportamiento con texto ampliado al 200 % y ancho de 320 px (WCAG 1.4.4 y 1.4.10) para las pantallas de la 001? [Gap, Spec §SC-006]
- [ ] CHK008 ¿Indica la spec que la disponibilidad y los avisos no dependen solo del color (WCAG 1.4.1)? [Clarity, Spec §FR-001, §FR-005]

## Interacción y contenido dinámico

- [ ] CHK009 ¿Define la spec el orden de foco y su destino tras acciones que cambian la pantalla (agregar al carrito, aplicar filtros, paginar, enviar un formulario con errores)? [Gap, Spec §FR-003, §FR-012]
- [ ] CHK010 ¿Están definidos los anuncios para lector de pantalla de los cambios dinámicos (contador del carrito, resultados de búsqueda, aviso de precio cambiado)? [Completeness, Spec §FR-013, §FR-015]
- [ ] CHK011 ¿Define la spec el contraste exigido en ambos temas también para los estados (hover, foco, deshabilitado) y para textos sobre fotos? [Coverage, Spec §FR-032, §SC-006]
- [ ] CHK012 ¿Está definido el idioma de la página (es-PE) y el tratamiento de nombres de marca o modelos en inglés? [Gap, Spec §FR-034]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
