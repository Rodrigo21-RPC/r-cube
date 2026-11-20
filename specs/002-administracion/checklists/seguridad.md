# Lista de requisitos de seguridad: Administración (002)

**Propósito**: Revisar la calidad de los requisitos de seguridad del panel de administración (RNF-05).
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Acceso y cuentas

- [ ] CHK001 ¿Define la spec la duración de la sesión del administrador y si es distinta de la del cliente? [Gap, Spec §FR-001]
- [ ] CHK002 ¿Está especificada la respuesta exacta del servidor a un cliente o visitante en las rutas del panel (código, cuerpo, ausencia de datos)? [Clarity, Spec §FR-002, §SC-005]
- [ ] CHK003 ¿Está especificado si un administrador puede bloquear o degradar a otro administrador y cómo se crean nuevas cuentas de administrador? [Gap, Spec §FR-023]
- [ ] CHK004 ¿Se define qué ocurre con las sesiones abiertas de un cliente en el momento de bloquearlo? [Edge Case, Spec §FR-023]

## Entradas y salidas de datos

- [ ] CHK005 ¿Se definen las validaciones de archivos subidos más allá del tipo y el tamaño (dimensiones, metadatos EXIF, nombre del archivo)? [Completeness, Spec §FR-009]
- [ ] CHK006 ¿Especifica la spec la neutralización de fórmulas en el CSV exportado (celdas que empiezan con =, +, - o @)? [Gap, Spec §FR-020]
- [ ] CHK007 ¿Se define que los datos de configuración (números de Yape y Plin, cuentas bancarias) se validan en formato antes de mostrarse en el checkout? [Clarity, Spec §FR-024]

## Auditoría y concurrencia

- [ ] CHK008 ¿Está definido que la auditoría es de solo agregar (nadie la edita ni la borra) y cuánto tiempo se conserva? [Clarity, Spec §FR-025, §FR-026]
- [ ] CHK009 ¿Están cubiertos los cambios simultáneos de dos administradores sobre el mismo producto o la misma configuración, además de los pedidos? [Coverage, Spec §FR-017]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- Los hallazgos se anotan en línea, debajo del ítem.
