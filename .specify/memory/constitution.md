# Constitución de R Cube

R Cube es una tienda en línea de dispositivos electrónicos (celulares, laptops, tablets, relojes,
audio, monitores, computadoras y accesorios) con un solo vendedor y experiencia tipo Amazon.
Además de la tienda y el panel de administración, el producto atiende un servicio técnico de
reparaciones, una pasarela de pago de prueba y la venta presencial en varios locales. Los
requisitos y las historias de usuario viven en `docs/requisitos/` y son la única fuente del
alcance. Esta constitución fija las reglas que toda feature debe cumplir.

## Principios

### I. Simplicidad ante todo
Ante dos soluciones, se elige SIEMPRE la más simple. No se agrega complejidad anticipada ni
piezas que no aporten a una historia de usuario.

- Una dependencia nueva solo entra si evita escribir y probar código no trivial; el plan de la
  feature DEBE nombrarla y explicar qué reemplaza.
- No se crean capas, interfaces ni configuraciones para un único caso de uso, salvo que la
  historia pida cambiar de proveedor (por ejemplo, la pasarela de pago).

Por qué: el proyecto lo mantiene una sola persona y cada pieza extra se prueba, se despliega y
se explica.

### II. Idioma y mercado
Todo el producto está en español de Perú. La moneda es el sol (S/), con dos decimales. Los
precios incluyen IGV (18 %).

- Los identificadores del código van en inglés; los textos de la interfaz, en español.
- Las fechas y horas se muestran en la zona de Lima (`America/Lima`).
- Los documentos de identidad siguen el formato peruano: DNI de 8 dígitos y RUC de 11 dígitos.

### III. Cero alcance fantasma
NO se implementa nada que no esté en las historias de usuario y los requisitos de
`docs/requisitos/`. Si surge una idea nueva, se propone; no se construye.

- Ninguna feature se especifica si antes sus historias no están escritas con criterios de
  aceptación en `docs/requisitos/HISTORIAS-DE-USUARIO.md`.
- La numeración de HU es correlativa y no se reutiliza; una historia retirada conserva su número.
- `tests/unit/traceability.test.ts` comprueba que la numeración sea contigua y que cada HU tenga
  al menos una prueba que la nombre.

### IV. Verificable por una persona no técnica
Cada criterio de aceptación DEBE poder comprobarse usando la app, sin leer código.

- Un criterio que solo se puede verificar en la base de datos o en los registros se reescribe
  para que tenga un efecto visible, o se mueve a los requisitos no funcionales.
- El `quickstart.md` de cada feature describe el recorrido manual con cuentas de demostración.

### V. Datos y pagos con respeto
- Las contraseñas se guardan con hash PBKDF2 de WebCrypto, nunca en texto plano.
- Todos los métodos de pago son simulaciones en modo de prueba: nunca se cobra dinero real,
  nunca se guarda el número completo de la tarjeta ni el CVV, y la interfaz lo dice.
- La pasarela de prueba solo acepta las tarjetas de prueba publicadas en su ayuda; cualquier
  otro número se rechaza antes de guardar nada.
- Ningún secreto en el código: van en variables de entorno y secretos de Cloudflare, con un
  archivo `.env.example` que lista los nombres sin valores.
- La emisión de boletas y facturas es simulada y cada comprobante impreso dice que es un
  documento de prueba sin validez tributaria.

### VI. Pruebas primero (no negociable)
- Toda regla de negocio (totales, IGV, stock, transiciones de estado, pagos, comprobantes,
  caja) tiene una prueba automática que falla antes de implementarla.
- El flujo de compra completo tiene una prueba de extremo a extremo; cada módulo nuevo con
  pantalla tiene al menos un recorrido de extremo a extremo.
