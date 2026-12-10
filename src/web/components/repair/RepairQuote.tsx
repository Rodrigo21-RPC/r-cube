import type { ReactNode } from "react";
import { formatPEN } from "@shared/money";
import type { RepairQuoteDto } from "@shared/types";
import { Card } from "@web/components/ui/misc";

const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className={`flex justify-between gap-3 ${strong ? "border-t border-border pt-2 text-lg font-semibold" : ""}`}>
    <dt className={strong ? "" : "text-muted"}>{label}</dt>
    <dd className="tabular whitespace-nowrap">{value}</dd>
  </div>
);

/** Diagnóstico y cotización: repuestos, mano de obra, diagnóstico con su descuento y total (HU-64, HU-65). */
export function RepairQuote({ quote, approved, children }: { quote: RepairQuoteDto; approved: boolean | null; children?: ReactNode }) {
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold">Cotización</h2>
      <p className="whitespace-pre-line">{quote.diagnosis}</p>
      {quote.estimatedDays !== null && (
        <p className="text-sm text-muted">Plazo estimado: {quote.estimatedDays} {quote.estimatedDays === 1 ? "día" : "días"}.</p>
      )}
      <dl className="flex flex-col gap-2">
        {quote.parts.map((p, i) => (
          <Row key={i} label={`${p.quantity} × ${p.name}`} value={formatPEN(p.lineTotalCents)} />
        ))}
        <Row label="Mano de obra" value={formatPEN(quote.laborCents)} />
        <Row label="Diagnóstico" value={formatPEN(quote.diagnosisFeeCents)} />
        {approved !== false && (
          <Row label={approved ? "Descuento del diagnóstico" : "Descuento del diagnóstico al aprobar"} value={`- ${formatPEN(quote.diagnosisFeeCents)}`} />
        )}
        <Row label={approved === false ? "Total cotizado" : "Total"} value={formatPEN(quote.totalCents)} strong />
      </dl>
      {approved === false && (
        <p className="text-sm text-muted">Cotización rechazada: solo se paga el diagnóstico ({formatPEN(quote.diagnosisFeeCents)}).</p>
      )}
      {children}
    </Card>
  );
}
