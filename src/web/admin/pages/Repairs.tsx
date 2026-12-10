import { Link, useSearchParams } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { REPAIR_STATUSES, repairStatusLabel } from "@shared/repair";
import type { WorkshopOptions, WorkshopPage } from "@shared/types";
import { apiFetch } from "@web/api";
import { useTitle } from "@web/hooks/useTitle";
import { EmptyState, ErrorState, LoadingBlock } from "@web/components/States";
import { formatDate } from "@web/components/StatusBadge";
import { RepairStatusBadge } from "@web/components/repair/RepairStatusBadge";
import { Select } from "@web/components/ui/form";
import { DataTable } from "../components/DataTable";
import { Pagination } from "../components/Pagination";

/** Reparaciones por estado, local y técnico, paginadas (HU-66). */
export default function Repairs() {
  useTitle("Panel: reparaciones");
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") ?? "1") || 1;
  const options = useQuery({ queryKey: ["admin", "workshop-options"], queryFn: () => apiFetch<WorkshopOptions>("/workshop/options") });
  const list = useQuery({
    queryKey: ["admin", "repairs", params.toString()],
    queryFn: () => apiFetch<WorkshopPage>(`/workshop/repairs?${params.toString()}`),
    placeholderData: keepPreviousData,
  });

  function set(key: string, value: string) {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    if (key !== "page") p.delete("page");
    setParams(p);
  }

  const filters = [
    { key: "status", label: "Estado", all: "Todos los estados", items: REPAIR_STATUSES.map((s) => ({ value: s, text: repairStatusLabel[s] })) },
    { key: "store", label: "Local", all: "Todos los locales", items: (options.data?.stores ?? []).map((s) => ({ value: s.id, text: s.name })) },
    { key: "technician", label: "Técnico", all: "Todos los técnicos", items: (options.data?.technicians ?? []).map((t) => ({ value: t.id, text: t.name })) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-semibold tracking-tight">Reparaciones</h1>
      <div className="grid gap-3 md:grid-cols-3">
        {filters.map((f) => (
          <div key={f.key}>
            <label htmlFor={`f-${f.key}`} className="sr-only">{f.label}</label>
            <Select id={`f-${f.key}`} value={params.get(f.key) ?? ""} onChange={(e) => set(f.key, e.target.value)}>
              <option value="">{f.all}</option>
              {f.items.map((i) => <option key={i.value} value={i.value}>{i.text}</option>)}
            </Select>
          </div>
        ))}
      </div>
      {list.isPending ? <LoadingBlock /> : list.isError ? <ErrorState message={list.error.message} onRetry={() => list.refetch()} /> : list.data.items.length === 0 ? (
        <EmptyState title="No hay reparaciones con estos filtros" />
      ) : (
        <>
          <DataTable
            caption="Reparaciones"
            rows={list.data.items}
            rowKey={(r) => r.code}
            columns={[
              { header: "Código", cell: (r) => <Link to={`/admin/reparaciones/${r.code}`} className="tabular font-medium text-accent underline underline-offset-2">{r.code}</Link>, className: "whitespace-nowrap" },
              { header: "Fecha", cell: (r) => formatDate(r.createdAt), className: "whitespace-nowrap" },
              { header: "Cliente", cell: (r) => r.customer },
              { header: "Equipo", cell: (r) => r.device },
              { header: "Local", cell: (r) => r.store },
              { header: "Técnico", cell: (r) => r.technician ?? <span className="text-muted">Sin asignar</span> },
              { header: "Estado", cell: (r) => <RepairStatusBadge status={r.status} /> },
            ]}
          />
          <Pagination page={page} total={list.data.total} pageSize={list.data.pageSize} onPage={(n) => set("page", String(n))} />
        </>
      )}
    </div>
  );
}