- `npm run check` y `npm run test:e2e` DEBEN pasar antes de cerrar una feature.
- Todo requisito no funcional medible (rendimiento, accesibilidad, diseño adaptable) DEBE tener
  una verificación automática; si no es automatizable, DEBE figurar en una lista de requisitos
  de la feature (`specs/NNN/checklists/`) que diga cómo se comprueba y con qué resultado
  esperado. Un requisito sin verificación se considera incumplido.
- Una prueba no se desactiva ni se debilita para que pase: se corrige el código o la regla.

### VII. Integridad de datos
- El servidor calcula siempre precios y totales; nunca se confía en montos del navegador.
- Crear el pedido, registrar el pago y descontar el stock ocurre en una sola transacción de base
  de datos. La venta presencial, su comprobante y el descuento de stock del local, también.
- Los montos se guardan en céntimos enteros; nunca en coma flotante.
- El stock nunca queda negativo: el descuento es un `UPDATE` condicional que falla si no alcanza.
- Los correlativos (pedidos, reparaciones, boletas y facturas) no tienen saltos ni repetidos
  aunque dos ventas ocurran a la vez.
- Los estados de pedidos y reparaciones solo cambian por las transiciones válidas de
  `docs/requisitos/REQUISITOS.md`, validadas en el servidor.
- Todo cambio de esquema es una migración versionada en `drizzle/`.

### VIII. Publicable en Cloudflare
Todo corre en Cloudflare Workers con PostgreSQL. Nada depende de un servidor Node tradicional,
del sistema de archivos local ni de módulos nativos.

- Un solo Worker sirve la web como archivos estáticos y la API bajo `/api`.
- El Worker abre una conexión por petición a través de Hyperdrive y la cierra con `waitUntil`.
- Las tareas periódicas usan Cron Triggers del Worker, nunca un proceso aparte.
- El código respeta el límite de CPU del plan gratuito por petición.

### IX. Experiencia cuidada
Diseño móvil primero; estados de carga, lista vacía y error en cada pantalla; accesibilidad
WCAG 2.2 AA; formularios con mensajes claros por campo.

- Una acción destructiva (cancelar, desactivar, cerrar caja) pide confirmación.
- Un botón que envía datos se deshabilita mientras la petición está en curso.
- Las animaciones respetan la preferencia del sistema de reducir movimiento.
- Ninguna pantalla se desplaza de lado a 320 px de ancho.

### X. Tema claro y oscuro
Toda la app (tienda y administración) funciona en ambos temas con un interruptor visible. Por
defecto sigue la preferencia del sistema; la elección se recuerda y no hay parpadeo al cargar.
Los colores salen de variables de tema, nunca fijos en cada componente.

- La excepción es la impresión (comprobantes), que usa colores claros sobre blanco.
- Cada color nuevo se agrega a la verificación de contraste (`scripts/contrast.ts`).

### XI. Trazabilidad
Cada tarea y cada prueba nombra la historia de usuario (HU-xx) que cubre.

- `npm run trazabilidad` regenera `docs/requisitos/TRAZABILIDAD.md` tras cada feature o
  mantenimiento, y el resultado se incluye en el commit.
- Los commits citan la HU, el SC, el RNF o el principio que atienden.

### XII. Protección de datos personales
El tratamiento de datos personales se ajusta a la Ley 29733, Ley de Protección de Datos
Personales del Perú, y su reglamento (Decreto Supremo 016-2024-JUS).

- Minimización: solo se piden los datos que una historia necesita. El DNI o el RUC se piden en
  el punto de venta cuando el comprobante lo exige, y para consultar una reparación sin sesión.
- Finalidad: los datos se usan para vender, entregar, reparar y atender al cliente; no se
  comparten con terceros ni se usan para publicidad.
- Consentimiento: cualquier envío automático de mensajes al cliente exige una casilla marcada
  por el propio cliente, y la tienda funciona igual si no la marca.
- Acceso y rectificación: el cliente ve y edita su perfil y sus direcciones en la app. Las
  solicitudes de cancelación u oposición se atienden por el canal de contacto de la tienda.
