import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import type { RepairSummary } from "@shared/types";
import { apiFetch } from "@web/api";
import { useSession } from "@web/auth";
import { useTitle } from "@web/hooks/useTitle";
import { formatDate } from "@web/components/StatusBadge";
import { RepairStatusBadge } from "@web/components/repair/RepairStatusBadge";
import { EmptyState, ErrorState, LoadingBlock } from "@web/components/States";
import { Button } from "@web/components/ui/button";
import { Card } from "@web/components/ui/misc";

/** Mis reparaciones, de la más nueva a la más antigua (HU-62). */
export default function MyRepairs() {
  useTitle("Mis reparaciones");
  const { data: me, isPending } = useSession();
  const q = useQuery({ queryKey: ["repairs"], queryFn: () => apiFetch<RepairSummary[]>("/repairs"), enabled: me?.role === "cliente" });

  if (isPending) return <LoadingBlock />;
  if (!me)
    return (
      <EmptyState
        title="Inicia sesión para ver tus reparaciones"
        description="También puedes consultar una con su código, sin iniciar sesión."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild><Link to="/ingresar?volver=/reparaciones">Ingresar</Link></Button>
            <Button asChild variant="secondary"><Link to="/servicio-tecnico/consulta">Consultar con mi código</Link></Button>
          </div>
        }
      />
    );
  if (me.role !== "cliente") return <EmptyState title="Las cuentas del personal no tienen reparaciones" />;
  if (q.isPending) return <LoadingBlock label="Cargando tus reparaciones…" />;
  if (q.isError) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-semibold tracking-tight">Mis reparaciones</h1>
        <Button asChild><Link to="/servicio-tecnico">Pedir una reparación</Link></Button>
      </div>
      {q.data.length === 0 ? (
        <EmptyState title="Aún no tienes reparaciones" description="Cuando pidas una, aquí verás en qué va." />
      ) : (
        <ul className="flex flex-col gap-3">
          {q.data.map((r) => (
            <li key={r.code}>
              <Link to={`/reparaciones/${r.code}`} className="block rounded-[18px]">
                <Card className="flex items-center gap-3 hover:bg-surface-2">
                  <div className="min-w-0 flex-1">
                    <p className="tabular font-semibold">{r.code}</p>
                    <p className="truncate">{r.device}</p>
                    <p className="text-sm text-muted">{formatDate(r.createdAt)}</p>
                  </div>
                  <RepairStatusBadge status={r.status} />
                  <ChevronRight aria-hidden className="size-5 text-muted" />
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
