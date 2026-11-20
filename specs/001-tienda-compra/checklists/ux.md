# Lista de requisitos de UX: Tienda y compra (001)

**Propósito**: Revisar la calidad de los requisitos de experiencia de usuario de la feature 001: que estén completos, claros, coherentes y sean medibles.
**Creada**: 2026-11-20
**Feature**: [spec.md](../spec.md)

**Nota**: lista generada con `/speckit-checklist` a partir de la spec, el plan y las tareas de la feature.
**Responsable de la revisión**: lista del revisor. Se marca `[x]` solo cuando el revisor determina que el criterio de calidad del requisito se cumple.
**Significado de la marca**: `[x]` indica que el requisito fue revisado y está bien escrito; no indica que la implementación esté terminada.

## Completitud

- [ ] CHK001 ¿Define la spec qué ocurre cuando un mismo producto califica para varias secciones de la portada (Ofertas, Más vendidos, Novedades): se repite o se excluye? [Gap, Spec §FR-006]
- [ ] CHK002 ¿Está definido el criterio de «Más vendidos» (periodo, estados de pedido que cuentan, desempate) y qué se muestra cuando hay pocos pedidos? [Clarity, Spec §FR-006]
- [ ] CHK003 ¿Se especifica la jerarquía visual entre la acción principal del detalle («Agregar al carrito») y las secundarias (favorito, consulta por WhatsApp)? [Gap, Spec §FR-005; 004 §FR-037]
- [ ] CHK004 ¿Define la spec cómo se comunica el ahorro de una oferta (precio anterior tachado, porcentaje o monto ahorrado)? [Clarity, Spec §FR-006, §FR-036]
- [ ] CHK005 ¿Están definidos los contenidos del pie de página (datos de la empresa, ayuda, enlaces legales, medios de pago)? [Gap]
- [ ] CHK006 ¿Se especifica la información de entrega, recojo y garantía que el cliente ve antes de agregar al carrito? [Gap, Spec §FR-005, §FR-017]
- [ ] CHK007 ¿Está definido el contenido mínimo de la propuesta de valor de la portada (mensaje, imagen, llamadas a la acción)? [Gap, Spec §FR-006]

## Claridad

- [ ] CHK008 ¿Está cuantificado «encuentra un producto concreto» en SC-001 (tiempo, número de acciones, punto de partida)? [Measurability, Spec §SC-001]
- [ ] CHK009 ¿Son explícitas las reglas de presentación de la foto en las tarjetas (proporción, fondo, recorte o ajuste) para que el catálogo se vea uniforme? [Gap, Spec §FR-001, §FR-005]
- [ ] CHK010 ¿Está definido el texto exacto de los estados de disponibilidad («Disponible», «Quedan N», «Agotado») y su uso en tarjeta y detalle? [Consistency, Spec §FR-001, §FR-005]

## Cobertura de escenarios

- [ ] CHK011 ¿Están definidos los estados de carga, vacío y error de cada pantalla con su mensaje y su acción de recuperación? [Completeness, Spec §FR-033]
- [ ] CHK012 ¿Define la spec el recorrido cuando el pago con tarjeta se rechaza (mensaje, datos que se conservan, siguiente paso)? [Exception Flow, Spec §FR-020]
- [ ] CHK013 ¿Está definido qué ve el cliente si un producto del carrito se desactiva o se agota entre el carrito y el pago? [Edge Case, Spec §FR-015]
- [ ] CHK014 ¿Se especifica en el registro el consentimiento para el tratamiento de datos personales y el acceso a términos y privacidad? [Gap, Spec §FR-007]
- [ ] CHK015 ¿Está definido el canal de reclamos del consumidor (Libro de Reclamaciones) o se declara explícitamente fuera de alcance? [Gap, REQUISITOS §1]

## Coherencia

- [ ] CHK016 ¿Son coherentes los nombres de las acciones y de los estados del pedido entre tienda, confirmación, mis pedidos y comprobante? [Consistency, Spec §FR-026, §FR-028, §FR-029]
- [ ] CHK017 ¿Coinciden los formatos de precio (S/, separador de miles, dos decimales) en todas las pantallas y en el mensaje de WhatsApp? [Consistency, Spec §FR-034, §FR-023]

## Notas

- Marcar `[x]` solo después de que la revisión confirme que el criterio de calidad del requisito se cumple.
- Dejar sin marcar los ítems que todavía necesitan aclaración, corrección o evaluación del revisor.
- `/speckit-implement` lee el estado de las casillas como compuerta y no debe modificarlas.
- `checklists/requirements.md` tiene su propio ciclo, mantenido por `/speckit-specify` y `/speckit-clarify`.
- Los hallazgos se anotan en línea, debajo del ítem.