- Seguridad: los datos personales no se escriben en los registros del Worker ni en URL
  compartibles; una consulta sin sesión exige dos datos que solo el titular conoce.
- Pruebas y demostración: la base de producción contiene solo datos ficticios; nunca se copian
  datos de personas reales al repositorio, a las pruebas ni a las capturas.

Por qué: la tienda registra nombres, teléfonos, direcciones y documentos; una demostración no
justifica tratar datos reales sin las garantías de la ley.

### XIII. Documentos que se sostienen y evidencia de cada paso
La especificación, el plan y las tareas son la base del trabajo, no un trámite posterior.

- Cada `spec.md`, `plan.md` y `tasks.md` DEBE superar las 200 líneas con contenido verificable:
  escenarios de aceptación, casos límite, decisiones con la alternativa descartada, riesgos,
  estrategia de pruebas y tareas ligadas a su HU. El relleno y la repetición no cuentan.
- Cada comando de Spec Kit se evidencia con una captura al invocarlo y otra al terminar.
- Antes de fusionar una feature se capturan las 2 ramas, en la terminal y en GitHub.
- También se capturan `npm run check` en verde, el despliegue y el historial tras el cierre.
- Las capturas se guardan fuera del repositorio, con el nombre `<feature>-<nn>-<paso>`.

Por qué: el curso evalúa el desarrollo guiado por especificaciones y un documento corto o sin
evidencia no demuestra que se siguió el flujo.

## Alcance y roles

| Módulo | Contenido | Historias |
|---|---|---|
| Tienda y compra | Catálogo, carrito, checkout, pedidos | HU-01 a HU-25 |
| Administración | Panel, catálogo, pedidos, pagos, clientes | HU-26 a HU-42 |
| Experiencia avanzada | Variantes, reseñas, cupones, avisos | HU-43 a HU-53 |
| Galería y destacados | Fotos, destacados, créditos, WhatsApp | HU-54 a HU-60 |
| Servicio técnico | Solicitud, seguimiento, cotización, panel | Feature 005 |
| Pasarela de prueba | Tarjeta, cuotas, verificación, comprobante | Feature 006 |
| Locales y punto de venta | Stock por local, caja, boleta y factura | Feature 007 |
| Catálogo profesional | Ficha técnica, comparador, categorías | Feature 008 |
| Asistente y protección (opcional) | Workers AI y Turnstile | Feature 009 |

| Rol | Quién es | Qué puede hacer |
|---|---|---|
| Visitante | Sin sesión | Navegar, buscar, comparar, consultar su reparación con código |
| `cliente` | Cuenta registrada | Comprar, pagar, reseñar, pedir reparaciones y seguirlas |
| `tecnico` | Personal de un local | Solo el módulo de reparaciones del panel |
| `cajero` | Personal de un local | Solo el punto de venta de su local |
| `administrador` | Responsable de la tienda | Todo el panel, el personal y la configuración |

La autorización por rol se comprueba en el servidor en cada ruta; ocultar un enlace en la web
no cuenta como control de acceso. Las cuentas de personal las crea solo el administrador.

## Restricciones técnicas

- TypeScript estricto en todo el código.
- Web: React con Vite, Tailwind CSS y shadcn/ui, React Router, TanStack Query, React Hook Form
  con Zod y Zustand para el carrito del visitante.
- API: Hono sobre Cloudflare Workers con tipos compartidos en `src/shared/types.ts`.
- Datos: PostgreSQL gestionado (Neon en producción) con Drizzle ORM, drizzle-kit y el driver
  postgres.js; conexión desde el Worker con Hyperdrive. El código no depende de funciones
  exclusivas de un proveedor.
- Autenticación: Better Auth con sesiones en base de datos y los roles de la tabla anterior.
- Imágenes subidas: Cloudflare R2 cuando está activado; sin R2 la tienda sirve las fotos del
  catálogo como archivos estáticos y el panel informa que la subida no está disponible.
