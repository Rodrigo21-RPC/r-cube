import type { ReactNode } from "react";
import { OTHER_TITLE, templateFor } from "@shared/spec-templates";
import { Field, Input } from "@web/components/ui/form";

/** Campos de la plantilla de la categoría, agrupados por sección; los datos libres van como hijos (HU-91). */
export function SpecFields({ categorySlug, sheet, onChange, children }: {
  categorySlug: string;
  sheet: Record<string, string>;
  onChange: (label: string, value: string) => void;
  children: ReactNode;
}) {
  const sections = templateFor(categorySlug);
  return (
    <>
      {sections.map((section) => (
        <fieldset key={section.title} className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">{section.title}</legend>
          <div className="grid gap-3 md:grid-cols-2">
            {section.fields.map((label) => (
              <Field key={label} label={label}>
                {(p) => <Input {...p} maxLength={120} value={sheet[label] ?? ""} onChange={(e) => onChange(label, e.target.value)} />}
              </Field>
            ))}
          </div>
        </fieldset>
      ))}
      {sections.length > 0 && <h3 className="text-sm font-semibold">{OTHER_TITLE}</h3>}
      {children}
    </>
  );
}
