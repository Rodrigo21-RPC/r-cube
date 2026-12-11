import { eq, sql } from "drizzle-orm";
import type { Db } from "./client";
import * as s from "./schema";
import { buildSearchText } from "../shared/search";
import { couponDiscount, limaToday } from "../shared/coupon";
import { orderTotals } from "../shared/money";
import { orderStatusMessage } from "../shared/order-status";
import { formatRepairCode, warrantyUntil, type RepairStatus } from "../shared/repair";
import { hashPassword } from "../worker/password";
import { syncProductFromVariants } from "../worker/services/variants";
import { GALLERY } from "./gallery-data";

/** Datos de demostración de REQUISITOS §6 (FR-035, FR-036). Repetible: borra y vuelve a crear. */

const CATEGORIES = [
  { id: "cat-celulares", name: "Celulares", slug: "celulares" },
  { id: "cat-laptops", name: "Laptops", slug: "laptops" },
  { id: "cat-tablets", name: "Tablets", slug: "tablets" },
  { id: "cat-accesorios", name: "Accesorios y repuestos", slug: "accesorios-y-repuestos" },
  { id: "cat-smartwatches", name: "Smartwatches", slug: "smartwatches" },
  { id: "cat-audio", name: "Audio", slug: "audio" },
  { id: "cat-monitores", name: "Monitores", slug: "monitores" },
  { id: "cat-pc", name: "PC de escritorio", slug: "pc-de-escritorio" },
];

const BRANDS = [
  "Apple", "Samsung", "Xiaomi", "Motorola", "Google", "Huawei", "Sony", "OnePlus", "Nothing",
  "Lenovo", "HP", "Dell", "Asus", "Acer", "MSI", "Microsoft", "Kingston", "Fairphone", "R Cube Pro", "JBL", "BenQ", "Intel",
];
const slugify = (t: string) =>
  t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export type P = {
  name: string; brand: string; cat: "celulares" | "laptops" | "tablets" | "accesorios" | "smartwatches" | "audio" | "monitores" | "pc-de-escritorio";
  price: number; before?: number; stock: number; img?: string; active?: boolean;
  desc: string; specs: [string, string][];
};

