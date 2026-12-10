import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { formatPEN } from "@shared/money";
import type { WorkshopOptions, WorkshopRepair } from "@shared/types";
import { apiFetch, ApiError } from "@web/api";
import { Button } from "@web/components/ui/button";
import { Field, Input, Select } from "@web/components/ui/form";
import { Card } from "@web/components/ui/misc";

type Line = { productId: string; name: string; priceCents: number; quantity: number };

/** Diagnóstico, repuestos del catálogo, mano de obra y plazo (HU-64). Los montos finales los calcula el servidor. */
export function RepairQuoteForm({ code, parts, onSaved }: { code: string; parts: WorkshopOptions["parts"]; onSaved: (r: WorkshopRepair) => void }) {
  const [diagnosis, setDiagnosis] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [labor, setLabor] = useState("");
  const [days, setDays] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const laborCents = Math.round(Number(labor.replace(",", ".") || "0") * 100);
  const total = lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0) + (Number.isFinite(laborCents) ? laborCents : 0);

  function addPart() {
    const part = parts.find((p) => p.id === productId);
    const n = Number(quantity);
    if (!part || !Number.isInteger(n) || n < 1) return setErrors({ ...errors, parts: "Elige un repuesto y una cantidad." });
    setErrors({ ...errors, parts: "" });
    setLines([...lines.filter((l) => l.productId !== part.id), { productId: part.id, name: part.name, priceCents: part.priceCents, quantity: n }]);
    setProductId("");
    setQuantity("1");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setMessage(null);
    setBusy(true);
    try {
      const saved = await apiFetch<WorkshopRepair>(`/workshop/repairs/${code}/quote`, {
        method: "PUT",
        json: { diagnosis, parts: lines.map(({ productId: id, quantity: q }) => ({ productId: id, quantity: q })), laborCents, estimatedDays: days ? Number(days) : undefined },
      });
      toast.success("Cotización enviada al cliente.");
      onSaved(saved);
    } catch (x) {
      if (x instanceof ApiError) {
        setErrors(x.fields);
        setMessage(Object.keys(x.fields).length ? null : x.message);
      } else setMessage("No se pudo enviar la cotización.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="mb-3 text-[17px] font-semibold">Diagnóstico y cotización</h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Diagnóstico" error={errors.diagnosis}>
          {(p) => <textarea {...p} rows={3} maxLength={1000} className="w-full rounded-2xl border border-input bg-surface p-4 text-[15px]" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />}
        </Field>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <Field label="Repuesto" error={errors.parts || undefined}>
              {(p) => (
                <Select {...p} value={productId} onChange={(e) => setProductId(e.target.value)}>
                  <option value="">Sin repuesto</option>
                  {parts.map((x) => <option key={x.id} value={x.id} disabled={x.stock === 0}>{x.name} ({formatPEN(x.priceCents)}, quedan {x.stock})</option>)}
                </Select>
              )}
            </Field>
          </div>
          <div className="w-24">
            <Field label="Cantidad">{(p) => <Input {...p} inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} />}</Field>
          </div>
          <Button type="button" variant="secondary" className="h-12" onClick={addPart}><Plus aria-hidden className="size-4" /> Agregar repuesto</Button>
        </div>
        {lines.length > 0 && (
          <ul className="flex flex-col gap-1">
            {lines.map((l) => (
              <li key={l.productId} className="flex items-center justify-between gap-2">
                <span>{l.quantity} × {l.name}</span>
                <span className="flex items-center gap-2">
                  <span className="tabular">{formatPEN(l.priceCents * l.quantity)}</span>
                  <Button type="button" size="sm" variant="ghost" aria-label={`Quitar ${l.name}`} onClick={() => setLines(lines.filter((x) => x.productId !== l.productId))}><X aria-hidden className="size-4" /></Button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Mano de obra (S/)" error={errors.laborCents}>{(p) => <Input {...p} inputMode="decimal" value={labor} onChange={(e) => setLabor(e.target.value)} />}</Field>
          <Field label="Plazo estimado (días)" error={errors.estimatedDays}>{(p) => <Input {...p} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />}</Field>
        </div>
        <p className="tabular text-lg font-semibold">Total: {formatPEN(total)}</p>
        {message && <p role="alert" className="text-sm text-danger">{message}</p>}
        <div><Button type="submit" disabled={busy}>{busy ? "Enviando…" : "Enviar cotización"}</Button></div>
      </form>
    </Card>
  );
}
