import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { renderSVG } from "uqr";
import { formatPEN } from "@shared/money";
import { amountInWords, DOC_LABEL, ISSUER, POS_METHOD_LABEL, type SaleDto } from "@shared/pos";
import { apiFetch } from "@web/api";
import { useTitle } from "@web/hooks/useTitle";
import { ErrorState, LoadingBlock } from "@web/components/States";
import { Button } from "@web/components/ui/button";

const FORMATS = { ticket: "Ticket 80 mm", a4: "A4" } as const;
type Format = keyof typeof FORMATS;
const when = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });

/** Contenido del QR: emisor, tipo, serie, número, IGV, total, fecha y documento del cliente. */
function qrData(sale: SaleDto) {
  const [series, number] = sale.number.split("-");
  return [
    ISSUER.ruc, sale.docType === "factura" ? "01" : "03", series, number, (sale.igvCents / 100).toFixed(2),
    (sale.totalCents / 100).toFixed(2), sale.createdAt.slice(0, 10), sale.docType === "factura" ? "6" : "1", sale.customer.document,
  ].join("|");
}

/** Boleta o factura de una venta, para imprimir en 80 mm o A4 (HU-85). */
export default function SaleReceipt() {
  useTitle("Comprobante de venta");
  const { id } = useParams();
  const [format, setFormat] = useState<Format>("ticket");
  const sale = useQuery({ queryKey: ["pos", "sale", id], queryFn: () => apiFetch<SaleDto>(`/pos/sales/${id}`) });

  if (sale.isPending) return <LoadingBlock />;
  if (sale.isError) return <ErrorState message={sale.error.message} onRetry={() => sale.refetch()} />;
  const s = sale.data;

  return (
    <div className="flex flex-col items-center gap-4">
      <style>{format === "ticket" ? "@page { size: 80mm auto; margin: 3mm; }" : "@page { size: A4; margin: 15mm; }"}</style>
      <div className="flex w-full flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/caja" className="text-accent underline">Nueva venta</Link>
        <fieldset className="flex gap-4">
          <legend className="sr-only">Formato de impresión</legend>
          {(Object.keys(FORMATS) as Format[]).map((f) => (
            <label key={f} className="flex items-center gap-2">
              <input type="radio" name="formato" className="size-4 accent-[var(--accent)]" checked={format === f} onChange={() => setFormat(f)} />
              {FORMATS[f]}
            </label>
          ))}
        </fieldset>
        <Button onClick={() => window.print()}>Imprimir</Button>
      </div>

      {/* El papel siempre es blanco, también en tema oscuro. */}
      <article
        aria-label="Comprobante"
        className={`bg-white text-black ${format === "ticket" ? "w-[76mm] max-w-full p-3 text-[12px]" : "w-full max-w-[180mm] p-6 text-sm"} rounded-lg border border-border print:rounded-none print:border-0 print:p-0`}
      >
        <header className="text-center">
          <p className="text-base font-bold">{ISSUER.legalName}</p>
          <p>RUC {ISSUER.ruc}</p>
          <p>{s.store.name}: {s.store.address}, {s.store.district}</p>
          <p>Teléfono {s.store.phone}</p>
          <h1 className="mt-2 text-base font-bold uppercase">{DOC_LABEL[s.docType]} {s.number}</h1>
          <p>{when.format(new Date(s.createdAt))} · Atiende: {s.cashier}</p>
        </header>
        <div className="my-2 border-y border-dashed border-black py-2">
          <p>Cliente: {s.customer.name || "Clientes varios"}</p>
          {s.customer.document && <p>{s.docType === "factura" ? "RUC" : "DNI"}: {s.customer.document}</p>}
          {s.customer.address && <p>Dirección: {s.customer.address}</p>}
        </div>
        <table className="w-full">
          <caption className="sr-only">Productos</caption>
          <thead>
            <tr className="border-b border-black text-left">
              <th scope="col">Cant.</th>
              <th scope="col">Producto</th>
              <th scope="col" className="text-right">P. unit.</th>
              <th scope="col" className="text-right">Importe</th>
            </tr>
          </thead>
          <tbody>
            {s.items.map((i, n) => (
              <tr key={n} className="align-top">
                <td className="align-top">{i.quantity}</td>
                <td>{i.name}{i.variantLabel ? ` (${i.variantLabel})` : ""}</td>
                <td className="tabular whitespace-nowrap pl-2 text-right align-top">{formatPEN(i.unitPriceCents)}</td>
                <td className="tabular whitespace-nowrap pl-2 text-right align-top">{formatPEN(i.lineTotalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 border-t border-black pt-2">
          <dt>Operación gravada</dt>
          <dd className="tabular text-right">{formatPEN(s.taxableBaseCents)}</dd>
          <dt>IGV 18 %</dt>
          <dd className="tabular text-right">{formatPEN(s.igvCents)}</dd>
          <dt className="font-bold">Total</dt>
          <dd className="tabular text-right font-bold">{formatPEN(s.totalCents)}</dd>
        </dl>
        <p className="mt-1">{amountInWords(s.totalCents)}</p>
        <p className="mt-2">
          Pago: {POS_METHOD_LABEL[s.paymentMethod]}
          {s.reference ? ` · Operación ${s.reference}` : ""}
          {s.receivedCents !== null ? ` · Recibido ${formatPEN(s.receivedCents)} · Vuelto ${formatPEN(s.changeCents ?? 0)}` : ""}
        </p>
        <div role="img" aria-label="Código QR del comprobante" className="mx-auto mt-2 size-28 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: renderSVG(qrData(s)) }} />
        <p className="mt-1 text-center font-semibold">Documento de prueba sin validez tributaria</p>
      </article>
    </div>
  );
}
