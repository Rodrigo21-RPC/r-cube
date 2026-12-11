import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { formatPEN } from "@shared/money";
import { POS_METHOD_LABEL, POS_METHODS, type CashCloseDto, type CashSessionDto, type DocType, type PosMethod, type PosProduct, type SaleDto, type StoreRow } from "@shared/pos";
import { apiFetch, ApiError, queryClient } from "@web/api";
import { useSession } from "@web/auth";
import { useTitle } from "@web/hooks/useTitle";
import { ErrorState, LoadingBlock } from "@web/components/States";
import { Button } from "@web/components/ui/button";
import { Field, Input, Select } from "@web/components/ui/form";
import { Dialog } from "@web/components/ui/misc";
import { toCents } from "./money";

type Errors = Record<string, string>;
type Line = PosProduct & { quantity: number };
const keyOf = (p: PosProduct) => `${p.productId}:${p.variantId ?? ""}`;
const nameOf = (p: PosProduct) => (p.variantLabel ? `${p.name} (${p.variantLabel})` : p.name);
const card = "rounded-2xl border border-border bg-surface p-4";

const errorsOf = (x: unknown): Errors =>
  x instanceof ApiError ? { ...x.fields, form: x.message } : { form: "No pudimos completar la operación. Intenta de nuevo." };