- Inteligencia artificial y protección contra bots (opcional): Workers AI y Turnstile, ambos
  con la tienda funcionando igual si no hay credenciales.
- Pruebas: Vitest (proyecto `unit` en Node y proyecto `api` dentro del runtime de Workers) y
  Playwright, con una base PostgreSQL de pruebas en Docker que nunca es la de producción.
- Calidad: ESLint, Prettier y GitHub Actions con Node 24 LTS.

## Seguridad

- Cabeceras de seguridad en toda respuesta de la API (`secureHeaders`).
- Sesión en cookie `HttpOnly`, `Secure` y `SameSite=Lax`, con 7 días de vida.
- Límite de intentos de ingreso y de registro por IP, leída de `cf-connecting-ip`.
- Tras 5 fallos de ingreso seguidos la cuenta se bloquea 15 minutos (HU-08).
- Todo dato de entrada se valida en el servidor con Zod; los errores vuelven por campo y sin
  detalles internos.
- Cada ruta del panel exige su rol; un cliente bloqueado pierde sus sesiones abiertas.
- Las consultas públicas que revelan información de una persona (seguimiento de reparación)
  exigen código y un segundo dato, y responden igual cuando cualquiera de los dos falla.
- Las consultas SQL se construyen con Drizzle con parámetros; no se concatena texto del usuario.
- Antes de publicar se revisa que el diff no incluya secretos, cadenas de conexión ni datos
  personales.

## Accesibilidad y rendimiento

| Requisito | Meta | Cómo se verifica |
|---|---|---|
| Contraste de texto | 4,5:1 o más | `npm run contrast` |
| Contraste de bordes y foco | 3:1 o más | `npm run contrast` |
| Reglas WCAG 2.2 A y AA | 0 violaciones | `e2e/accesibilidad.spec.ts` con axe, en ambos temas |
| Uso con teclado | Flujos principales completos | Pruebas e2e y recorrido manual |
| Ancho mínimo | 320 px sin desplazamiento lateral | `e2e/responsivo.spec.ts` |
| Carga del catálogo | Menos de 2,5 s en conexión móvil | Lighthouse en la web publicada |
| Lighthouse accesibilidad | 95 o más | Lighthouse en inicio, catálogo y detalle |
| Lighthouse buenas prácticas | 90 o más | Lighthouse en inicio, catálogo y detalle |
| Lighthouse rendimiento móvil | 70 o más | Lighthouse en inicio, catálogo y detalle |
| Listados | Paginados en el servidor | Pruebas de API |
| Imágenes | WebP, con dimensiones y carga diferida | Revisión del componente y e2e |

Las rutas pesadas (panel, punto de venta, servicio técnico) se cargan bajo demanda para que no
entren en el paquete inicial de la tienda.

## Puertas de calidad

Una feature solo se cierra cuando todas estas puertas pasan:

| N.º | Puerta | Criterio |
|---|---|---|
| 1 | `/speckit-analyze` | 0 hallazgos entre spec, plan y tareas |
| 2 | Tipos (`npm run typecheck`) | 0 errores en los 3 proyectos de TypeScript |
| 3 | Lint (`npm run lint`) | 0 errores |
| 4 | Contraste (`npm run contrast`) | Todos los pares en ambos temas en «ok» |
| 5 | Pruebas (`npm run test`) | 100 % de unitarias y de API en verde |
| 6 | Extremo a extremo (`npm run test:e2e`) | 100 % en móvil claro y escritorio oscuro |
| 7 | Trazabilidad (`npm run trazabilidad`) | Cada HU de la feature con al menos una prueba |
| 8 | Recorrido manual | Todas las HU en claro y en oscuro contra la spec |
| 9 | Evidencia | Capturas del principio XIII completas |
| 10 | Publicación | `/api/health` responde correcto en la web publicada |

## Flujo de desarrollo

- Cada feature sigue el ciclo de Spec Kit: specify, clarify, plan, tasks, analyze e implement,
  en su propia rama `NNN-nombre`, y se fusiona a `main` con `--no-ff` antes de empezar la
  siguiente, con el mensaje «Merge feature NNN: nombre».