export const PRODUCTS: P[] = [
  // Surtido de la feature 008 (HU-89). Va primero para que las «novedades» sigan siendo las de siempre.
  { name: "Apple Watch Series 7 45 mm", brand: "Apple", cat: "smartwatches", price: 1499, before: 1799, stock: 9, desc: "Reloj con pantalla Retina siempre activa, oxígeno en sangre y resistencia al agua.", specs: [["Pantalla", "Retina OLED siempre activa"], ["Tamaño de caja", "45 mm"], ["Sensores", "Ritmo cardíaco y oxígeno en sangre"], ["GPS", "Integrado"], ["Batería", "Hasta 18 horas"], ["Compatibilidad", "iPhone"], ["Resistencia", "50 m bajo el agua"]] },
  { name: "Samsung Galaxy Watch 46 mm", brand: "Samsung", cat: "smartwatches", price: 799, stock: 4, desc: "Reloj redondo con bisel giratorio, GPS y batería para varios días.", specs: [["Pantalla", "AMOLED de 1,3 pulgadas"], ["Tamaño de caja", "46 mm"], ["Sensores", "Ritmo cardíaco"], ["GPS", "Integrado"], ["Batería", "472 mAh"], ["Compatibilidad", "Android e iPhone"], ["Resistencia", "50 m bajo el agua"]] },
  { name: "Xiaomi Smart Band 7", brand: "Xiaomi", cat: "smartwatches", price: 179, stock: 35, desc: "Pulsera ligera con pantalla AMOLED y hasta 14 días de batería.", specs: [["Pantalla", "AMOLED de 1,62 pulgadas"], ["Sensores", "Ritmo cardíaco y oxígeno en sangre"], ["Batería", "Hasta 14 días"], ["Conectividad", "Bluetooth 5.2"], ["Resistencia", "50 m bajo el agua"], ["Peso", "13,5 g"]] },
  { name: "Sony WH-1000XM3", brand: "Sony", cat: "audio", price: 999, before: 1299, stock: 7, desc: "Audífonos de diadema con cancelación de ruido y hasta 30 horas de batería.", specs: [["Tipo", "Diadema inalámbrica"], ["Cancelación de ruido", "Activa"], ["Batería", "Hasta 30 horas"], ["Carga", "USB-C"], ["Conectividad", "Bluetooth 4.2, NFC y cable de 3,5 mm"], ["Peso", "255 g"]] },
  { name: "Apple AirPods Pro", brand: "Apple", cat: "audio", price: 849, stock: 14, desc: "Audífonos internos con cancelación activa de ruido y estuche de carga.", specs: [["Tipo", "Internos inalámbricos"], ["Cancelación de ruido", "Activa"], ["Batería", "Hasta 24 horas con el estuche"], ["Conectividad", "Bluetooth 5.0"], ["Compatibilidad", "iPhone, iPad y Mac"], ["Resistencia", "IPX4"]] },
  { name: "JBL Charge 4", brand: "JBL", cat: "audio", price: 499, before: 599, stock: 0, desc: "Parlante portátil resistente al agua que también carga tu celular.", specs: [["Tipo", "Parlante portátil"], ["Potencia", "30 W"], ["Batería", "Hasta 20 horas"], ["Carga", "USB-C"], ["Conectividad", "Bluetooth 4.2 y cable de 3,5 mm"], ["Resistencia", "IPX7"]] },
  { name: "Monitor Dell S3423DWC", brand: "Dell", cat: "monitores", price: 2399, stock: 5, desc: "Monitor curvo ultraancho de 34 pulgadas con conexión USB-C.", specs: [["Tamaño de pantalla", "34 pulgadas curva"], ["Resolución", "3440 x 1440"], ["Frecuencia", "100 Hz"], ["Panel", "VA"], ["Puertos", "2 HDMI, USB-C y USB"], ["Garantía", "12 meses"]] },
  { name: "Monitor BenQ XL2420T 24", brand: "BenQ", cat: "monitores", price: 899, before: 1099, stock: 6, desc: "Monitor para juegos de 24 pulgadas con imagen fluida a 120 Hz.", specs: [["Tamaño de pantalla", "24 pulgadas"], ["Resolución", "1920 x 1080"], ["Frecuencia", "120 Hz"], ["Panel", "TN"], ["Puertos", "HDMI, DisplayPort, DVI y VGA"], ["Garantía", "12 meses"]] },
  { name: "Monitor BenQ FP93GX 19", brand: "BenQ", cat: "monitores", price: 249, stock: 2, desc: "Monitor compacto de 19 pulgadas para oficina, con entradas DVI y VGA.", specs: [["Tamaño de pantalla", "19 pulgadas"], ["Resolución", "1280 x 1024"], ["Frecuencia", "75 Hz"], ["Panel", "TN"], ["Puertos", "DVI y VGA"], ["Garantía", "6 meses"]] },
  { name: "Mac mini M1", brand: "Apple", cat: "pc-de-escritorio", price: 2899, before: 3299, stock: 8, desc: "Computadora de escritorio compacta con chip M1; monitor y teclado aparte.", specs: [["Procesador", "Apple M1 de 8 núcleos"], ["RAM", "8 GB"], ["SSD", "256 GB"], ["GPU", "8 núcleos integrada"], ["Puertos", "2 Thunderbolt, 2 USB-A y HDMI"], ["Conectividad", "Wi-Fi 6 y Bluetooth 5.0"], ["Peso", "1,2 kg"]] },
  { name: "iMac 24 M1", brand: "Apple", cat: "pc-de-escritorio", price: 5999, stock: 3, desc: "Todo en uno con pantalla Retina 4.5K de 24 pulgadas, teclado y mouse.", specs: [["Procesador", "Apple M1 de 8 núcleos"], ["RAM", "8 GB"], ["SSD", "256 GB"], ["GPU", "7 núcleos integrada"], ["Conectividad", "Wi-Fi 6 y Bluetooth 5.0"], ["Contenido de la caja", "Teclado y mouse"]] },
  { name: "Intel NUC 8 Core i5", brand: "Intel", cat: "pc-de-escritorio", price: 1799, stock: 11, desc: "Mini PC con procesador Core i5 para oficina y estudio.", specs: [["Procesador", "Intel Core i5-8259U"], ["RAM", "8 GB"], ["SSD", "256 GB"], ["GPU", "Intel Iris Plus 655"], ["Puertos", "USB 3.1, HDMI y Ethernet"], ["Conectividad", "Wi-Fi y Bluetooth 5.0"], ["Garantía", "12 meses"]] },
  { name: "iPhone 15 Pro 256 GB", brand: "Apple", cat: "celulares", price: 4899, before: 5299, stock: 12, img: "celular-iphone-15-pro.jpg", desc: "Diseño en titanio, chip A17 Pro y cámara principal de 48 MP con zoom óptico de 3x.", specs: [["Pantalla", "6,1 pulgadas"], ["Almacenamiento", "256 GB"], ["Cámara", "48 MP"], ["Batería", "Hasta 23 h de video"]] },
  { name: "iPhone 13 Pro 128 GB", brand: "Apple", cat: "celulares", price: 2999, stock: 4, img: "iphone-13-pro.jpg", desc: "Pantalla ProMotion de 120 Hz y triple cámara para foto y video profesional.", specs: [["Pantalla", "6,1 pulgadas"], ["Almacenamiento", "128 GB"], ["Cámara", "12 MP triple"]] },
  { name: "iPhone SE 64 GB", brand: "Apple", cat: "celulares", price: 1699, stock: 9, img: "celular-iphone-se.jpg", desc: "Compacto, con Touch ID y el rendimiento del chip A15 Bionic.", specs: [["Pantalla", "4,7 pulgadas"], ["Almacenamiento", "64 GB"], ["Cámara", "12 MP"]] },
  { name: "Samsung Galaxy S23 256 GB", brand: "Samsung", cat: "celulares", price: 2999, before: 3499, stock: 15, img: "celular-galaxy-s23.png", desc: "Snapdragon 8 Gen 2, cámara de 50 MP con modo noche y pantalla Dynamic AMOLED 2X.", specs: [["Pantalla", "6,1 pulgadas"], ["RAM", "8 GB"], ["Almacenamiento", "256 GB"]] },
  { name: "Samsung Galaxy S22 Ultra 256 GB", brand: "Samsung", cat: "celulares", price: 3299, stock: 0, img: "galaxy-s22-ultra.jpg", desc: "S Pen integrado, zoom espacial de 100x y pantalla de 6,8 pulgadas.", specs: [["Pantalla", "6,8 pulgadas"], ["RAM", "12 GB"], ["Cámara", "108 MP"]] },
  { name: "Xiaomi Redmi Note 12 128 GB", brand: "Xiaomi", cat: "celulares", price: 899, stock: 30, img: "celular-redmi-note-12.jpg", desc: "Pantalla AMOLED de 120 Hz, carga rápida de 33 W y gran batería.", specs: [["Pantalla", "6,67 pulgadas"], ["RAM", "6 GB"], ["Batería", "5000 mAh"]] },
  { name: "Xiaomi 13T Pro 512 GB", brand: "Xiaomi", cat: "celulares", price: 3199, before: 3599, stock: 6, img: "xiaomi-13t-pro.jpg", desc: "Óptica Leica, carga de 120 W y procesador Dimensity 9200+.", specs: [["Pantalla", "6,67 pulgadas"], ["RAM", "12 GB"], ["Almacenamiento", "512 GB"]] },
  { name: "Motorola Edge 60 Pro", brand: "Motorola", cat: "celulares", price: 2199, stock: 8, img: "celular-motorola-edge-60-pro.jpg", desc: "Pantalla curva pOLED, resistencia IP68 y cámara de 50 MP.", specs: [["Pantalla", "6,7 pulgadas"], ["RAM", "12 GB"], ["Resistencia", "IP68"]] },
  { name: "Google Pixel 8 128 GB", brand: "Google", cat: "celulares", price: 2799, stock: 5, img: "celular-pixel-8.png", desc: "Chip Tensor G3 y fotografía computacional con las funciones de IA de Google.", specs: [["Pantalla", "6,2 pulgadas"], ["RAM", "8 GB"], ["Cámara", "50 MP"]] },
  { name: "Huawei P60", brand: "Huawei", cat: "celulares", price: 2599, stock: 3, img: "celular-huawei-p60.jpg", desc: "Cámara XMAGE con apertura variable y diseño elegante.", specs: [["Pantalla", "6,67 pulgadas"], ["RAM", "8 GB"], ["Almacenamiento", "256 GB"]] },
  { name: "Sony Xperia Z5", brand: "Sony", cat: "celulares", price: 799, stock: 2, img: "celular-sony-xperia-z5.jpg", desc: "Clásico resistente al agua con cámara de 23 MP.", specs: [["Pantalla", "5,2 pulgadas"], ["Cámara", "23 MP"]] },
  { name: "OnePlus 13R", brand: "OnePlus", cat: "celulares", price: 2499, stock: 7, img: "celular-oneplus-13r.jpg", desc: "Snapdragon 8 Gen 3, batería de 6000 mAh y carga de 80 W.", specs: [["Pantalla", "6,78 pulgadas"], ["RAM", "12 GB"], ["Batería", "6000 mAh"]] },
  { name: "Nothing Phone (2)", brand: "Nothing", cat: "celulares", price: 2299, stock: 0, img: "celular-nothing-phone-2.png", desc: "Interfaz Glyph en la parte trasera y Nothing OS limpio.", specs: [["Pantalla", "6,7 pulgadas"], ["RAM", "12 GB"]] },
  { name: "MacBook Air M1 256 GB", brand: "Apple", cat: "laptops", price: 3499, before: 3999, stock: 10, img: "macbook-air-m1.png", desc: "Chip M1, sin ventilador y con hasta 18 horas de batería.", specs: [["Pantalla", "13,3 pulgadas"], ["RAM", "8 GB"], ["SSD", "256 GB"]] },
  { name: "MacBook Pro 16 M3 Pro", brand: "Apple", cat: "laptops", price: 10999, stock: 3, img: "laptop-macbook-pro-16.jpg", desc: "Pantalla Liquid Retina XDR y rendimiento profesional para edición.", specs: [["Pantalla", "16,2 pulgadas"], ["RAM", "18 GB"], ["SSD", "512 GB"]] },
  { name: "Dell XPS 13", brand: "Dell", cat: "laptops", price: 5799, stock: 4, img: "laptop-dell-xps.jpg", desc: "Ultraportátil con pantalla InfinityEdge y construcción en aluminio.", specs: [["Pantalla", "13,4 pulgadas"], ["RAM", "16 GB"], ["SSD", "512 GB"]] },
  { name: "Dell Inspiron 15", brand: "Dell", cat: "laptops", price: 2599, stock: 11, img: "laptop-dell-inspiron.png", desc: "Equipo confiable para estudio y oficina con teclado numérico.", specs: [["Pantalla", "15,6 pulgadas"], ["RAM", "8 GB"], ["SSD", "512 GB"]] },
  { name: "HP Pavilion 15", brand: "HP", cat: "laptops", price: 2799, before: 3199, stock: 9, img: "laptop-hp-pavilion.jpg", desc: "Procesador Intel Core i7 y audio B&O para el día a día.", specs: [["Pantalla", "15,6 pulgadas"], ["RAM", "16 GB"], ["SSD", "512 GB"]] },
  { name: "HP Spectre x360", brand: "HP", cat: "laptops", price: 6499, stock: 2, img: "laptop-hp-spectre.png", desc: "Convertible 2 en 1 con pantalla OLED táctil y lápiz incluido.", specs: [["Pantalla", "14 pulgadas OLED"], ["RAM", "16 GB"], ["SSD", "1 TB"]] },
  { name: "Lenovo ThinkPad X1 Carbon", brand: "Lenovo", cat: "laptops", price: 7299, stock: 5, img: "laptop-thinkpad-x1-carbon.jpg", desc: "Ligera, resistente y con el teclado de referencia para profesionales.", specs: [["Pantalla", "14 pulgadas"], ["RAM", "16 GB"], ["SSD", "1 TB"]] },
  { name: "Asus Vivobook 15", brand: "Asus", cat: "laptops", price: 1999, stock: 14, img: "laptop-asus-vivobook.jpg", desc: "Buena relación precio y rendimiento para estudiantes.", specs: [["Pantalla", "15,6 pulgadas"], ["RAM", "8 GB"], ["SSD", "512 GB"]] },
  { name: "Asus Zenbook 14 OLED", brand: "Asus", cat: "laptops", price: 4299, stock: 6, img: "laptop-asus-zenbook.jpg", desc: "Pantalla OLED 2.8K y peso de solo 1,2 kg.", specs: [["Pantalla", "14 pulgadas OLED"], ["RAM", "16 GB"], ["SSD", "1 TB"]] },
  { name: "Acer Swift Go 14", brand: "Acer", cat: "laptops", price: 3299, stock: 0, img: "laptop-acer-swift.jpg", desc: "Delgada, con Intel Core Ultra y cámara QHD.", specs: [["Pantalla", "14 pulgadas"], ["RAM", "16 GB"], ["SSD", "512 GB"]] },
  { name: "MSI Katana 15 Gaming", brand: "MSI", cat: "laptops", price: 5499, stock: 4, img: "laptop-msi-gaming.png", desc: "RTX 4060 y pantalla de 144 Hz para jugar en serio.", specs: [["Pantalla", "15,6 pulgadas 144 Hz"], ["RAM", "16 GB"], ["GPU", "RTX 4060"]] },
  { name: "Microsoft Surface Laptop 5", brand: "Microsoft", cat: "laptops", price: 4999, stock: 3, img: "laptop-surface-laptop.png", desc: "Pantalla táctil PixelSense y acabado en Alcantara.", specs: [["Pantalla", "13,5 pulgadas"], ["RAM", "8 GB"], ["SSD", "512 GB"]] },
  { name: "iPad 10.ª generación 64 GB", brand: "Apple", cat: "tablets", price: 1899, stock: 8, desc: "Pantalla Liquid Retina de 10,9 pulgadas y USB-C.", specs: [["Pantalla", "10,9 pulgadas"], ["Almacenamiento", "64 GB"]] },
  { name: "Samsung Galaxy Tab S9 128 GB", brand: "Samsung", cat: "tablets", price: 3299, before: 3699, stock: 5, desc: "Pantalla Dynamic AMOLED 2X, S Pen incluido y resistencia IP68.", specs: [["Pantalla", "11 pulgadas"], ["RAM", "8 GB"]] },
  { name: "Xiaomi Pad 6 128 GB", brand: "Xiaomi", cat: "tablets", price: 1499, stock: 0, desc: "Pantalla de 144 Hz y cuatro parlantes con Dolby Atmos.", specs: [["Pantalla", "11 pulgadas"], ["RAM", "6 GB"]] },
  { name: "Lenovo Tab M10", brand: "Lenovo", cat: "tablets", price: 699, stock: 20, desc: "Tablet familiar con perfiles para niños y gran batería.", specs: [["Pantalla", "10,1 pulgadas"], ["RAM", "4 GB"]] },
  { name: "Batería para celular de reemplazo", brand: "R Cube Pro", cat: "accesorios", price: 89, stock: 40, img: "repuesto-bateria-celular.jpg", desc: "Batería de iones de litio compatible con modelos populares.", specs: [["Capacidad", "3000 mAh"], ["Garantía", "6 meses"]] },
  { name: "Batería para laptop 6 celdas", brand: "R Cube Pro", cat: "accesorios", price: 189, stock: 15, img: "repuesto-bateria-laptop.jpg", desc: "Batería de reemplazo de 6 celdas para laptops de 15 pulgadas.", specs: [["Celdas", "6"], ["Voltaje", "11,1 V"]] },
  { name: "Cooler y disipador para laptop", brand: "R Cube Pro", cat: "accesorios", price: 129, stock: 10, img: "repuesto-cooler-heatsink.jpg", desc: "Conjunto de ventilador y disipador de cobre.", specs: [["Material", "Cobre"], ["Conector", "4 pines"]] },
  { name: "Fairphone módulo de cámara", brand: "Fairphone", cat: "accesorios", price: 249, stock: 5, img: "repuesto-fairphone-modular.jpg", desc: "Módulo reparable para teléfonos Fairphone.", specs: [["Compatibilidad", "Fairphone 4"]] },
  { name: "Kit de herramientas de precisión 32 en 1", brand: "R Cube Pro", cat: "accesorios", price: 59, before: 79, stock: 50, img: "repuesto-kit-herramientas.jpg", desc: "Destornilladores de precisión para reparar celulares y laptops.", specs: [["Piezas", "32"], ["Estuche", "Sí"]] },
  { name: "Pasta térmica 4 g", brand: "R Cube Pro", cat: "accesorios", price: 35, stock: 60, img: "repuesto-pasta-termica.jpg", desc: "Pasta de alta conductividad para procesadores y GPU.", specs: [["Conductividad", "8,5 W/mK"], ["Peso", "4 g"]] },
  { name: "Memoria RAM DDR4 16 GB", brand: "Kingston", cat: "accesorios", price: 179, stock: 25, img: "repuesto-ram-modulos.jpg", desc: "Módulo SO-DIMM de 3200 MHz para laptops.", specs: [["Capacidad", "16 GB"], ["Velocidad", "3200 MHz"]] },
  { name: "SSD NVMe 1 TB", brand: "Kingston", cat: "accesorios", price: 299, stock: 18, img: "repuesto-ssd-nvme.jpg", desc: "Unidad M.2 PCIe 4.0 con lectura de hasta 7000 MB/s.", specs: [["Capacidad", "1 TB"], ["Interfaz", "PCIe 4.0"]] },
  { name: "Samsung Galaxy S10 (descontinuado)", brand: "Samsung", cat: "celulares", price: 999, stock: 5, active: false, desc: "Modelo retirado de la venta; se conserva por pedidos anteriores.", specs: [["Pantalla", "6,1 pulgadas"]] },
];

