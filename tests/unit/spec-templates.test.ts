import { describe, expect, it } from "vitest";
import { duplicatedLabel, groupSpecs, joinSpecs, labelKey, OTHER_TITLE, SPEC_TEMPLATES, splitSpecs } from "@shared/spec-templates";

const d = (label: string, value: string) => ({ label, value });

describe("HU-90: ficha técnica por secciones", () => {
  it("HU-90: los nombres se comparan sin tildes, mayúsculas ni espacios sobrantes", () => {
    expect(labelKey(" bateria ")).toBe(labelKey("BATERÍA"));
    expect(labelKey("Batería")).toBe("bateria");
  });

  it("HU-90: hay 7 plantillas y ningún campo se repite dentro de una", () => {
    expect(Object.keys(SPEC_TEMPLATES).sort()).toEqual(["audio", "celulares", "laptops", "monitores", "pc-de-escritorio", "smartwatches", "tablets"]);
    for (const [slug, sections] of Object.entries(SPEC_TEMPLATES)) {
      const keys = sections.flatMap((s) => s.fields).map(labelKey);
      expect(new Set(keys).size, slug).toBe(keys.length);
    }
  });

  it("HU-90: respeta el orden de secciones y de campos y usa el nombre de la plantilla", () => {
    const groups = groupSpecs("celulares", [d("bateria", "5000 mAh"), d("Almacenamiento", "128 GB"), d("RAM", "8 GB"), d("Pantalla", "6,1 pulgadas")]);
    expect(groups.map((g) => g.title)).toEqual(["Pantalla", "Rendimiento", "Batería"]);
    expect(groups[1]!.items.map((i) => i.label)).toEqual(["RAM", "Almacenamiento"]);
    expect(groups[2]!.items).toEqual([d("Batería", "5000 mAh")]);
  });

  it("HU-90: los datos no previstos van al final en «Otras características», en su orden", () => {
    const groups = groupSpecs("celulares", [d("Color", "Negro"), d("Pantalla", "6 pulgadas"), d("Estuche", "Sí")]);
    expect(groups.at(-1)).toEqual({ title: OTHER_TITLE, items: [d("Color", "Negro"), d("Estuche", "Sí")] });
  });

  it("HU-90: sin plantilla o solo con datos libres hay una lista sin título", () => {
    const specs = [d("Material", "Cobre"), d("Conector", "4 pines")];
    expect(groupSpecs("accesorios-y-repuestos", specs)).toEqual([{ title: null, items: specs }]);
    expect(groupSpecs("celulares", specs)).toEqual([{ title: null, items: specs }]);
    expect(groupSpecs("celulares", [])).toEqual([]);
  });
});

describe("HU-91: ficha en el formulario", () => {
  it("HU-91: detecta un nombre repetido sin importar mayúsculas ni tildes", () => {
    expect(duplicatedLabel([d("Resolución", "4K"), d("resolucion", "FHD")])).toBe("resolucion");
    expect(duplicatedLabel([d("RAM", "8 GB"), d("SSD", "1 TB")])).toBeNull();
  });

  it("HU-91: separar y unir conserva todos los valores", () => {
    const specs = [d("RAM", "8 GB"), d("Color", "Gris")];
    const { sheet, extras } = splitSpecs("laptops", specs);
    expect(sheet).toEqual({ RAM: "8 GB" });
    expect(extras).toEqual([d("Color", "Gris")]);
    expect(joinSpecs("laptops", sheet, extras)).toEqual(specs);
  });

  it("HU-91: cambiar de categoría no pierde ningún valor", () => {
    const todos = joinSpecs("celulares", { Pantalla: "6 pulgadas", "Cámara": "50 MP" }, []);
    const { sheet, extras } = splitSpecs("monitores", todos);
    expect(extras).toEqual([d("Pantalla", "6 pulgadas"), d("Cámara", "50 MP")]);
    expect(joinSpecs("monitores", sheet, extras)).toHaveLength(2);
  });

  it("HU-91: no se guardan nombres ni valores en blanco", () => {
    expect(joinSpecs("laptops", { RAM: "  ", SSD: " 1 TB " }, [d("", "x"), d("Color", "")])).toEqual([d("SSD", "1 TB")]);
  });
});
