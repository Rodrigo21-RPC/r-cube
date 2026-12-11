import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import type { StoreInput, StoreRow } from "@shared/pos";
import { apiFetch, ApiError, queryClient } from "@web/api";
import { useTitle } from "@web/hooks/useTitle";
import { ErrorState, LoadingBlock } from "@web/components/States";
import { Button } from "@web/components/ui/button";
import { Field, Input } from "@web/components/ui/form";
import { Badge, Dialog } from "@web/components/ui/misc";
import { DataTable } from "../components/DataTable";

const FIELDS = [
  ["name", "Nombre"],
  ["address", "Dirección"],
  ["district", "Distrito"],
  ["hours", "Horario"],
  ["phone", "Teléfono (9 dígitos)"],
] as const;

function StoreDialog({ store, onClose }: { store: StoreRow | null; onClose: () => void }) {
  const [f, setF] = useState<StoreInput>(
    store
      ? { name: store.name, address: store.address, district: store.district, hours: store.hours, phone: store.phone, active: store.active }
      : { name: "", address: "", district: "", hours: "", phone: "", active: true },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setBusy(true);
    try {
      await apiFetch(store ? `/admin/stores/${store.id}` : "/admin/stores", { method: store ? "PATCH" : "POST", json: f });
      toast.success(store ? "Local guardado." : "Local creado.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      onClose();
    } catch (x) {
      if (x instanceof ApiError) setErrors(Object.keys(x.fields).length ? x.fields : { form: x.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={store ? `Editar ${store.name}` : "Crear local"} description="Aparece en el recojo en tienda y en el servicio técnico.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        {FIELDS.map(([key, label]) => (
          <Field key={key} label={label} error={errors[key]}>
            {(p) => <Input {...p} autoComplete="off" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />}
          </Field>
        ))}
        <label className="flex items-center gap-2 text-[15px]">
          <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={f.active} disabled={store?.isMain} onChange={(e) => setF({ ...f, active: e.target.checked })} />
          Local activo
        </label>
        {errors.form && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar local"}</Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Locales de R Cube (HU-77). */
export default function Stores() {
  useTitle("Panel: locales");
  const [editing, setEditing] = useState<StoreRow | "new" | null>(null);
  const list = useQuery({ queryKey: ["admin", "stores"], queryFn: () => apiFetch<{ items: StoreRow[] }>("/admin/stores") });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-semibold tracking-tight">Locales</h1>
        <Button onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" /> Crear local</Button>
      </div>
      {list.isPending ? <LoadingBlock /> : list.isError ? <ErrorState message={list.error.message} onRetry={() => list.refetch()} /> : (
        <DataTable
          caption="Locales"
          rows={list.data.items}
          rowKey={(s) => s.id}
          columns={[
            { header: "Nombre", cell: (s) => <span className="font-medium">{s.name}</span> },
            { header: "Dirección", cell: (s) => `${s.address}, ${s.district}` },
            { header: "Serie", cell: (s) => String(s.seriesNumber).padStart(3, "0") },
            { header: "Estado", cell: (s) => <Badge tone={s.active ? "success" : "neutral"}>{s.isMain ? "Principal" : s.active ? "Activo" : "Inactivo"}</Badge> },
            { header: "Acciones", cell: (s) => <Button size="sm" variant="secondary" onClick={() => setEditing(s)} aria-label={`Editar ${s.name}`}>Editar</Button> },
          ]}
        />
      )}
      {editing && <StoreDialog store={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
