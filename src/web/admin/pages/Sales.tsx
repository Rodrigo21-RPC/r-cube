import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { formatPEN } from "@shared/money";
import type { SalesReport } from "@shared/pos";
import { apiFetch } from "@web/api";
import { useTitle } from "@web/hooks/useTitle";
import { formatDate } from "@web/components/StatusBadge";
import { EmptyState, ErrorState, LoadingBlock } from "@web/components/States";
import { Field, Input, Select } from "@web/components/ui/form";
import { DataTable } from "../components/DataTable";

/** Ventas en los locales y en línea, con filtros y exportación (HU-87). */
export default function Sales() {
  useTitle("Panel: ventas");
  const [f, setF] = useState({ from: "", to: "", storeId: "", userId: "", channel: "all" });
  const query = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const report = useQuery({ queryKey: ["admin", "sales", query], queryFn: () => apiFetch<SalesReport>(`/admin/sales?${query}`), placeholderData: keepPreviousData });
  const set = (key: keyof typeof f, value: string) => setF((s) => ({ ...s, [key]: value }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-semibold tracking-tight">Ventas</h1>
        <a href={`/api/admin/sales.csv?${query}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-4 text-[15px] font-medium hover:bg-surface">
          <Download aria-hidden className="size-4" /> Exportar CSV
        </a>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Desde">{(p) => <Input {...p} type="date" value={f.from} onChange={(e) => set("from", e.target.value)} />}</Field>
        <Field label="Hasta">{(p) => <Input {...p} type="date" value={f.to} onChange={(e) => set("to", e.target.value)} />}</Field>
        <Field label="Local">
          {(p) => (
            <Select {...p} value={f.storeId} onChange={(e) => set("storeId", e.target.value)}>
              <option value="">Todos</option>
              {report.data?.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Cajero">
          {(p) => (
            <Select {...p} value={f.userId} onChange={(e) => set("userId", e.target.value)}>
              <option value="">Todos</option>
              {report.data?.cashiers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Canal">
          {(p) => (
            <Select {...p} value={f.channel} onChange={(e) => set("channel", e.target.value)}>
              <option value="all">Todos</option>
              <option value="store">En local</option>
              <option value="online">En línea</option>
            </Select>
          )}
        </Field>
      </div>
      {report.isPending ? <LoadingBlock /> : report.isError ? <ErrorState message={report.error.message} onRetry={() => report.refetch()} /> : (
        <>
          <p className="text-lg font-semibold" aria-live="polite">
            {report.data.items.length} ventas · {formatPEN(report.data.totalCents)}
          </p>
          {report.data.items.length === 0 ? (
            <EmptyState title="Sin ventas" description="No hay ventas con estos filtros." />
          ) : (
            <DataTable
              caption="Ventas"
              rows={report.data.items}
              rowKey={(r) => r.number}
              columns={[
                { header: "Fecha", cell: (r) => formatDate(r.createdAt), className: "whitespace-nowrap" },
                { header: "Canal", cell: (r) => (r.channel === "store" ? "En local" : "En línea") },
                { header: "Número", cell: (r) => <span className="tabular">{r.number}</span> },
                { header: "Local", cell: (r) => r.storeName },
                { header: "Cajero", cell: (r) => r.cashier ?? "" },
                { header: "Medio", cell: (r) => r.method },
                { header: "Total", cell: (r) => formatPEN(r.totalCents), align: "right" },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}