const CUSTOMERS = [
  { name: "Mateo Quispe", email: "mateo@demo.pe", phone: "987654321", address: "Av. José Larco 743, Dpto. 401", district: "Miraflores" },
  { name: "Lucía Huamán", email: "lucia@demo.pe", phone: "912345678", address: "Jr. Carabaya 220", district: "Cercado de Lima" },
  { name: "Diego Mamani", email: "diego@demo.pe", phone: "998877665", address: "Calle Los Pinos 15", district: "San Isidro" },
  { name: "Valeria Rojas", email: "valeria@demo.pe", phone: "955443322", address: "Av. Universitaria 1801", district: "San Miguel" },
  { name: "Andrés Flores", email: "andres@demo.pe", phone: "966778899", address: "Mz. B Lt. 4, Urb. Santa Rosa", district: "Callao" },
];

const ZONES = [
  { id: "zona-lima-centro", name: "Lima Centro (Miraflores, San Isidro, Cercado)", costCents: 1000, sortOrder: 1 },
  { id: "zona-lima-periferia", name: "Lima Norte, Sur y Este", costCents: 1800, sortOrder: 2 },
  { id: "zona-callao", name: "Callao", costCents: 1500, sortOrder: 3 },
];

/** Entrada del manifiesto de fotos y textos de un producto; el seed falla si falta (feature 004). */
function galleryOf(name: string) {
  const entry = GALLERY[slugify(name)];
  if (!entry) throw new Error(`Falta la entrada de «${name}» en src/db/gallery-data.ts`);
  return entry;
}

