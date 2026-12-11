# Quickstart: recorrido manual

## Preparación

```bash
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

## HU-89

1. Sin sesión, abrir la portada: se ven 8 categorías.
2. Entrar en Smartwatches, Audio, Monitores y PC de escritorio: cada una muestra 3 productos con foto.

## HU-90

1. Abrir «iPhone 15 Pro 256 GB»: secciones Pantalla, Rendimiento, Cámaras y Batería.
2. Abrir «Pasta térmica 4 g»: una sola lista, sin subtítulos.
3. Cambiar de tema y reducir la ventana a 320 píxeles: se lee sin desplazamiento lateral.

## HU-91

1. Ingresar como administrador y crear un producto en Monitores.
2. Llenar «Tamaño de pantalla» y «Resolución», agregar un dato libre y guardar.
3. Ver el producto en la tienda: datos en «Pantalla» y el libre en «Otras características».
4. Agregar un dato libre llamado «resolucion» y guardar: el panel avisa que está repetido.
5. Revisar la auditoría del panel: figura la edición.