/** Apertura de la caja con el efectivo inicial; el administrador elige el local (HU-81). */
function OpenForm({ admin }: { admin: boolean }) {
  const stores = useQuery({ queryKey: ["admin", "stores"], queryFn: () => apiFetch<{ items: StoreRow[] }>("/admin/stores"), enabled: admin });
  const [storeId, setStoreId] = useState("");
  const [opening, setOpening] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const openingCents = toCents(opening);
    if (!(openingCents >= 0)) return setErrors({ openingCents: "Escribe el efectivo inicial (puede ser 0)." });
    setBusy(true);
    setErrors({});
    try {
      await apiFetch("/pos/session", { method: "POST", json: { openingCents, ...(admin && storeId ? { storeId } : {}) } });
      await queryClient.invalidateQueries({ queryKey: ["pos"] });
    } catch (x) {
      setErrors(errorsOf(x));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className={`${card} flex max-w-md flex-col gap-4`}>
      <h2 className="text-lg font-semibold">Abrir caja</h2>
      {admin && (
        <Field label="Local" error={errors.storeId}>
          {(p) => (
            <Select {...p} value={storeId} onChange={(e) => setStoreId(e.target.value)}>
              <option value="">Elige un local</option>
              {stores.data?.items.filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          )}
        </Field>
      )}
      <Field label="Efectivo inicial (S/)" error={errors.openingCents}>
        {(p) => <Input {...p} inputMode="decimal" autoComplete="off" value={opening} onChange={(e) => setOpening(e.target.value)} />}
      </Field>
      {errors.form && !errors.storeId && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Abriendo…" : "Abrir caja"}</Button>
    </form>
  );
}

/** Cierre con el resumen por medio de pago, el efectivo esperado y la diferencia (HU-86). */
function CloseDialog({ session, onClose }: { session: CashSessionDto; onClose: () => void }) {
  const [counted, setCounted] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const cents = toCents(counted);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!(cents >= 0)) return setError("Escribe el efectivo contado.");
    setBusy(true);
    try {
      const res = await apiFetch<CashCloseDto>("/pos/session/close", { method: "POST", json: { countedCents: cents } });
      toast.success(`Caja cerrada. Diferencia: ${formatPEN(res.differenceCents)}`);
      await queryClient.invalidateQueries({ queryKey: ["pos"] });
      onClose();
    } catch (x) {
      setError(x instanceof ApiError ? x.message : "No se pudo cerrar la caja.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Cerrar caja" description={`${session.storeName}. El cierre no se puede deshacer.`}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-[15px]">
          <dt>Apertura</dt>
          <dd className="tabular text-right">{formatPEN(session.openingCents)}</dd>
          {session.summary.map((s) => (
            <div key={s.method} className="contents">
              <dt>{POS_METHOD_LABEL[s.method]} ({s.count})</dt>
              <dd className="tabular text-right">{formatPEN(s.totalCents)}</dd>
            </div>
          ))}
          <dt className="font-semibold">Efectivo esperado</dt>
          <dd className="tabular text-right font-semibold">{formatPEN(session.expectedCents)}</dd>
        </dl>
        <Field label="Efectivo contado (S/)" error={error}>
          {(p) => <Input {...p} inputMode="decimal" autoComplete="off" value={counted} onChange={(e) => setCounted(e.target.value)} />}
        </Field>
        {cents >= 0 && <p className="text-sm" aria-live="polite">Diferencia: {formatPEN(cents - session.expectedCents)}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={busy}>{busy ? "Cerrando…" : "Confirmar cierre"}</Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Buscador, ticket, comprobante y cobro (HU-82 a HU-84). */
function Register({ session }: { session: CashSessionDto }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [docType, setDocType] = useState<DocType>("boleta");
  const [doc, setDoc] = useState({ number: "", name: "", address: "" });
  const [method, setMethod] = useState<PosMethod>("cash");
  const [received, setReceived] = useState("");
  const [yapeCode, setYapeCode] = useState("");
  // Un identificador por ticket: si el envío se repite, el servidor no vende dos veces.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);

  const found = useQuery({
    queryKey: ["pos", "products", q],
    queryFn: () => apiFetch<{ items: PosProduct[] }>(`/pos/products?q=${encodeURIComponent(q)}`),
    placeholderData: keepPreviousData,
  });
  const total = lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);
  const receivedCents = toCents(received);

  const add = (p: PosProduct) =>
    setLines((all) =>
      all.some((l) => keyOf(l) === keyOf(p))
        ? all.map((l) => (keyOf(l) === keyOf(p) ? { ...l, quantity: l.quantity + 1 } : l))
        : [...all, { ...p, quantity: 1 }],
    );
  const setQuantity = (key: string, quantity: number) => setLines((all) => all.map((l) => (keyOf(l) === key ? { ...l, quantity } : l)));

  /** Vuelve a leer precios y stock de las líneas después de un cambio de precio. */
  async function refreshPrices() {
    const fresh = await Promise.all(
      lines.map(async (l) => {
        const res = await apiFetch<{ items: PosProduct[] }>(`/pos/products?q=${encodeURIComponent(l.name)}`);
        const now = res.items.find((p) => keyOf(p) === keyOf(l));
        return now ? { ...now, quantity: l.quantity } : l;
      }),
    );
    setLines(fresh);
  }

  async function charge(e: FormEvent) {
    e.preventDefault();
    if (!lines.length) return setErrors({ form: "Agrega al menos un producto." });
    if (method === "cash" && !(receivedCents >= 0)) return setErrors({ "payment.receivedCents": "Escribe el monto recibido." });
    setBusy(true);
    setErrors({});
    try {
      const payment = method === "cash" ? { method, receivedCents } : method === "yape" ? { method, yapeCode } : { method };
      const done = await apiFetch<SaleDto>("/pos/sales", {
        method: "POST",
        json: {
          requestId,
          lines: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity })),
          payment,
          document: { type: docType, ...doc },
          expectedTotalCents: total,
        },
      });
      setRequestId(crypto.randomUUID());
      await queryClient.invalidateQueries({ queryKey: ["pos"] });
      navigate(`/caja/ventas/${done.id}`);
    } catch (x) {
      setErrors(errorsOf(x));
      if (x instanceof ApiError && x.code === "PRICE_CHANGED") await refreshPrices();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-muted">
          {session.storeName} · efectivo esperado {formatPEN(session.expectedCents)}
        </p>
        <Button variant="secondary" onClick={() => setClosing(true)}>Cerrar caja</Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} flex flex-col gap-3`} aria-labelledby="buscar-titulo">
          <h2 id="buscar-titulo" className="text-lg font-semibold">Productos</h2>
          <Field label="Buscar por nombre o SKU">{(p) => <Input {...p} type="search" value={q} onChange={(e) => setQ(e.target.value)} />}</Field>
          {found.isError && <ErrorState message={found.error.message} onRetry={() => found.refetch()} />}
          <ul className="flex max-h-[28rem] flex-col gap-2 overflow-y-auto">
            {found.data?.items.map((p) => (
              <li key={keyOf(p)} className="flex items-center justify-between gap-3 border-b border-border pb-2">
                <span className="min-w-0">
                  <span className="block font-medium">{nameOf(p)}</span>
                  <span className="block text-sm text-muted">
                    {formatPEN(p.priceCents)} · {p.stock} en este local{p.sku ? ` · ${p.sku}` : ""}
                  </span>
                </span>
                <Button size="sm" variant="secondary" disabled={p.stock === 0} onClick={() => add(p)} aria-label={`Agregar ${nameOf(p)}`}>Agregar</Button>
              </li>
            ))}
            {found.data?.items.length === 0 && <li className="text-sm text-muted">Sin resultados.</li>}
          </ul>
        </section>

        <form onSubmit={charge} noValidate className={`${card} flex flex-col gap-3`} aria-label="Ticket">
          <h2 className="text-lg font-semibold">Ticket</h2>
          {lines.length === 0 ? (
            <p className="text-sm text-muted">Agrega productos para empezar la venta.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {lines.map((l) => (
                <li key={keyOf(l)} className="flex items-center gap-2 border-b border-border pb-2">
                  <span className="min-w-0 flex-1 text-[15px]">{nameOf(l)}</span>
                  <Input
                    type="number"
                    min={1}
                    max={l.stock}
                    className="w-20"
                    aria-label={`Cantidad de ${nameOf(l)}`}
                    value={l.quantity}
                    onChange={(e) => setQuantity(keyOf(l), Math.max(1, Math.trunc(Number(e.target.value)) || 1))}
                  />
                  <span className="tabular w-24 text-right">{formatPEN(l.priceCents * l.quantity)}</span>
                  <Button size="sm" variant="ghost" onClick={() => setLines((all) => all.filter((x) => keyOf(x) !== keyOf(l)))} aria-label={`Quitar ${nameOf(l)}`}>
                    <Trash2 aria-hidden className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="flex justify-between text-xl font-semibold" aria-live="polite">
            <span>Total</span>
            <span className="tabular">{formatPEN(total)}</span>
          </p>
          <Field label="Comprobante">
            {(p) => (
              <Select {...p} value={docType} onChange={(e) => setDocType(e.target.value as DocType)}>
                <option value="boleta">Boleta</option>
                <option value="factura">Factura</option>
              </Select>
            )}
          </Field>
          <Field label={docType === "factura" ? "RUC" : "DNI"} error={errors["document.number"]} hint={docType === "boleta" ? "Obligatorio si el total supera S/ 700" : undefined}>
            {(p) => <Input {...p} inputMode="numeric" autoComplete="off" maxLength={11} value={doc.number} onChange={(e) => setDoc({ ...doc, number: e.target.value })} />}
          </Field>
          <Field label={docType === "factura" ? "Razón social" : "Nombre del cliente"} error={errors["document.name"]}>
            {(p) => <Input {...p} autoComplete="off" value={doc.name} onChange={(e) => setDoc({ ...doc, name: e.target.value })} />}
          </Field>
          {docType === "factura" && (
            <Field label="Dirección fiscal" error={errors["document.address"]}>
              {(p) => <Input {...p} autoComplete="off" value={doc.address} onChange={(e) => setDoc({ ...doc, address: e.target.value })} />}
            </Field>
          )}
          <fieldset className="flex flex-wrap gap-4">
            <legend className="mb-1 text-sm font-medium">Medio de pago</legend>
            {POS_METHODS.map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input type="radio" name="medio" className="size-4 accent-[var(--accent)]" checked={method === m} onChange={() => setMethod(m)} />
                {POS_METHOD_LABEL[m]}
              </label>
            ))}
          </fieldset>
          {method === "cash" && (
            <>
              <Field label="Monto recibido (S/)" error={errors["payment.receivedCents"]}>
                {(p) => <Input {...p} inputMode="decimal" autoComplete="off" value={received} onChange={(e) => setReceived(e.target.value)} />}
              </Field>
              {receivedCents >= total && total > 0 && <p className="text-sm" aria-live="polite">Vuelto: {formatPEN(receivedCents - total)}</p>}
            </>
          )}
          {method === "yape" && (
            <Field label="Código de operación" error={errors["payment.yapeCode"]}>
              {(p) => <Input {...p} inputMode="numeric" autoComplete="off" maxLength={12} value={yapeCode} onChange={(e) => setYapeCode(e.target.value)} />}
            </Field>
          )}
          {method === "card" && <p className="text-sm text-muted">Terminal simulado: no se cobra dinero real.</p>}
          {errors.form && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
          <Button type="submit" size="lg" disabled={busy || lines.length === 0}>{busy ? "Registrando…" : `Cobrar ${formatPEN(total)}`}</Button>
        </form>
      </div>
      {closing && <CloseDialog session={session} onClose={() => setClosing(false)} />}
    </div>
  );
}

/** Punto de venta (HU-81 a HU-86). */
export default function PosPage() {
  useTitle("Caja");
  const me = useSession();
  const allowed = me.data?.role === "cajero" || me.data?.role === "administrador";
  const current = useQuery({ queryKey: ["pos", "session"], queryFn: () => apiFetch<{ session: CashSessionDto | null }>("/pos/session"), enabled: allowed });

  if (me.isPending) return <LoadingBlock />;
  if (!me.data)
    return (
      <p>
        <Link to="/ingresar?volver=/caja" className="text-accent underline">Ingresa con tu cuenta del personal</Link> para usar la caja.
      </p>
    );
  if (!allowed) return <p role="alert">No tienes permiso para usar la caja.</p>;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-semibold tracking-tight">Caja</h1>
      {current.isPending ? (
        <LoadingBlock />
      ) : current.isError ? (
        <ErrorState message={current.error.message} onRetry={() => current.refetch()} />
      ) : current.data.session ? (
        <Register session={current.data.session} />
      ) : (
        <OpenForm admin={me.data.role === "administrador"} />
      )}
    </div>
  );
}
