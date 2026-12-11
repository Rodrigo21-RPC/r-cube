/** Plantillas de la ficha técnica por categoría (feature 008, HU-90 y HU-91). */

export type Spec = { label: string; value: string };
export type SpecSection = { title: string; fields: string[] };
export type SpecGroup = { title: string | null; items: Spec[] };

export const OTHER_TITLE = "Otras características";

const general: SpecSection = { title: "General", fields: ["Sistema", "Peso", "Resistencia", "Garantía", "Contenido de la caja"] };

const movil: SpecSection[] = [
  { title: "Pantalla", fields: ["Pantalla", "Resolución", "Frecuencia"] },
  { title: "Rendimiento", fields: ["Procesador", "RAM", "Almacenamiento"] },
  { title: "Cámaras", fields: ["Cámara", "Cámara frontal"] },
  { title: "Batería", fields: ["Batería", "Carga"] },
  { title: "Conectividad", fields: ["Conectividad", "Puertos"] },
  general,
];

/** Indexadas por la dirección interna de la categoría, que no cambia al renombrarla. */
export const SPEC_TEMPLATES: Record<string, SpecSection[]> = {
  celulares: movil,
  tablets: movil,
  laptops: [
    { title: "Pantalla", fields: ["Pantalla", "Resolución", "Frecuencia"] },
    { title: "Rendimiento", fields: ["Procesador", "RAM", "SSD", "GPU"] },
    { title: "Batería", fields: ["Batería"] },
    { title: "Conectividad", fields: ["Conectividad", "Puertos"] },
    general,
  ],
  smartwatches: [
    { title: "Pantalla", fields: ["Pantalla", "Tamaño de caja"] },
    { title: "Salud y deporte", fields: ["Sensores", "GPS"] },
    { title: "Batería", fields: ["Batería"] },
    { title: "Conectividad", fields: ["Conectividad", "Compatibilidad"] },
    general,
  ],
  audio: [
    { title: "Sonido", fields: ["Tipo", "Cancelación de ruido", "Potencia"] },
    { title: "Batería", fields: ["Batería", "Carga"] },
    { title: "Conectividad", fields: ["Conectividad", "Compatibilidad"] },
    general,
  ],
  monitores: [
    { title: "Pantalla", fields: ["Tamaño de pantalla", "Resolución", "Frecuencia", "Panel"] },
    { title: "Conectividad", fields: ["Puertos", "Conectividad"] },
    general,
  ],
  "pc-de-escritorio": [
    { title: "Rendimiento", fields: ["Procesador", "RAM", "SSD", "GPU"] },
    { title: "Conectividad", fields: ["Puertos", "Conectividad"] },
    general,
  ],
};

export const templateFor = (slug: string): SpecSection[] => SPEC_TEMPLATES[slug] ?? [];

export const labelKey = (label: string) =>
  label.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Primer nombre de dato repetido, o `null`. */
export function duplicatedLabel(specs: Spec[]): string | null {
  const seen = new Set<string>();
  for (const { label } of specs) {
    const key = labelKey(label);
    if (seen.has(key)) return label;
    seen.add(key);
  }
  return null;
}

/** Separa los datos en valores de la plantilla (con el nombre oficial) y datos libres. */
export function splitSpecs(slug: string, specs: Spec[]): { sheet: Record<string, string>; extras: Spec[] } {
  const official = new Map(templateFor(slug).flatMap((s) => s.fields).map((f) => [labelKey(f), f]));
  const sheet: Record<string, string> = {};
  const extras: Spec[] = [];
  for (const spec of specs) {
    const field = official.get(labelKey(spec.label));
    if (field && !(field in sheet)) sheet[field] = spec.value;
    else extras.push(spec);
  }
  return { sheet, extras };
}

/** Une plantilla y datos libres en el orden de la plantilla, sin nombres ni valores en blanco. */
export function joinSpecs(slug: string, sheet: Record<string, string>, extras: Spec[]): Spec[] {
  const fromSheet = templateFor(slug)
    .flatMap((s) => s.fields)
    .map((label) => ({ label, value: sheet[label] ?? "" }));
  return [...fromSheet, ...extras]
    .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
    .filter((s) => s.label && s.value);
}

/** Grupos que muestra la tienda: secciones con datos y, al final, lo no previsto. */
export function groupSpecs(slug: string, specs: Spec[]): SpecGroup[] {
  const { sheet, extras } = splitSpecs(slug, specs);
  const groups: SpecGroup[] = templateFor(slug)
    .map((s) => ({ title: s.title as string | null, items: s.fields.filter((f) => f in sheet).map((f) => ({ label: f, value: sheet[f]! })) }))
    .filter((g) => g.items.length > 0);
  if (extras.length > 0) groups.push({ title: groups.length > 0 ? OTHER_TITLE : null, items: extras });
  return groups;
}