function productRow(p: P, i: number) {
  return {
    id: `prod-${slugify(p.name)}`,
    slug: slugify(p.name),
    name: p.name,
    brandId: `brand-${slugify(p.brand)}`,
    categoryId: CATEGORIES.find((c) => c.slug.startsWith(p.cat))!.id,
    description: p.desc,
    specs: p.specs.map(([label, value]) => ({ label, value })),
    priceCents: p.price * 100,
    compareAtCents: p.before ? p.before * 100 : null,
    stock: p.stock,
    active: p.active ?? true,
    searchText: buildSearchText(p.name, p.brand, p.desc),
    tagline: galleryOf(p.name).tagline,
    highlights: galleryOf(p.name).highlights,
    createdAt: new Date(new Date("2026-06-01T15:00:00Z").getTime() + i * 86_400_000),
  };
}

/** Fotos de la galería desde el manifiesto (feature 004): id `img-<id del producto>-<n>`, posición n - 1. */
function imageRows(productId: string, name: string) {
  return galleryOf(name).photos.map((ph, n) => ({
    id: `img-${productId}-${n + 1}`,
    productId,
    url: ph.url,
    alt: ph.alt,
    position: n,
    origin: ph.origin,
    creditAuthor: ph.credit?.author ?? "",
    creditLicense: ph.credit?.license ?? "",
    creditUrl: ph.credit?.url ?? "",
  }));
}

const NEW_CATEGORIES = new Set(["smartwatches", "audio", "monitores", "pc-de-escritorio"]);

/**
 * Agrega el surtido de la feature 008 a una base que ya tiene datos, sin borrar nada (HU-89). Solo inserta lo que
 * falta y devuelve cuántos productos creó. Las marcas se resuelven por su dirección por si ya existían.
 */
