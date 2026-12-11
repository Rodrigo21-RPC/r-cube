# Despliegue de R Cube en Cloudflare

R Cube corre en **un solo Cloudflare Worker**: sirve la web (static assets) y la API (`/api/*`),
se conecta a **PostgreSQL gestionado en Neon** por **Hyperdrive** (Supabase también sirve: el código
solo necesita una cadena de PostgreSQL), guarda las fotos que sube el
administrador en **R2** (desde la feature 002) y ejecuta un **Cron Trigger** cada hora que cancela los
pedidos impagos con más de 24 horas (RN-12).

## 1. Requisitos

- Node 24 LTS y npm, con `npm ci` ejecutado en la raíz del proyecto.
- Cuenta de Cloudflare con Workers, Hyperdrive y R2 habilitados, y `npx wrangler login` hecho.
- Proyecto de Neon (o de Supabase) con su cadena de conexión **directa**: en Neon, en «Connect» con
  «Connection pooling» apagado; en Supabase, la del puerto 5432 o la del pooler en modo sesión. Nunca
  se pega en el chat ni se sube al repositorio.

## 2. Variables y secretos

| Nombre | Dónde | Para qué |
|---|---|---|
| `BETTER_AUTH_SECRET` | Secreto de Wrangler | Firma de sesiones. Cadena aleatoria de 32 caracteres o más |
| `PUBLIC_URL` | `vars` de `wrangler.jsonc` | URL pública final (por ejemplo `https://r-cube.<cuenta>.workers.dev`) |
| `HYPERDRIVE` | Binding en `wrangler.jsonc` | Conexión del Worker a PostgreSQL (Neon) |
| `FOTOS` | Binding R2 en `wrangler.jsonc` | Bucket `r-cube-fotos` |
| `DATABASE_URL` | Solo en `.env` de la PC que despliega | Migraciones y datos de demostración contra la base de producción |
| `SEED_ADMIN_PASSWORD`, `SEED_CUSTOMER_PASSWORD`, `SEED_STAFF_PASSWORD` | Solo en `.env` | Contraseñas de las cuentas de demostración |

## 3. Pasos, en este orden

1. **Hyperdrive con la caché desactivada.** La caché de lecturas mostraría stock y precios viejos:
   ```
   npx wrangler hyperdrive create r-cube-db --connection-string="<cadena de Neon>" --caching-disabled
   ```
   Copiar el `id` que devuelve al campo `hyperdrive[0].id` de `wrangler.jsonc`.
2. **Bucket R2 (obligatorio desde la feature 002).** Guarda las fotos que sube el administrador;
   sin el bucket, la subida de fotos falla:
   ```
   npx wrangler r2 bucket create r-cube-fotos
   ```
   Las fotos se sirven por `GET /api/media/*` desde el mismo Worker, con caché larga (la clave del
   objeto cambia en cada subida, por lo que nunca se sirve una foto vieja).
3. **Secreto de sesión:**
   ```
   npx wrangler secret put BETTER_AUTH_SECRET
   ```
4. **URL pública:** poner la URL final en `vars.PUBLIC_URL` de `wrangler.jsonc`.
5. **Base de datos.** En `.env`, `DATABASE_URL` apunta a Neon:
   ```
   npm run db:migrate
   npm run db:seed
   ```
   La migración `0003_experiencia_avanzada` agrega variantes, favoritos, reseñas, direcciones, cupones y
   avisos, y **copia la dirección única de cada cliente de la feature 001 como su primera dirección
   guardada (predeterminada)**; hay que aplicarla antes de publicar la versión nueva del Worker. El seed
   borra y vuelve a crear todos los datos. Solo debe correrse en una base nueva o de
   demostración. También crea el historial de stock: el saldo de cada producto coincide con la suma
   de sus movimientos (inicial, ventas y cancelaciones).

   La migración `0004_galeria_destacados` agrega la frase y los destacados del producto y el origen y el
   crédito de cada foto. Las fotos que ya tenía la tienda quedan como «proyecto» y los productos sin frase ni
   destacados siguen funcionando. Hay que aplicarla antes de publicar la versión nueva del Worker, porque el
   detalle del producto consulta esas columnas. El seed vuelve a crear las fotos de la galería (de 4 a 6 por
   producto activo) con su crédito.
   La migración `0005_servicio_tecnico` agrega los locales, las reparaciones y el rol técnico. En una base que
   ya tiene datos **no se vuelve a correr el seed completo**; después de publicar se agregan solo los datos del
   taller (3 locales, la cuenta del técnico y 3 reparaciones), sin borrar nada:
   ```
   npm run db:migrate
   npm run deploy
   npm run db:seed:servicio
   ```
   La migración `0006_correlativo_pedidos` pasa la numeración de pedidos al correlativo y elimina la
   secuencia que usaba la versión anterior; la `0007_pasarela_pago` agrega las verificaciones de pago y los
   datos del comprobante. En ambos casos, `npm run db:migrate` y enseguida `npm run deploy`.
   La migración `0008_locales_pos` agrega el stock por local, la caja y las ventas presenciales, y numera la
   serie de cada local existente (el principal queda con la 1). Después de publicar se agregan solo los datos
   de demostración de la feature (cajeros, reparto de stock y tres ventas); repetirlo no duplica:
   ```
   npm run db:migrate
   npm run deploy
   npm run db:seed:locales
   ```
6. **Fotos de la galería.** Las fotos de demostración están en `public/img/productos/galeria/` (formato WebP,
   unos 10 MB en total) y viajan con el build como archivos estáticos del Worker: no hace falta subirlas a
   R2. R2 sigue guardando solo las fotos que sube el administrador. Mantener visible el enlace «Créditos de
   las fotos» del pie de página (`/creditos-fotos`): ahí se atribuyen las fotos de Wikimedia Commons según su
   licencia (CC0, dominio público, CC BY o CC BY-SA).
