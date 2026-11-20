# Lista de requisitos de rendimiento: Tienda y compra (001)

**Propósito**: Revisar la calidad de los requisitos de rendimiento (RNF-04, SC-003, SC-008) de la feature 001.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Claridad y medición

- [ ] CHK001 ¿Está definida «conexión móvil normal» con valores medibles (ancho de banda, latencia, CPU o perfil de emulación)? [Ambiguity, Spec §SC-003, RNF-04]
- [ ] CHK002 ¿Especifica SC-003 qué métrica representa «se ve completa» (LCP, carga total, primer contenido) y en qué percentil? [Clarity, Spec §SC-003]
- [ ] CHK003 ¿Se define dónde y cómo se mide SC-003 (herramienta, entorno, frecuencia, en CI o antes del cierre)? [Measurability, Spec §SC-003; Constitución VI]
- [ ] CHK004 ¿Está definido el método para comprobar SC-008 (1 000 productos y 200 personas): datos de carga, herramienta y criterio de aprobación? [Measurability, Spec §SC-008]

## Cobertura

- [ ] CHK005 ¿Existen objetivos de rendimiento para el detalle del producto, el carrito y el checkout, además del catálogo? [Coverage, Gap]
- [ ] CHK006 ¿Se fija un presupuesto de tamaño para el JavaScript y el CSS que descarga la tienda? [Gap, RNF-04]
- [ ] CHK007 ¿Están definidos objetivos de estabilidad visual (CLS) y de respuesta a la interacción (INP)? [Gap, RNF-04]
- [ ] CHK008 ¿Especifica la spec tiempos máximos de respuesta de la API para las operaciones de escritura (agregar al carrito, crear pedido)? [Gap]

## Degradación y caché

- [ ] CHK009 ¿Se define el comportamiento cuando la base de datos responde lento o no responde (tiempo de espera, mensaje, reintento)? [Exception Flow, Gap, Spec §FR-033]
- [ ] CHK010 ¿Están especificadas las reglas de caché de las respuestas públicas (catálogo, fotos) y su invalidación cuando cambian precio o stock? [Gap, Spec §FR-015]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
