import { groupSpecs, type Spec } from "@shared/spec-templates";

/** Ficha técnica por secciones según la categoría (HU-90). */
export function SpecSheet({ categorySlug, specs }: { categorySlug: string; specs: Spec[] }) {
  const groups = groupSpecs(categorySlug, specs);
  if (groups.length === 0) return null;
  return (
    <div className="overflow-hidden rounded-[18px] bg-surface">
      <h2 className="px-5 pt-4 text-[17px] font-semibold">Especificaciones</h2>
      {groups.map((g) => (
        <div key={g.title ?? "lista"}>
          {g.title && <h3 className="px-5 pt-4 text-sm font-semibold text-accent">{g.title}</h3>}
          <table className="mt-2 w-full text-[15px]">
            {g.title && <caption className="sr-only">{g.title}</caption>}
            <tbody>
              {g.items.map((s) => (
                <tr key={s.label} className="border-t border-border">
                  <th scope="row" className="px-5 py-3 text-left font-normal text-muted [overflow-wrap:anywhere]">{s.label}</th>
                  <td className="px-5 py-3 text-right font-medium [overflow-wrap:anywhere]">{s.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