export async function seedCatalog(db: Db): Promise<number> {
  const rows = PRODUCTS.map(productRow);
  const wanted = PRODUCTS.flatMap((p, i) => (NEW_CATEGORIES.has(p.cat) ? [{ source: p, row: rows[i]! }] : []));
  await db.insert(s.category).values(CATEGORIES.map((c, i) => ({ ...c, sortOrder: i + 1 })).filter((c) => NEW_CATEGORIES.has(c.slug))).onConflictDoNothing();
  await db.insert(s.brand).values([...new Set(wanted.map((w) => w.source.brand))].map((name) => ({ id: `brand-${slugify(name)}`, name, slug: slugify(name) }))).onConflictDoNothing();
  const brandIds = new Map((await db.select({ id: s.brand.id, slug: s.brand.slug }).from(s.brand)).map((b) => [b.slug, b.id]));
  const categoryIds = new Map((await db.select({ id: s.category.id, slug: s.category.slug }).from(s.category)).map((c) => [c.slug, c.id]));

  const created = await db
    .insert(s.product)
    .values(wanted.map((w) => ({ ...w.row, brandId: brandIds.get(slugify(w.source.brand))!, categoryId: categoryIds.get(w.source.cat)! })))
    .onConflictDoNothing()
    .returning({ id: s.product.id, name: s.product.name, stock: s.product.stock });
  if (created.length === 0) return 0;
  await db.insert(s.productImage).values(created.flatMap((p) => imageRows(p.id, p.name)));
  const withStock = created.filter((p) => p.stock > 0);
  await db.insert(s.stockMovement).values(
    withStock.map((p) => ({ id: `mov-${p.id}-0`, productId: p.id, delta: p.stock, stockBefore: 0, stockAfter: p.stock, source: "inicial" as const, reason: "Stock inicial de demostración", actorType: "sistema" as const })),
  );
  return created.length;
}

