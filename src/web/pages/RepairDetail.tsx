import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { formatPEN } from "@shared/money";
import type { RepairDetail as Repair } from "@shared/types";
import { apiFetch, ApiError, queryClient } from "@web/api";
import { ConfirmDialog } from "@web/admin/components/ConfirmDialog";
import { useSession } from "@web/auth";
import { useTitle } from "@web/hooks/useTitle";
import { RepairQuote } from "@web/components/repair/RepairQuote";
import { RepairView } from "@web/components/repair/RepairView";
import { EmptyState, ErrorState, LoadingBlock } from "@web/components/States";
import { Button } from "@web/components/ui/button";
import { Card } from "@web/components/ui/misc";

/** Aprobar o rechazar la cotización, con confirmación (HU-65). */
function Decision({ repair }: { repair: Repair }) {
  async function decide(approve: boolean) {
    try {
      const updated = await apiFetch<Repair>(`/repairs/${repair.code}/decision`, { method: "POST", json: { approve } });
      queryClient.setQueryData(["repair", repair.code], updated);
      toast.success(approve ? "Aprobaste la cotización." : "Rechazaste la cotización.");
    } catch (x) {
      await queryClient.invalidateQueries({ queryKey: ["repair", repair.code] });
      throw x instanceof ApiError ? new Error(x.message, { cause: x }) : x;
    }
  }
  const quote = repair.quote!;
  return (
    <div className="flex flex-wrap gap-2">
      <ConfirmDialog
        title="¿Aprobar la cotización?"
        description={`Repararemos tu equipo y pagarás ${formatPEN(quote.totalCents)}.`}
        confirmLabel="Aprobar"
        onConfirm={() => decide(true)}
        trigger={(open) => <Button onClick={open}>Aprobar cotización</Button>}
      />
      <ConfirmDialog
        title="¿Rechazar la cotización?"
        description={`No repararemos el equipo y solo pagarás el diagnóstico: ${formatPEN(quote.diagnosisFeeCents)}.`}
        confirmLabel="Rechazar"
        danger
        onConfirm={() => decide(false)}
        trigger={(open) => <Button variant="secondary" onClick={open}>Rechazar cotización</Button>}
      />
    </div>
  );
}

/** Detalle de una reparación propia (HU-62, HU-63, HU-65, HU-68). */
export default function RepairDetail() {
  const { code = "" } = useParams();
  useTitle(`Reparación ${code}`);
  const { data: me, isPending } = useSession();
  const q = useQuery({
    queryKey: ["repair", code],
    queryFn: () => apiFetch<Repair>(`/repairs/${code}`),
    enabled: me?.role === "cliente",
  });

  if (isPending) return <LoadingBlock />;
  if (!me)
    return (
      <EmptyState
        title="Inicia sesión para ver tu reparación"
        action={<Button asChild><Link to={`/ingresar?volver=/reparaciones/${code}`}>Ingresar</Link></Button>}
      />
    );
  if (me.role !== "cliente") return <EmptyState title="No encontramos esa reparación" />;
  if (q.isPending) return <LoadingBlock label="Cargando tu reparación…" />;
  if (q.isError) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  const repair = q.data;

  return (
    <div className="flex flex-col gap-4">
      <Link to="/reparaciones" className="inline-flex w-fit items-center gap-1 text-sm text-accent hover:underline">
        <ArrowLeft aria-hidden className="size-4" /> Mis reparaciones
      </Link>
      <RepairView repair={repair}>
        {repair.quote && (
          <RepairQuote quote={repair.quote} approved={repair.approved}>
            {repair.status === "quoted" && <Decision repair={repair} />}
          </RepairQuote>
        )}
        <Card className="flex flex-col gap-2">
          <h2 className="text-[17px] font-semibold">Tu solicitud</h2>
          <p className="whitespace-pre-line">{repair.issue}</p>
          {repair.accessories && <p className="text-muted">Accesorios: {repair.accessories}</p>}
        </Card>
      </RepairView>
    </div>
  );
}
