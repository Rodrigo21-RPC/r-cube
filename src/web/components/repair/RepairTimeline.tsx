import { repairStatusLabel } from "@shared/repair";
import type { RepairEventDto } from "@shared/types";
import { formatDate } from "@web/components/StatusBadge";
import { Card } from "@web/components/ui/misc";

/** Cada cambio de estado con fecha, autor y nota (HU-63). */
export function RepairTimeline({ events }: { events: RepairEventDto[] }) {
  return (
    <Card>
      <h2 className="mb-4 text-[17px] font-semibold">Línea de tiempo</h2>
      <ol className="relative ml-2 flex flex-col gap-4 border-l-2 border-border pl-5">
        {events.map((e, i) => (
          <li key={`${e.at}-${i}`} className="relative">
            <span aria-hidden className="absolute -left-[27px] top-1.5 size-3 rounded-full bg-accent" />
            <p className="font-medium">{repairStatusLabel[e.status]}</p>
            <p className="text-sm text-muted">{formatDate(e.at)} · {e.author}</p>
            {e.note && <p className="mt-1 text-sm">{e.note}</p>}
          </li>
        ))}
      </ol>
    </Card>
  );
}
