/** Genera docs/requisitos/TRAZABILIDAD.md: HU y RNF → tareas → pruebas (RNF-09, principio XI). */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const read = (p: string) => readFileSync(join(root, p), "utf8").replace(/\r\n/g, "\n");
const files = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? files(join(dir, e.name))
      : /\.(test|spec)\.ts$/.test(e.name)
        ? [join(dir, e.name)]
        : [],
  );
// «HU-01 a HU-05» cuenta como HU-01, HU-02, HU-03, HU-04 y HU-05.
const expand = (text: string) =>
  text.replace(/\b(HU|RNF)-(\d{2}) a \1-(\d{2})\b/g, (_, p: string, a: string, b: string) =>
    Array.from(
      { length: Number(b) - Number(a) + 1 },
      (_x, i) => `${p}-${String(Number(a) + i).padStart(2, "0")}`,
    ).join(" "),
  );
const ids = (text: string, prefix: "HU" | "RNF") =>
  new Set([...expand(text).matchAll(new RegExp(`${prefix}-\\d{2}`, "g"))].map((m) => m[0]));
const add = (map: Map<string, string[]>, key: string, value: string) =>
  map.set(key, [...(map.get(key) ?? []), value]);

// Historias: filas «| HU-xx | historia | criterios | P |» bajo «## Feature 00X».
type Story = { id: string; feature: string; priority: string };
const stories: Story[] = [];
let feature = "";
for (const line of read("docs/requisitos/HISTORIAS-DE-USUARIO.md").split("\n")) {
  const f = line.match(/^## Feature (\d{3})/);
  if (f) feature = f[1]!;
  const row = line.match(/^\| (HU-\d{2}) \|.*\| ([^|]+) \|$/);
  if (row) stories.push({ id: row[1]!, feature, priority: row[2]!.trim() });
}

// Tareas: cada bloque «- [X] Txxx ...» hasta la siguiente tarea o encabezado.
const tasks = new Map<string, { done: number; total: number }>();
for (const dir of readdirSync(join(root, "specs"), { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const blocks = read(`specs/${dir.name}/tasks.md`).split(/\n(?=- \[[ xX]\] T\d{3}|#)/);
  for (const block of blocks) {
    const t = block.match(/^- \[([ xX])\] T\d{3}/);
    if (!t) continue;
    for (const hu of ids(block, "HU")) {
      const c = tasks.get(hu) ?? { done: 0, total: 0 };
      tasks.set(hu, { done: c.done + (t[1] === " " ? 0 : 1), total: c.total + 1 });
    }
  }
}

// Pruebas: archivos de tests/ (unitarias y de API) y e2e/ que citan cada HU o RNF.
const unit = new Map<string, string[]>();
const e2e = new Map<string, string[]>();
const rnfTests = new Map<string, string[]>();
for (const file of [...files("tests"), ...files("e2e")]) {
  const text = read(file);
  const name = relative(root, join(root, file)).replace(/\\/g, "/");
  // La metaprueba de trazabilidad recorre todas las HU; no cuenta como prueba de cada una.
  if (!name.endsWith("traceability.test.ts"))
    for (const hu of ids(text, "HU")) add(file.startsWith("e2e") ? e2e : unit, hu, name);
  for (const rnf of ids(text, "RNF")) add(rnfTests, rnf, name);
}

// Requisitos no funcionales: «| RNF-xx Nombre | requisito |».
const rnfs = [
  ...read("docs/requisitos/REQUISITOS.md").matchAll(/^\| (RNF-\d{2}) ([^|]+) \|/gm),
].map((m) => ({
  id: m[1]!,
  name: m[2]!.trim(),
}));
// Matices que la cita de una prueba no muestra por sí sola.
const notes: Record<string, string> = {
  "RNF-04":
    "Parcial: se mide la API del catálogo con 1 000 productos (menos de 300 ms). La carga completa de la página en móvil (SC-003, 2,5 s) y las 200 personas simultáneas (SC-008) no tienen medición automática.",
  "RNF-09": "Esta matriz, generada con `npm run trazabilidad`.",
};

const list = (xs: string[] | undefined) =>
  xs?.length ? xs.map((x) => `\`${x}\``).join(", ") : "Ninguna";
const active = stories.filter((s) => s.priority !== "No aplica");
const tested = active.filter((s) => unit.has(s.id) || e2e.has(s.id));

const out = [
  "# Matriz de trazabilidad de R Cube",
  "",
  "Generada con `npm run trazabilidad` a partir de `docs/requisitos/`, `specs/*/tasks.md`, `tests/` y `e2e/`.",
  "No se edita a mano: se vuelve a generar después de cada feature o mantenimiento.",
  "",
  "## Resumen",
  "",
  `- Historias activas: ${active.length} (más ${stories.length - active.length} retirada).`,
  `- Historias con al menos una tarea: ${active.filter((s) => tasks.has(s.id)).length}.`,
  `- Historias con al menos una prueba automática: ${tested.length}.`,
  `- Historias sin prueba automática: ${
    active.length - tested.length === 0
      ? "ninguna"
      : active
          .filter((s) => !tested.includes(s))
          .map((s) => s.id)
          .join(", ")
  }.`,
  "",
  "## Historias de usuario",
  "",
  "| HU | Feature | Prioridad | Tareas hechas | Pruebas unitarias y de API | Pruebas e2e |",
  "|---|---|---|---|---|---|",
  ...stories.map((s) => {
    if (s.priority === "No aplica")
      return `| ${s.id} | ${s.feature} | Retirada | No aplica | No aplica | No aplica |`;
    const t = tasks.get(s.id);
    return `| ${s.id} | ${s.feature} | ${s.priority} | ${t ? `${t.done} de ${t.total}` : "0"} | ${list(unit.get(s.id))} | ${list(e2e.get(s.id))} |`;
  }),
  "",
  "## Requisitos no funcionales",
  "",
  "| RNF | Requisito | Pruebas que lo citan | Observación |",
  "|---|---|---|---|",
  ...rnfs.map(
    (r) =>
      `| ${r.id} | ${r.name} | ${list(rnfTests.get(r.id))} | ${notes[r.id] ?? "Sin observación"} |`,
  ),
  "",
].join("\n");

writeFileSync(join(root, "docs/requisitos/TRAZABILIDAD.md"), out);
console.log(
  `TRAZABILIDAD.md: ${stories.length} historias, ${rnfs.length} RNF, ${tested.length} historias con pruebas.`,
);