- Cerrar una feature: working tree limpio, pruebas en verde, merge, borrado de la rama local y
  remota, `main` subido al remoto y revisión del historial.
- Los cambios de alcance (historias o criterios de aceptación nuevos o distintos) entran como
  feature nueva, nunca como edición suelta.
- Los cambios que no alteran el alcance (corrección de un defecto tras el cierre de una feature o
  cambio de gobierno del proceso) siguen la vía de mantenimiento: rama
  `mantenimiento/<descripcion>`; cada commit cita la HU, el SC, el RNF o el principio que
  corrige; el cambio se registra en `specs/README.md` y se fusiona a `main` con `--no-ff` tras
  pasar `npm run check`.
- Antes de cada paso grande (merge, migración, publicación) se hace un respaldo completo del
  repositorio con `git bundle`.
- Commits, README, descripciones y PR no llevan firmas ni menciones de herramientas de IA, y la
  web publicada no lleva avisos de proyecto académico.

## Despliegue

| Pieza | Valor |
|---|---|
| Enlace público | `https://r-cube-store.pages.dev` |
| Puente | Proyecto de Pages `r-cube-store` con service binding al Worker |
| Worker | `r-cube`, con `workers_dev` y `preview_urls` apagados |
| Base de datos | PostgreSQL en Neon (São Paulo) |
| Conexión | Hyperdrive `r-cube-db`, con la caché desactivada |
| Tareas programadas | Cron cada hora (vencimiento de pedidos impagos) |
| Observabilidad | Registros del Worker activados |
| Configuración | `wrangler.production.jsonc` para publicar; `wrangler.jsonc` para desarrollo y pruebas |

- Se publica con `npm run deploy` desde `main`, después de cerrar cada feature.
- Antes de migrar la base de producción se hace un respaldo; solo se cargan datos de
  demostración.
- Las migraciones deben ser compatibles con la versión del Worker que ya está publicada, para
  que no haya un intervalo con errores entre migrar y publicar.
- Tras publicar se comprueban `/api/health`, la portada y la función nueva. Si algo falla, se
  vuelve a la versión anterior del Worker con `wrangler rollback`.

## Gobierno

Esta constitución prevalece sobre cualquier otra práctica del proyecto. Cada plan comprueba el
cumplimiento de los principios en su sección de verificación, principio por principio y con su
evidencia; toda excepción se justifica por escrito en el plan. Las enmiendas se hacen con
`/speckit-constitution`, siguen la vía de mantenimiento y se documentan en este archivo con
versión semántica: MAJOR si se elimina o redefine un principio, MINOR si se agrega uno o se
amplía su alcance, PATCH para aclaraciones de redacción. La guía técnica de cada sesión vive en
`CLAUDE.md`; si contradice a la constitución, prevalece la constitución.

### Historial de enmiendas

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0.0 | 2026-11-12 | Adopción inicial: principios I a XI, restricciones técnicas, flujo y gobierno |
| 1.1.0 | 2026-11-20 | Vía de mantenimiento en el flujo; verificación obligatoria de los RNF medibles (VI); PostgreSQL gestionado, Supabase o Neon. Antecedente: las correcciones `b64d8c8` y `b279e93` (SC-007 y RNF-02) entraron a `main` tras la feature 004 sin rama propia; se regularizan en `specs/README.md` bajo esta vía |
| 1.2.0 | 2026-12-10 | Principios XII (datos personales, Ley 29733) y XIII (documentos y evidencia); módulos nuevos y roles Técnico y Cajero; seguridad, accesibilidad, rendimiento y puertas de calidad con cifras; despliegue real en Cloudflare con Hyperdrive y Neon; ampliación de V, VI, VII, VIII y IX |

**Versión**: 1.2.0 | **Ratificada**: 2026-11-12 | **Última enmienda**: 2026-12-10
