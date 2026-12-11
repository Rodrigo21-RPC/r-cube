import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { cardDetail } from "@shared/gateway";
import { formatPEN } from "@shared/money";
import { deviceTypeLabel, nextStatuses, type RepairStatus } from "@shared/repair";
import type { WorkshopOptions, WorkshopRepair } from "@shared/types";
import { apiFetch, ApiError, queryClient } from "@web/api";
import { useTitle } from "@web/hooks/useTitle";
import { ErrorState, LoadingBlock } from "@web/components/States";
import { RepairQuote } from "@web/components/repair/RepairQuote";
import { RepairStatusBadge } from "@web/components/repair/RepairStatusBadge";
import { RepairTimeline } from "@web/components/repair/RepairTimeline";
import { formatDay } from "@web/components/repair/RepairView";
import { Button } from "@web/components/ui/button";
import { Field, Input, Select } from "@web/components/ui/form";
import { Card } from "@web/components/ui/misc";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { RepairQuoteForm } from "../components/RepairQuoteForm";

const ACTION: Partial<Record<RepairStatus, string>> = {
  received: "Marcar como recibida",
  diagnosing: "Pasar a diagnóstico",
  repairing: "Pasar a En reparación",
  ready: "Marcar lista para recoger",
};

/** Detalle del taller: asignación, cambios de estado válidos, cotización, cobro y entrega (HU-63 a HU-68). */
export default function RepairDetail() {
  const { code = "" } = useParams();
  useTitle(`Panel: reparación ${code}`);
  const key = ["admin", "repair", code];
  const q = useQuery({ queryKey: key, queryFn: () => apiFetch<WorkshopRepair>(`/workshop/repairs/${code}`) });
  const options = useQuery({ queryKey: ["admin", "workshop-options"], queryFn: () => apiFetch<WorkshopOptions>("/workshop/options") });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (q.isPending || options.isPending) return <LoadingBlock />;
  if (q.isError) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  if (options.isError) return <ErrorState message={options.error.message} onRetry={() => options.refetch()} />;
  const r = q.data;

  const show = (updated: WorkshopRepair) => {
    queryClient.setQueryData(key, updated);
    void queryClient.invalidateQueries({ queryKey: ["admin", "repairs"] });
  };
  /** Envía un cambio; si otra persona se adelantó, recarga el estado actual (FR-009). */
  async function send(path: string, method: "POST" | "PUT", json: unknown, ok: string) {
    setBusy(true);
    try {
      show(await apiFetch<WorkshopRepair>(`/workshop/repairs/${code}${path}`, { method, json }));
      setNote("");
      toast.success(ok);
    } catch (x) {
      const message = x instanceof ApiError ? x.message : "No se pudo completar la acción.";
      await queryClient.invalidateQueries({ queryKey: key });
      toast.error(message);
      throw new Error(message, { cause: x });
    } finally {
      setBusy(false);
    }
  }
  const move = (to: RepairStatus, extraNote?: string) =>
    send("/status", "POST", { to, expectedStatus: r.status, note: extraNote || note || undefined }, "Estado actualizado.");
  const run = (p: Promise<void>) => void p.catch(() => undefined);

  const next = nextStatuses(r.status, "taller", r.quote !== null).filter((s) => s !== "quoted");
  const pending = r.paid ? 0 : r.amountDueCents;

  return (
    <div className="flex flex-col gap-4">
      <Link to="/admin/reparaciones" className="inline-flex w-fit items-center gap-1 text-sm text-accent hover:underline">
        <ArrowLeft aria-hidden className="size-4" /> Reparaciones
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-semibold tracking-tight">Reparación {r.code}</h1>
        <RepairStatusBadge status={r.status} data-testid="estado-reparacion" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="grid gap-3 md:grid-cols-2">
            <div>
              <h2 className="text-[17px] font-semibold">Equipo</h2>
              <p>{deviceTypeLabel[r.deviceType]} {r.brand} {r.model}</p>
              <p className="whitespace-pre-line text-muted">{r.issue}</p>
              {r.accessories && <p className="text-muted">Accesorios: {r.accessories}</p>}
              <p className="text-muted">{r.store.name}</p>
            </div>
            <div>
              <h2 className="text-[17px] font-semibold">Cliente</h2>
              <p>{r.customer.name}</p>
              <p className="tabular text-muted">DNI {r.customer.dni}</p>
              <p className="tabular text-muted">{r.customer.phone}</p>
              <p className="break-all text-muted">{r.customer.email}</p>
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <Field label="Técnico asignado">
              {(p) => (
                <Select {...p} value={r.technician?.id ?? ""} disabled={busy} onChange={(e) => run(send("/technician", "PUT", { technicianId: e.target.value || null }, "Técnico asignado."))}>
                  <option value="">Sin asignar</option>
                  {options.data.technicians.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              )}
            </Field>
            {next.length > 0 && (
              <>
                <Field label="Nota para la línea de tiempo (opcional)">{(p) => <Input {...p} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />}</Field>
                <div className="flex flex-wrap gap-2">
                  {next.map((to) =>
                    to === "rejected" ? (
                      <ConfirmDialog
                        key={to}
                        title="¿No aceptar este equipo?"
                        description="La reparación termina aquí y no se cobra nada."
                        confirmLabel="No aceptar"
                        reasonLabel="Motivo para el cliente"
                        danger
                        onConfirm={(reason) => move("rejected", reason)}
                        trigger={(open) => <Button variant="secondary" disabled={busy} onClick={open}>No aceptar el equipo</Button>}
                      />
                    ) : to === "delivered" ? (
                      <ConfirmDialog
                        key={to}
                        title="¿Entregar el equipo?"
                        description="Confirma que el cliente lo recibe. Después no se puede cambiar."
                        confirmLabel="Entregar"
                        onConfirm={() => move("delivered")}
                        trigger={(open) => <Button disabled={busy || pending > 0} onClick={open}>Entregar equipo</Button>}
                      />
                    ) : (
                      <Button key={to} disabled={busy} onClick={() => run(move(to))}>{ACTION[to]}</Button>
                    ),
                  )}
                </div>
              </>
            )}
            {pending > 0 && r.status === "ready" && (
              <div className="flex flex-wrap items-center gap-3">
                <p>Falta cobrar <span className="tabular font-semibold">{formatPEN(pending)}</span> antes de entregar.</p>
                <ConfirmDialog
                  title="¿Registrar el cobro en el local?"
                  description={`Confirma que recibiste ${formatPEN(pending)}.`}
                  confirmLabel="Registrar cobro"
                  onConfirm={() => send("/collect", "POST", {}, "Cobro registrado.")}
                  trigger={(open) => <Button variant="secondary" disabled={busy} onClick={open}>Registrar cobro en el local</Button>}
                />
              </div>
            )}
            {r.payment && (
              <p className="text-success">
                Pagado {formatPEN(r.payment.amountCents)} {r.payment.method === "card" ? `con tarjeta${cardDetail(r.payment)}` : "en el local"}.
              </p>
            )}
            {r.warrantyUntil && <p>Garantía hasta el {formatDay(r.warrantyUntil)}.</p>}
          </Card>

          {r.status === "diagnosing" && <RepairQuoteForm code={r.code} parts={options.data.parts} onSaved={show} />}
          {r.quote && <RepairQuote quote={r.quote} approved={r.approved} />}
        </div>
        <RepairTimeline events={r.timeline} />
      </div>
    </div>
  );
}
