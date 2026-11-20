# Lista de requisitos de rendimiento: Galería y destacados (004)

**Propósito**: Revisar la calidad de los requisitos de peso y carga de las fotos (FR-030, SC-008, RNF-04).
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Coherencia y medición

- [ ] CHK001 ¿Es coherente el tope de 200 KB por foto (FR-030) con el total de 1,2 MB para 6 fotos (SC-008), y está definido si las tarjetas gráficas cuentan en ese total? [Consistency, Spec §FR-030, §SC-008]
- [ ] CHK002 ¿Se indica cómo se mide SC-008 (herramienta, red, producto de referencia)? [Measurability, Spec §SC-008]

## Carga

- [ ] CHK003 ¿Define la spec qué fotos se cargan de inmediato y cuáles en diferido (primera foto, miniaturas, vista ampliada)? [Clarity, Spec §FR-008]
- [ ] CHK004 ¿Están especificados los tamaños de imagen por ancho de pantalla, o se sirve un único tamaño a todos? [Gap, Spec §FR-030]

## Fotos subidas por el administrador

- [ ] CHK005 ¿Se define el formato exigido para las fotos subidas por el administrador (conversión a WebP, peso máximo al servirlas)? [Gap, Spec §FR-033]
- [ ] CHK006 ¿Está definida la caché de las fotos servidas (duración, invalidación al reemplazar) y es coherente con la feature 002? [Consistency, Spec §FR-033]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
