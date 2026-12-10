import type { ReactNode } from "react";
import { MapPin } from "lucide-react";
import { deviceTypeLabel } from "@shared/repair";
import type { PublicRepair } from "@shared/types";
import { formatDate } from "@web/components/StatusBadge";
import { Card } from "@web/components/ui/misc";
import { RepairStatusBadge } from "./RepairStatusBadge";
import { RepairTimeline } from "./RepairTimeline";

export const formatDay = (day: string) => new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/** Encabezado, local y línea de tiempo que comparten el detalle y la consulta sin sesión (HU-62, HU-63, HU-68). */
export function RepairView({ repair, level = "h1", children }: { repair: PublicRepair; level?: "h1" | "h2"; children?: ReactNode }) {
  const Title = level;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Title className="text-[28px] font-semibold tracking-tight">Reparación {repair.code}</Title>
          <p className="text-muted">
            {deviceTypeLabel[repair.deviceType]} {repair.brand} {repair.model} · {formatDate(repair.createdAt)}
          </p>
        </div>
        <RepairStatusBadge status={repair.status} data-testid="estado-reparacion" />
      </div>
      {repair.warrantyUntil && (
        <Card className="text-success">Garantía hasta el {formatDay(repair.warrantyUntil)}.</Card>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">{children}</div>
        <div className="flex min-w-0 flex-col gap-4">
          <RepairTimeline events={repair.timeline} />
          <Card className="flex gap-3">
            <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
            <div>
              <h2 className="text-[17px] font-semibold">{repair.store.name}</h2>
              <p className="text-muted">{repair.store.address}, {repair.store.district}</p>
              <p className="text-muted">{repair.store.hours}</p>
              <p className="tabular text-muted">{repair.store.phone}</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
