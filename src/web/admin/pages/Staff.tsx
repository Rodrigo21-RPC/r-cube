import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import type { StaffRow, StoreRow } from "@shared/pos";
import { apiFetch, ApiError, queryClient } from "@web/api";
import { useTitle } from "@web/hooks/useTitle";
import { EmptyState, ErrorState, LoadingBlock } from "@web/components/States";
import { Button } from "@web/components/ui/button";
import { Field, Input, Select } from "@web/components/ui/form";
import { Badge, Dialog } from "@web/components/ui/misc";
import { DataTable } from "../components/DataTable";

const ROLE_LABEL = { cajero: "Cajero", tecnico: "Técnico" } as const;

/** Alta (con contraseña) o cambio de rol y local de una cuenta del personal (HU-80). */
function StaffDialog({ member, stores, onClose }: { member: StaffRow | null; stores: StoreRow[]; onClose: () => void }) {
  const [f, setF] = useState({ name: member?.name ?? "", email: member?.email ?? "", password: "", role: member?.role ?? "cajero", storeId: member?.storeId ?? "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setBusy(true);
    try {
      if (member) await apiFetch(`/admin/staff/${member.id}`, { method: "PATCH", json: { role: f.role, storeId: f.storeId, blocked: member.blocked } });
      else await apiFetch("/admin/staff", { method: "POST", json: f });
      toast.success(member ? "Cuenta guardada." : "Cuenta creada.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      onClose();
    } catch (x) {
      if (x instanceof ApiError) setErrors(Object.keys(x.fields).length ? x.fields : { form: x.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={member ? `Editar ${member.name}` : "Crear cuenta"} description="El personal entra solo a sus módulos.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        {!member && (
          <>
            <Field label="Nombre" error={errors.name}>{(p) => <Input {...p} autoComplete="off" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
            <Field label="Correo" error={errors.email}>{(p) => <Input {...p} type="email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
            <Field label="Contraseña" error={errors.password} hint="Al menos 8 caracteres">
              {(p) => <Input {...p} type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}
            </Field>
          </>
        )}
        <Field label="Rol" error={errors.role}>
          {(p) => (
            <Select {...p} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as StaffRow["role"] })}>
              <option value="cajero">Cajero</option>
              <option value="tecnico">Técnico</option>
            </Select>
          )}
        </Field>
        <Field label="Local" error={errors.storeId}>
          {(p) => (
            <Select {...p} value={f.storeId} onChange={(e) => setF({ ...f, storeId: e.target.value })}>
              <option value="">Elige un local</option>
              {stores.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          )}
        </Field>
        {errors.form && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar cuenta"}</Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Cuentas de cajeros y técnicos (HU-80). */
export default function Staff() {
  useTitle("Panel: personal");
  const [editing, setEditing] = useState<StaffRow | "new" | null>(null);
  const list = useQuery({ queryKey: ["admin", "staff"], queryFn: () => apiFetch<{ items: StaffRow[] }>("/admin/staff") });
  const stores = useQuery({ queryKey: ["admin", "stores"], queryFn: () => apiFetch<{ items: StoreRow[] }>("/admin/stores") });
  const storeName = (id: string | null) => stores.data?.items.find((s) => s.id === id)?.name ?? "Sin local";

  async function toggle(m: StaffRow) {
    try {
      await apiFetch(`/admin/staff/${m.id}`, { method: "PATCH", json: { role: m.role, storeId: m.storeId ?? "", blocked: !m.blocked } });
      toast.success(m.blocked ? "Cuenta reactivada." : "Cuenta bloqueada.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch (x) {
      toast.error(x instanceof ApiError ? x.message : "No se pudo cambiar la cuenta.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-semibold tracking-tight">Personal</h1>
        <Button onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" /> Crear cuenta</Button>
      </div>
      {list.isPending ? <LoadingBlock /> : list.isError ? <ErrorState message={list.error.message} onRetry={() => list.refetch()} /> : list.data.items.length === 0 ? (
        <EmptyState title="Aún no hay personal" description="Crea las cuentas de cajeros y técnicos." action={<Button onClick={() => setEditing("new")}>Crear cuenta</Button>} />
      ) : (
        <DataTable
          caption="Personal"
          rows={list.data.items}
          rowKey={(m) => m.id}
          columns={[
            { header: "Nombre", cell: (m) => <span className="font-medium">{m.name}</span> },
            { header: "Correo", cell: (m) => m.email },
            { header: "Rol", cell: (m) => ROLE_LABEL[m.role] },
            { header: "Local", cell: (m) => storeName(m.storeId) },
            { header: "Estado", cell: (m) => <Badge tone={m.blocked ? "warning" : "success"}>{m.blocked ? "Bloqueada" : "Activa"}</Badge> },
            {
              header: "Acciones",
              cell: (m) => (
                <span className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(m)} aria-label={`Editar ${m.name}`}>Editar</Button>
                  <Button size="sm" variant="ghost" onClick={() => toggle(m)} aria-label={`${m.blocked ? "Reactivar" : "Bloquear"} ${m.name}`}>{m.blocked ? "Reactivar" : "Bloquear"}</Button>
                </span>
              ),
            },
          ]}
        />
      )}
      {editing && <StaffDialog member={editing === "new" ? null : editing} stores={stores.data?.items ?? []} onClose={() => setEditing(null)} />}
    </div>
  );
}