7. **WhatsApp.** El botón «Consultar por WhatsApp», el botón flotante y el enlace del pie toman el número de
   Panel → Configuración (campo «WhatsApp», con el formato `51` más los 9 dígitos del celular). Si la tienda
   no tuviera número, no se muestra ninguno de los tres. Es un enlace a `wa.me`: no usa la API de WhatsApp
   Business ni guarda conversaciones.
8. **Publicar:**
   ```
   npm run deploy
   ```

## 4. Comprobaciones

| Comprobación | Resultado esperado |
|---|---|
| `GET <URL>/api/health` | `{"ok":true}` (el Worker llega a la base) |
| Abrir `<URL>/` | Portada con categorías, ofertas, más vendidos y novedades |
| Comprar con «Pago seguro»: Visa `4009 1753 3280 6176`, titular `APRO`, 11/30, CVV 123 | Pedido `RC-…` en estado Pagado, con número de operación `OP-…` |
| Comprar con `4000 0000 0000 0002` | Rechazo sin pedido |
| Panel de Cloudflare → Worker → Triggers | Cron `0 * * * *` activo |
| Entrar a `<URL>/admin` con `admin@rcube.pe` | Resumen con ventas, pedidos pendientes y stock bajo |
| Panel → Productos → un producto → subir una foto de 2 MB o menos | La foto aparece en el panel y en la tienda desde `/api/media/productos/…` |
| Entrar a `<URL>/admin` con una cuenta de cliente | «No tienes permiso para entrar al panel» |
| Carrito con un producto → escribir `BIENVENIDO10` (cupón de demostración) | Desglose con «Cupón BIENVENIDO10» y el total recalculado con su IGV |
| Panel → Pedidos → pasar un pedido de un cliente a Enviado; como ese cliente, mirar la campana | El contador sube en un minuto como máximo y el aviso lleva al pedido |
| Mis pedidos → un pedido → «Ver comprobante» → Imprimir | Vista previa de una hoja A4 sin encabezado ni botones |
| Cabeceras de `<URL>/` | `Content-Security-Policy` y `X-Frame-Options: DENY` presentes |
| Abrir un producto de la tienda | Galería con 4 a 6 fotos, frase y destacados bajo el nombre, y «Consultar por WhatsApp» |
| Pulsar la foto grande del detalle | Vista ampliada con flechas; Escape la cierra y el foco vuelve al botón |
| Pie de página → «Créditos de las fotos» | Lista con autor, licencia y enlace de origen de cada foto externa |
| Panel → Pedidos → un pedido → «Escribir por WhatsApp» | Abre `wa.me/51<celular>` con el saludo y el número de pedido |
| Pie de página → «Servicio técnico» → consultar `RS-000001` con el DNI `70112233` | Estado Entregada y línea de tiempo, sin nombres |
| Entrar a `<URL>/admin` con `tecnico@rcube.pe` | Solo el módulo «Reparaciones» |
| Entrar con `caja.lince@rcube.pe` | Lleva a `/caja`; al abrir la caja se puede vender y ver la boleta con su QR |
| `GET <URL>/api/catalog/contact` | `{"name":"R Cube","whatsappNumber":"…"}` con el número de la configuración |

Cuentas de demostración: `admin@rcube.pe` (administrador), `tecnico@rcube.pe` (técnico),
`caja.lince@rcube.pe`, `caja.miraflores@rcube.pe` y `caja.sanmiguel@rcube.pe` (cajeros) y `mateo@demo.pe`, `lucia@demo.pe`,
`diego@demo.pe`, `valeria@demo.pe`, `andres@demo.pe` (clientes), con las contraseñas de `.env`.

## 5. Producción actual

| Pieza | Valor |
|---|---|
| Enlace público | https://r-cube-store.pages.dev |
| Worker | `r-cube` (web y API), con `workers_dev` y `preview_urls` apagados |
| Base de datos | PostgreSQL en Neon (São Paulo) a través de Hyperdrive `r-cube-db`, caché desactivada |
| Configuración | `wrangler.production.jsonc`; `wrangler.jsonc` queda para el desarrollo local y las pruebas |
| Fotos | Archivos estáticos del Worker; sin R2, por lo que la subida de fotos desde el panel no está activa |
| Puente | Proyecto de Pages `r-cube-store` (`infra/pages-proxy/`) que reenvía cada petición al Worker por el service binding `R_CUBE` |

`npm run deploy` compila con `vite build --mode cloudflare`, que toma `wrangler.production.jsonc`, y publica el
Worker. El proxy de Pages solo se vuelve a publicar si cambia `infra/pages-proxy/site/_worker.js`:

```
npx wrangler pages deploy infra/pages-proxy/site --project-name r-cube-store --branch main
```

## 6. Notas

- **Límite de CPU del plan gratuito.** El plan gratuito de Workers permite 10 ms de CPU por petición.
  El hash de contraseñas usa PBKDF2 nativo de WebCrypto para mantenerse bajo ese límite. Si el
  registro o el inicio de sesión fallan por CPU en producción, la opción es el plan Workers Paid; la
  decisión es de Rodrigo.
- **Respaldo de conexión.** Si Hyperdrive no conecta, revisar que la cadena sea la directa (en Neon, sin
  pooling ni `channel_binding`). Con Supabase, probar la cadena del pooler en modo sesión.
- **En Windows**, `cf deploy` falló en esta PC; usar `npm run deploy` (Wrangler).
- Los pagos son simulados: no se cobra dinero real ni se guardan números completos de tarjeta.
