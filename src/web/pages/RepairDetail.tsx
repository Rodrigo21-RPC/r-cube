import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { cardDetail } from "@shared/gateway";
import { formatPEN } from "@shared/money";
import type { RepairDetail as Repair } from "@shared/types";
import { apiFetch, ApiError, queryClient } from "@web/api";
import { ConfirmDialog } from "@web/admin/components/ConfirmDialog";
import { useSession } from "@web/auth";
import { useTitle } from "@web/hooks/useTitle";
import { RepairQuote } from "@web/components/repair/RepairQuote";
import { RepairView } from "@web/components/repair/RepairView";
import { SecurePayment, type GatewayPayment } from "@web/components/SecurePayment";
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

/** Pago en la pasarela cuando el equipo está listo (HU-67, HU-70). */
function PayCard({ repair }: { repair: Repair }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function confirm(payment: GatewayPayment) {
    const updated = await apiFetch<Repair>(`/repairs/${repair.code}/pay`, { method: "POST", json: payment });
    queryClient.setQueryData(["repair", repair.code], updated);
    toast.success("Pago registrado.");
  }

  async function fail(x: unknown) {
    setOpen(false);
    setMessage(x instanceof ApiError ? x.message : "No se pudo procesar el pago.");
    await queryClient.invalidateQueries({ queryKey: ["repair", repair.code] });
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold">Pagar la reparación</h2>
      <p className="text-sm text-muted">Modo de prueba: no se cobra dinero real. También puedes pagar en el local.</p>
      {message && <p role="alert" className="text-sm text-danger">{message}</p>}
      <div>
        <Button size="lg" onClick={() => { setMessage(null); setOpen(true); }}>Pagar {formatPEN(repair.amountDueCents)}</Button>
      </div>
      {open && (
        <SecurePayment amountCents={repair.amountDueCents} repairCode={repair.code} allowYape={false} onClose={() => setOpen(false)} onConfirm={confirm} onFail={fail} />
      )}
    </Card>
  );
}

/** Detalle de una reparación propia (HU-62, HU-63, HU-65, HU-67, HU-68). */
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
        {repair.status === "ready" && !repair.paid && repair.amountDueCents > 0 && <PayCard repair={repair} />}
        {repair.payment && (
          <Card className="text-success">
            Pagado {repair.payment.method === "card" ? `con tarjeta${cardDetail(repair.payment)}` : "en el local"}: {formatPEN(repair.payment.amountCents)}.
          </Card>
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