export async function runSeed(db: Db, passwords: { admin: string; customer: string; staff?: string }) {
  await db.execute(sql`TRUNCATE TABLE audit_log, stock_movement, order_event, payment, order_item, orders, cart_item, product_image,
    notification, review, favorite, address, coupon, product_variant,
    product, brand, category, delivery_zone, store_settings, session, account, verification,
    repair_event, repair_part, repair, store, rate_limit, "user" RESTART IDENTITY CASCADE`);
  await db.execute(sql`UPDATE correlative SET last_value = 0 WHERE name IN ('repair', 'operation')`);
  await db.execute(sql`DELETE FROM correlative WHERE name LIKE 'doc:%'`);

  await db.insert(s.category).values(CATEGORIES.map((c, i) => ({ ...c, sortOrder: i + 1 })));
  await db.insert(s.brand).values(BRANDS.map((name) => ({ id: `brand-${slugify(name)}`, name, slug: slugify(name) })));

  const products = PRODUCTS.map(productRow);
  await db.insert(s.product).values(products);
  await db.insert(s.productImage).values(products.flatMap((p, i) => imageRows(p.id, PRODUCTS[i]!.name)));

  await seedVariants(db);

  await db.insert(s.deliveryZone).values(ZONES);
  await db.insert(s.storeSettings).values({
    id: 1,
    whatsappNumber: "51987000111",
    yapeNumber: "987000111",
    plinNumber: "987000222",
    yapeQrUrl: "/img/yape-qr.svg",
    bankName: "Banco de Ejemplo (modo de prueba)",
    bankHolder: "R Cube S.A.C.",
    bankAccount: "191-2345678-0-12",
    bankCci: "00219100234567801254",
    pickupAddress: "Av. Arequipa 2450, Lince, Lima (lunes a sábado, 10:00 a 19:00)",
    enabledMethods: ["card", "yape_plin", "transfer", "whatsapp"],
  });

  const adminHash = await hashPassword(passwords.admin);
  const customerHash = await hashPassword(passwords.customer);
  const users = [
    { id: "user-admin", name: "Administrador R Cube", email: "admin@rcube.pe", phone: "987000111", role: "administrador" as const },
    ...CUSTOMERS.map((c, i) => ({
      id: `user-cliente-${i + 1}`, name: c.name, email: c.email, phone: c.phone, role: "cliente" as const,
      addressLine: c.address, district: c.district,
    })),
  ];
  await db.insert(s.user).values(users.map((u) => ({ ...u, emailVerified: true })));
  await db.insert(s.account).values(
    users.map((u) => ({
      id: `acc-${u.id}`, accountId: u.id, providerId: "credential", userId: u.id,
      password: u.role === "administrador" ? adminHash : customerHash,
    })),
  );

  // Cupones de demostración (HU-49, HU-50): uno vigente, uno vencido y uno agotado por el pedido de demostración que lo usa.
  const dayOf = (days: number) => new Date(new Date(`${limaToday()}T12:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10);
  const COUPONS = [
    { id: "cup-bienvenido10", code: "BIENVENIDO10", kind: "percent" as const, value: 10, startsOn: dayOf(-30), endsOn: dayOf(60), maxUses: 50, usedCount: 0 },
    { id: "cup-verano5", code: "VERANO5", kind: "fixed" as const, value: 500, startsOn: dayOf(-90), endsOn: dayOf(-10), maxUses: 100, usedCount: 0 },
    { id: "cup-ultimo", code: "ULTIMO", kind: "percent" as const, value: 10, startsOn: dayOf(-30), endsOn: dayOf(60), maxUses: 1, usedCount: 1 },
  ];
  await db.insert(s.coupon).values(COUPONS);

  // 8 pedidos en distintos estados, coherentes con el stock y la línea de tiempo.
  const byName = (n: string) => products.find((p) => p.name.startsWith(n))!;
  const ORDERS: {
    user: number; status: s.OrderStatusDb; method: s.PaymentMethod; delivery: "pickup" | "delivery";
    zone?: string; items: [string, number][]; daysAgo: number; path: s.OrderStatusDb[]; reason?: string; code?: string; coupon?: string;
  }[] = [
    { user: 1, status: "delivered", method: "card", delivery: "delivery", zone: "zona-lima-centro", items: [["iPhone 15 Pro", 1]], daysAgo: 20, path: ["paid", "preparing", "shipped", "delivered"] },
    { user: 2, status: "shipped", method: "yape_plin", delivery: "delivery", zone: "zona-lima-periferia", items: [["Xiaomi Redmi Note 12", 2]], daysAgo: 6, path: ["pending_payment", "paid", "preparing", "shipped"], code: "40028871" },
    { user: 3, status: "preparing", method: "transfer", delivery: "pickup", items: [["MacBook Air M1", 1], ["Pasta térmica", 2]], daysAgo: 4, path: ["pending_payment", "paid", "preparing"] },
    { user: 4, status: "paid", method: "card", delivery: "delivery", zone: "zona-callao", items: [["Samsung Galaxy S23", 1]], daysAgo: 2, path: ["paid"], coupon: "ULTIMO" },
    { user: 5, status: "pending_payment", method: "whatsapp", delivery: "delivery", zone: "zona-callao", items: [["Asus Vivobook 15", 1]], daysAgo: 0, path: ["pending_payment"] },
    { user: 1, status: "cancelled", method: "yape_plin", delivery: "pickup", items: [["Google Pixel 8", 1]], daysAgo: 10, path: ["pending_payment", "cancelled"], reason: "Pago no recibido en 24 h", code: "11223344" },
    { user: 2, status: "delivered", method: "card", delivery: "pickup", items: [["Kit de herramientas", 1], ["SSD NVMe", 1]], daysAgo: 15, path: ["paid", "preparing", "delivered"] },
    { user: 3, status: "pending_payment", method: "yape_plin", delivery: "delivery", zone: "zona-lima-centro", items: [["Memoria RAM", 2]], daysAgo: 0, path: ["pending_payment"], code: "77889900" },
  ];

  const now = Date.now();
  const notifications: (typeof s.notification.$inferInsert)[] = [];
  for (const [i, o] of ORDERS.entries()) {
    const customer = CUSTOMERS[o.user - 1]!;
    const userId = `user-cliente-${o.user}`;
    const lines = o.items.map(([n, quantity]) => {
      const p = byName(n);
      return { p, quantity, unitPriceCents: p.priceCents };
    });
    const zone = ZONES.find((z) => z.id === o.zone);
    const cp = COUPONS.find((c) => c.code === o.coupon);
    const subtotal = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
    const totals = orderTotals(lines, zone?.costCents ?? 0, cp ? couponDiscount(cp.kind, cp.value, subtotal) : 0);
    const id = `order-demo-${i + 1}`;
    const created = new Date(now - o.daysAgo * 86_400_000 - (8 - i) * 3_600_000);
    await db.insert(s.orders).values({
      id, number: `RC-${String(i + 1).padStart(6, "0")}`, userId, status: o.status,
      deliveryMethod: o.delivery, deliveryZoneId: zone?.id ?? null,
      shipName: o.delivery === "delivery" ? customer.name : null,
      shipPhone: o.delivery === "delivery" ? customer.phone : null,
      shipAddress: o.delivery === "delivery" ? customer.address : null,
      shipDistrict: o.delivery === "delivery" ? customer.district : null,
      ...totals, couponId: cp?.id ?? null, couponCode: cp?.code ?? null, paymentMethod: o.method, createdAt: created,
    });
    await db.insert(s.orderItem).values(
      lines.map((l, j) => ({
        id: `${id}-item-${j + 1}`, orderId: id, productId: l.p.id, productName: l.p.name,
        unitPriceCents: l.unitPriceCents, quantity: l.quantity, lineTotalCents: l.unitPriceCents * l.quantity,
        imageUrl: `/img/productos/${PRODUCTS.find((x) => x.name === l.p.name)?.img ?? ""}`,
      })),
    );
    const paidLike = o.path.includes("paid");
    await db.insert(s.payment).values({
      id: `${id}-pay`, orderId: id, method: o.method,
      status: o.method === "card" ? "approved" : paidLike ? "confirmed" : o.status === "cancelled" ? "rejected" : "pending",
      amountCents: totals.totalCents, cardLast4: o.method === "card" ? "1111" : null, operationCode: o.code ?? null,
    });
    let from: s.OrderStatusDb | null = null;
    for (const [k, to] of o.path.entries()) {
      const actor = k === 0 ? "cliente" : to === "cancelled" ? "sistema" : "administrador";
      await db.insert(s.orderEvent).values({
        id: `${id}-ev-${k + 1}`, orderId: id, fromStatus: from, toStatus: to, actorType: actor,
        actorUserId: actor === "cliente" ? userId : actor === "administrador" ? "user-admin" : null,
        reason: to === "cancelled" ? (o.reason ?? null) : null,
        createdAt: new Date(created.getTime() + k * 6 * 3_600_000),
      });
      // Aviso al cliente por cada cambio del administrador o del sistema (HU-53); los de más de 5 días ya están leídos.
      if (actor !== "cliente") {
        const at = new Date(created.getTime() + k * 6 * 3_600_000);
        const number = `RC-${String(i + 1).padStart(6, "0")}`;
        notifications.push({
          id: `${id}-notif-${k + 1}`, userId, orderId: id, orderNumber: number, message: orderStatusMessage(number, to, o.reason),
          readAt: now - at.getTime() > 5 * 86_400_000 ? new Date(at.getTime() + 3_600_000) : null, createdAt: at,
        });
      }
      from = to;
    }
  }
  // Reseñas (HU-46, HU-47, RN-09): solo de productos de pedidos Entregados. Mateo reseña su iPhone; la de Lucía
  // está oculta para demostrar la moderación; el kit de herramientas de Lucía queda sin reseñar para probar el formulario.
  await db.insert(s.review).values([
    { id: "rev-demo-1", productId: byName("iPhone 15 Pro").id, userId: "user-cliente-1", rating: 5, comment: "Titanio ligero y una cámara espectacular. Llegó bien embalado.", createdAt: new Date(now - 12 * 86_400_000) },
    { id: "rev-demo-2", productId: byName("SSD NVMe").id, userId: "user-cliente-2", rating: 1, comment: "Este comentario no habla del producto (ejemplo de reseña ocultada).", hidden: true, createdAt: new Date(now - 9 * 86_400_000) },
  ]);
  // Direcciones guardadas (HU-48): la dirección del perfil de cada cliente es la predeterminada y dos clientes tienen una segunda.
  await db.insert(s.address).values([
    ...CUSTOMERS.map((c, i) => ({ id: `addr-demo-${i + 1}`, userId: `user-cliente-${i + 1}`, label: "Casa", recipientName: c.name, phone: c.phone, line: c.address, district: c.district, isDefault: true })),
    { id: "addr-demo-6", userId: "user-cliente-1", label: "Trabajo", recipientName: "Mateo Quispe", phone: "987654321", line: "Av. Javier Prado Este 4200", district: "Santiago de Surco", reference: "Torre B, piso 5", isDefault: false },
    { id: "addr-demo-7", userId: "user-cliente-3", label: "Casa de mis padres", recipientName: "Rosa Mamani", phone: "955112233", line: "Av. Grau 310", district: "Barranco", isDefault: false },
  ]);
  // Favoritos (HU-45): incluye un producto agotado, uno inactivo y uno con variantes para mostrar sus estados.
  const favs: [number, string[]][] = [
    [1, ["iPhone 13 Pro", "MacBook Pro 16", "Lenovo Tab M10"]],
    [2, ["Samsung Galaxy S22 Ultra", "Xiaomi 13T Pro", "Dell XPS 13"]],
    [3, ["Samsung Galaxy S10", "Huawei P60"]],
    [4, ["Motorola Edge 60 Pro", "Google Pixel 8"]],
  ];
  await db.insert(s.favorite).values(favs.flatMap(([user, names]) => names.map((n) => ({ userId: `user-cliente-${user}`, productId: byName(n).id }))));
  if (notifications.length) await db.insert(s.notification).values(notifications);
  await db.execute(sql`UPDATE correlative SET last_value = ${ORDERS.length} WHERE name = 'order'`);
  await seedStockHistory(db);
  await seedWorkshop(db, passwords.staff ?? passwords.admin);
}

const STORES = [
  { id: "local-lince", name: "R Cube Lince", address: "Av. Arequipa 2450", district: "Lince", hours: "Lunes a sábado de 10:00 a 19:00", phone: "987000111", isMain: true, sortOrder: 1, seriesNumber: 1 },
  { id: "local-miraflores", name: "R Cube Miraflores", address: "Av. José Larco 345", district: "Miraflores", hours: "Lunes a sábado de 10:00 a 20:00", phone: "987000222", isMain: false, sortOrder: 2, seriesNumber: 2 },
  { id: "local-san-miguel", name: "R Cube San Miguel", address: "Av. La Marina 2000", district: "San Miguel", hours: "Todos los días de 11:00 a 20:00", phone: "987000333", isMain: false, sortOrder: 3, seriesNumber: 3 },
];

/**
 * Locales, técnico y reparaciones de demostración (feature 005). Solo agrega: se puede ejecutar sobre una base con
 * datos (npm run db:seed:servicio) y repetirlo no duplica nada.
 */
export async function seedWorkshop(db: Db, staffPassword: string) {
  await db.insert(s.store).values(STORES).onConflictDoNothing();

  const technicianId = "user-tecnico";
  const [created] = await db
    .insert(s.user)
    .values({ id: technicianId, name: "Técnico R Cube", email: "tecnico@rcube.pe", phone: "987000333", role: "tecnico", emailVerified: true })
    .onConflictDoNothing()
    .returning({ id: s.user.id });
  if (created) {
    await db.insert(s.account).values({
      id: `acc-${technicianId}`, accountId: technicianId, providerId: "credential", userId: technicianId,
      password: await hashPassword(staffPassword),
    });
  }

  // Las reparaciones de muestra son de los dos primeros clientes de demostración; sin ellos no se crean.
  const emails = [CUSTOMERS[0]!.email, CUSTOMERS[1]!.email];
  const owners = await Promise.all(emails.map((email) => db.select({ id: s.user.id }).from(s.user).where(eq(s.user.email, email))));
  const [first, second] = owners.map((o) => o[0]?.id);
  if (!first || !second) return;
  const [technician] = await db.select({ id: s.user.id }).from(s.user).where(eq(s.user.email, "tecnico@rcube.pe"));
  const [done] = await db.select({ id: s.repair.id }).from(s.repair).where(eq(s.repair.id, "reparacion-demo-1"));
  if (done || !technician) return;

  const [settings] = await db.select({ fee: s.storeSettings.diagnosisFeeCents }).from(s.storeSettings).where(eq(s.storeSettings.id, 1));
  const fee = settings?.fee ?? 3000;
  const [part] = await db
    .select({ id: s.product.id, name: s.product.name, priceCents: s.product.priceCents })
    .from(s.product)
    .where(eq(s.product.id, `prod-${slugify("Pasta térmica 4 g")}`));

  const quotedPath: RepairStatus[] = ["requested", "received", "diagnosing", "quoted"];
  const DEMO = [
    {
      userId: first, daysAgo: 12, path: [...quotedPath, "approved", "repairing", "ready", "delivered"] as RepairStatus[],
      deviceType: "celular" as const, deviceBrand: "Samsung", deviceModel: "Galaxy S21", ownerDni: "70112233",
      issue: "No carga: el cable se mueve y a veces no reconoce el cargador.", accessories: "Funda",
      diagnosis: "El puerto de carga tenía los contactos dañados; se cambió y se limpió la placa.",
      laborCents: 9000, withPart: false, estimatedDays: 2,
    },
    {
      userId: second, daysAgo: 3, path: quotedPath,
      deviceType: "laptop" as const, deviceBrand: "Lenovo", deviceModel: "IdeaPad 3", ownerDni: "45667788",
      issue: "Se calienta mucho y se apaga sola después de unos minutos de uso.", accessories: "Cargador",
      diagnosis: "El disipador está obstruido y la pasta térmica reseca. Requiere limpieza y cambio de pasta.",
      laborCents: 7000, withPart: true, estimatedDays: 3,
    },
    {
      userId: first, daysAgo: 0, path: ["requested"] as RepairStatus[],
      deviceType: "tablet" as const, deviceBrand: "Apple", deviceModel: "iPad 9.ª generación", ownerDni: "70112233",
      issue: "La pantalla táctil no responde en la parte inferior.", accessories: "",
      diagnosis: "", laborCents: 0, withPart: false, estimatedDays: null,
    },
  ];

  await db.transaction(async (tx) => {
    // El mismo correlativo que usa la aplicación: sin saltos ni choques con solicitudes reales.
    const [counter] = await tx
      .update(s.correlative)
      .set({ lastValue: sql`${s.correlative.lastValue} + ${DEMO.length}` })
      .where(eq(s.correlative.name, "repair"))
      .returning({ last: s.correlative.lastValue });
    let number = counter!.last - DEMO.length;
    for (const [i, d] of DEMO.entries()) {
      const id = `reparacion-demo-${i + 1}`;
      const status = d.path.at(-1)!;
      const quoted = d.path.includes("quoted");
      const delivered = status === "delivered";
      const start = Date.now() - d.daysAgo * 86_400_000 - (d.path.length - 1) * 3_600_000;
      const at = (k: number) => new Date(start + k * 3_600_000);
      const usesPart = d.withPart && part !== undefined;
      const partsCents = usesPart ? part.priceCents : 0;
      const totalCents = partsCents + d.laborCents;
      await tx.insert(s.repair).values({
        id, code: formatRepairCode(++number), userId: d.userId, storeId: "local-lince",
        deviceType: d.deviceType, deviceBrand: d.deviceBrand, deviceModel: d.deviceModel,
        issue: d.issue, accessories: d.accessories, ownerDni: d.ownerDni, status,
        technicianId: quoted ? technician.id : null,
        diagnosis: d.diagnosis, estimatedDays: d.estimatedDays, laborCents: d.laborCents, partsCents, totalCents,
        diagnosisFeeCents: quoted ? fee : 0, quotedAt: quoted ? at(3) : null,
        approved: d.path.includes("approved") ? true : null,
        ...(delivered
          ? { paidAt: at(d.path.length - 1), paidCents: totalCents, payMethod: "local" as const, deliveredAt: at(d.path.length - 1), warrantyUntil: warrantyUntil(at(d.path.length - 1)) }
          : {}),
        createdAt: at(0),
      });
      if (usesPart)
        await tx.insert(s.repairPart).values({ id: `${id}-part-1`, repairId: id, productId: part.id, productName: part.name, unitPriceCents: part.priceCents, quantity: 1 });
      await tx.insert(s.repairEvent).values(
        d.path.map((to, k) => {
          const byCustomer = to === "requested" || to === "approved";
          return {
            id: `${id}-ev-${k + 1}`, repairId: id, fromStatus: k ? d.path[k - 1]! : null, toStatus: to,
            actorType: byCustomer ? ("cliente" as const) : ("tecnico" as const),
            actorUserId: byCustomer ? d.userId : technician.id,
            createdAt: at(k),
          };
        }),
      );
    }
  });
}

/**
 * Historial de stock coherente con los pedidos de demostración (FR-028): stock inicial = stock actual +
 * unidades de pedidos no cancelados; luego una venta por línea y una devolución por pedido cancelado.
 */
async function seedStockHistory(db: Db) {
  const lines = (await db.execute(sql`select oi.product_id, oi.quantity, o.id as order_id, o.status, o.created_at,
      (select e.created_at from order_event e where e.order_id = o.id and e.to_status = 'cancelled' limit 1) as cancelled_at
    from order_item oi join orders o on o.id = oi.order_id order by o.created_at`)) as unknown as {
    product_id: string; quantity: number; order_id: string; status: string; created_at: Date; cancelled_at: Date | null;
  }[];
  // Los productos con variantes llevan su historial por variante (HU-43); el resto, por producto.
  const products = (await db.execute(sql`select id, stock, created_at from product where not has_variants`)) as unknown as {
    id: string; stock: number; created_at: Date;
  }[];
  const rows: (typeof s.stockMovement.$inferInsert)[] = [];
  const variants = (await db.execute(sql`select v.id, v.product_id, v.stock, p.created_at from product_variant v
    join product p on p.id = v.product_id`)) as unknown as { id: string; product_id: string; stock: number; created_at: Date }[];
  for (const v of variants)
    if (v.stock > 0)
      rows.push({ id: `mov-${v.id}-0`, productId: v.product_id, variantId: v.id, delta: v.stock, stockBefore: 0, stockAfter: v.stock,
        source: "inicial", reason: "Stock inicial de demostración", actorType: "sistema", createdAt: new Date(v.created_at) });
  for (const p of products) {
    const own = lines.filter((l) => l.product_id === p.id);
    let running = p.stock + own.filter((l) => l.status !== "cancelled").reduce((sum, l) => sum + l.quantity, 0);
    const events: { at: Date; delta: number; source: "venta" | "cancelacion"; orderId: string }[] = [];
    for (const l of own) {
      events.push({ at: new Date(l.created_at), delta: -l.quantity, source: "venta", orderId: l.order_id });
      if (l.status === "cancelled" && l.cancelled_at)
        events.push({ at: new Date(l.cancelled_at), delta: l.quantity, source: "cancelacion", orderId: l.order_id });
    }
    if (running > 0)
      rows.push({ id: `mov-${p.id}-0`, productId: p.id, delta: running, stockBefore: 0, stockAfter: running, source: "inicial",
        reason: "Stock inicial de demostración", actorType: "sistema", createdAt: new Date(p.created_at) });
    events.sort((a, b) => a.at.getTime() - b.at.getTime()).forEach((e, i) => {
      rows.push({ id: `mov-${p.id}-${i + 1}`, productId: p.id, delta: e.delta, stockBefore: running, stockAfter: running + e.delta,
        source: e.source, orderId: e.orderId, actorType: e.source === "venta" ? "cliente" : "sistema", createdAt: e.at });
      running += e.delta;
    });
  }
  if (rows.length) await db.insert(s.stockMovement).values(rows);
}

/**
 * Variantes de demostración (HU-43, FR-036): tres productos que ningún pedido de demostración usa, con SKU,
 * precios y stock distintos, una variante agotada y una con foto propia. El resumen del producto lo deja el
 * mismo servicio que usa el panel.
 */
async function seedVariants(db: Db) {
  const idOf = (name: string) => `prod-${slugify(name)}`;
  const edge = idOf("Motorola Edge 60 Pro");
  const xps = idOf("Dell XPS 13");
  const tab = idOf("Lenovo Tab M10");
  const v = (id: string, productId: string, sku: string, attrs: { storage?: string; color?: string; ram?: string }, price: number, stock: number, imageId?: string) => ({
    id, productId, sku, storage: attrs.storage ?? "", color: attrs.color ?? "", ram: attrs.ram ?? "", priceCents: price * 100, stock, imageId: imageId ?? null,
  });
  await db.insert(s.productVariant).values([
    v("var-edge-256-negro", edge, "MOTO-EDGE-256-NG", { storage: "256 GB", color: "Negro" }, 2199, 5),
    v("var-edge-256-azul", edge, "MOTO-EDGE-256-AZ", { storage: "256 GB", color: "Azul" }, 2199, 3, `img-${edge}-1`),
    v("var-edge-512-negro", edge, "MOTO-EDGE-512-NG", { storage: "512 GB", color: "Negro" }, 2499, 4),
    v("var-xps-16-512", xps, "XPS13-16-512", { ram: "16 GB", storage: "512 GB" }, 5799, 3),
    v("var-xps-16-1t", xps, "XPS13-16-1T", { ram: "16 GB", storage: "1 TB" }, 6299, 1),
    v("var-xps-32-1t", xps, "XPS13-32-1T", { ram: "32 GB", storage: "1 TB" }, 6799, 0),
    v("var-tab-64-gris", tab, "LEN-M10-64-GR", { storage: "64 GB", color: "Gris" }, 699, 12),
    v("var-tab-128-gris", tab, "LEN-M10-128-GR", { storage: "128 GB", color: "Gris" }, 799, 8),
    v("var-tab-128-azul", tab, "LEN-M10-128-AZ", { storage: "128 GB", color: "Azul" }, 799, 5),
  ]);
  for (const id of [edge, xps, tab]) await syncProductFromVariants(db, id);
}
