import { useRef, useState, type FormEvent } from "react";
import { CreditCard, Lock } from "lucide-react";
import { formatPEN } from "@shared/money";
import { onlyDigits } from "@shared/luhn";
import { BRAND_LABEL, cardBrand, cardFormSchema, DOCUMENT_TYPES, findTestCard, installmentCents, installmentOptions, TEST_CARDS, TEST_EXPIRY } from "@shared/gateway";
import { apiFetch, ApiError } from "@web/api";
import { Button } from "@web/components/ui/button";
import { Field, Input, Select } from "@web/components/ui/form";
import { Dialog } from "@web/components/ui/misc";

export type GatewayPayment = { method: "card"; intentId: string; code: string } | { method: "yape_plin"; phone: string; operationCode: string };
type Errors = Record<string, string>;
/** Errores que obligan a volver a escribir la tarjeta: la verificación ya no sirve. */
const BACK_TO_CARD = new Set(["VERIFICATION_FAILED", "CARD_REJECTED", "CARD_PENDING"]);
const spaced = (digits: string) => (/^3[47]/.test(digits) ? digits.replace(/^(\d{4})(\d{6})(\d*)$/, "$1 $2 $3") : digits.replace(/(\d{4})(?=\d)/g, "$1 "));

/**
 * Pasarela «Pago seguro» en modo de prueba (HU-70 a HU-75). `onConfirm` cobra (pedido o reparación) y
 * lanza el error de la API; los errores que no son de la tarjeta los resuelve quien la abre en `onFail`.
 */
export function SecurePayment({
  amountCents,
  repairCode,
  allowYape,
  onClose,
  onConfirm,
  onFail,
}: {
  amountCents: number;
  repairCode?: string;
  allowYape: boolean;
  onClose: () => void;
  onConfirm: (payment: GatewayPayment) => Promise<void>;
  onFail: (error: unknown) => void;
}) {
  const [way, setWay] = useState<"card" | "yape">("card");
  const [card, setCard] = useState({ number: "", holder: "", expiry: "", cvv: "", documentType: "DNI", document: "", installments: 1 });
  const [yape, setYape] = useState({ phone: "", operationCode: "" });
  const [intent, setIntent] = useState<{ intentId: string; testCode: string; brand: keyof typeof BRAND_LABEL; last4: string } | null>(null);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const brand = cardBrand(card.number);
  const options = installmentOptions(card.number);
  const installments = options.includes(card.installments) ? card.installments : 1;

  const show = (next: Errors) => {
    setErrors(next);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
  };

  async function run(action: () => Promise<void>) {
    setErrors({});
    setMessage(null);
    setBusy(true);
    try {
      await action();
    } catch (x) {
      if (!(x instanceof ApiError)) return onFail(x);
      if (x.fields["payment.code"]) {
        setCode("");
        show({ code: x.fields["payment.code"] });
      } else if (BACK_TO_CARD.has(x.code)) {
        setIntent(null);
        setMessage(x.message);
      } else if (x.code === "VALIDATION" && Object.keys(x.fields).length) {
        show(Object.fromEntries(Object.entries(x.fields).map(([k, v]) => [k.replace("payment.", ""), v])));
      } else onFail(x);
    } finally {
      setBusy(false);
    }
  }

  function sendCard(e: FormEvent) {
    e.preventDefault();
    const [mm, yy] = card.expiry.split("/");
    const parsed = cardFormSchema.safeParse({
      number: onlyDigits(card.number), holder: card.holder, expMonth: Number(mm) || 0, expYear: yy?.length === 2 ? 2000 + Number(yy) : 0,
      cvv: card.cvv, documentType: card.documentType, document: card.document, installments,
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const i of parsed.error.issues) next[i.path[0] === "expYear" ? "expMonth" : String(i.path[0])] ??= i.message;
      return show(next);
    }
    if (!findTestCard(parsed.data.number)) return show({ number: "Esta pasarela es de prueba: usa una tarjeta de prueba." });
    void run(async () => {
      setIntent(await apiFetch("/payments/card", { method: "POST", json: { ...parsed.data, repairCode } }));
      setCode("");
    });
  }

  function verify(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return show({ code: "El código tiene 6 dígitos." });
    void run(() => onConfirm({ method: "card", intentId: intent!.intentId, code }));
  }

  function sendYape(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (!/^9\d{8}$/.test(yape.phone)) next.phone = "Escribe un celular de 9 dígitos que empiece con 9.";
    if (!/^\d{6}$/.test(yape.operationCode)) next.operationCode = "El código de aprobación tiene 6 dígitos.";
    if (Object.keys(next).length) return show(next);
    void run(() => onConfirm({ method: "yape_plin", ...yape }));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()} title="Pago seguro" description="Modo de prueba: no se cobra dinero real.">
      <p className="mb-4 flex items-center justify-between rounded-2xl bg-surface px-4 py-3 text-[15px]">
        <span className="flex items-center gap-2 text-muted"><Lock aria-hidden className="size-4" /> Total a pagar</span>
        <strong className="tabular text-lg">{formatPEN(amountCents)}</strong>
      </p>
      {message && <p role="alert" className="mb-4 rounded-2xl bg-danger/10 p-3 text-sm text-danger">{message}</p>}

      {intent ? (
        <form ref={form} onSubmit={verify} noValidate className="flex flex-col gap-4">
          <h3 className="font-semibold">Verificación de seguridad</h3>
          <p className="text-[15px] text-muted">{BRAND_LABEL[intent.brand]} •••• {intent.last4}. Escribe el código de 6 dígitos para confirmar el pago.</p>
          <p className="rounded-2xl border border-accent/40 p-3 text-sm">
            Pantalla de prueba, tu código es <strong className="tabular text-base tracking-widest" data-testid="codigo-prueba">{intent.testCode}</strong>
          </p>
          <Field label="Código de verificación" error={errors.code}>
            {(p) => <Input {...p} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />}
          </Field>
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Procesando…" : "Confirmar pago"}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>Cancelar</Button>
        </form>
      ) : (
        <>
          {allowYape && (
            <div className="mb-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Medio de pago">
              {([["card", "Tarjeta"], ["yape", "Yape"]] as const).map(([k, label]) => (
                <label key={k} className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 p-3 font-medium ${way === k ? "border-accent" : "border-border"}`}>
                  <input type="radio" name="medio" className="size-4 accent-[var(--accent)]" checked={way === k} onChange={() => { setWay(k); setErrors({}); setMessage(null); }} />
                  {label}
                </label>
              ))}
            </div>
          )}

          {way === "card" ? (
            <form ref={form} onSubmit={sendCard} noValidate className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Field label="Número de tarjeta" error={errors.number}>
                  {(p) => <Input {...p} inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" value={spaced(card.number)} onChange={(e) => setCard({ ...card, number: onlyDigits(e.target.value).replace(/\D/g, "").slice(0, 19) })} />}
                </Field>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted" aria-live="polite">
                  <CreditCard aria-hidden className="size-4" /> {brand ? <strong className="text-text">{BRAND_LABEL[brand]}</strong> : "Visa, Mastercard o American Express"}
                </p>
              </div>
              <div className="col-span-2">
                <Field label="Nombre del titular" hint="Como aparece en la tarjeta" error={errors.holder}>
                  {(p) => <Input {...p} autoComplete="cc-name" value={card.holder} onChange={(e) => setCard({ ...card, holder: e.target.value })} />}
                </Field>
              </div>
              <Field label="Vencimiento (MM/AA)" error={errors.expMonth}>
                {(p) => (
                  <Input {...p} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" value={card.expiry}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                      setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
                    }} />
                )}
              </Field>
              <Field label="CVV" error={errors.cvv}>
                {(p) => <Input {...p} inputMode="numeric" autoComplete="cc-csc" type="password" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })} />}
              </Field>
              <Field label="Tipo de documento">
                {(p) => (
                  <Select {...p} value={card.documentType} onChange={(e) => setCard({ ...card, documentType: e.target.value })}>
                    {DOCUMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="Número de documento" error={errors.document}>
                {(p) => <Input {...p} value={card.document} onChange={(e) => setCard({ ...card, document: e.target.value.slice(0, 12) })} />}
              </Field>
              <div className="col-span-2">
                <Field label="Cuotas (sin intereses)" error={errors.installments}>
                  {(p) => (
                    <Select {...p} value={installments} onChange={(e) => setCard({ ...card, installments: Number(e.target.value) })}>
                      {options.map((n) => (
                        <option key={n} value={n}>{n === 1 ? `1 cuota de ${formatPEN(amountCents)}` : `${n} cuotas de ${formatPEN(installmentCents(amountCents, n))}`}</option>
                      ))}
                    </Select>
                  )}
                </Field>
              </div>
              <div className="col-span-2 flex flex-col gap-2">
                <Button type="submit" size="lg" disabled={busy}>{busy ? "Procesando…" : `Pagar ${formatPEN(amountCents)}`}</Button>
              </div>
              <details className="col-span-2 text-sm text-muted">
                <summary className="cursor-pointer text-accent">Ayuda: tarjetas de prueba</summary>
                <ul className="mt-2 flex flex-col gap-1">
                  {TEST_CARDS.map((c) => <li key={c.number}>{c.label}: <span className="tabular text-text">{spaced(c.number)}</span>, CVV {c.cvv}</li>)}
                </ul>
                <p className="mt-2">Vencimiento {TEST_EXPIRY}. El nombre del titular decide el resultado: APRO aprobado, CONT pendiente; OTHE, FUND, SECU, EXPI y CALL rechazado.</p>
              </details>
            </form>
          ) : (
            <form ref={form} onSubmit={sendYape} noValidate className="flex flex-col gap-4">
              <Field label="Celular con Yape" error={errors.phone}>
                {(p) => <Input {...p} inputMode="numeric" autoComplete="tel-national" value={yape.phone} onChange={(e) => setYape({ ...yape, phone: e.target.value.replace(/\D/g, "").slice(0, 9) })} />}
              </Field>
              <Field label="Código de aprobación" hint="6 dígitos que muestra tu app Yape" error={errors.operationCode}>
                {(p) => <Input {...p} inputMode="numeric" value={yape.operationCode} onChange={(e) => setYape({ ...yape, operationCode: e.target.value.replace(/\D/g, "").slice(0, 6) })} />}
              </Field>
              <p className="text-sm text-warning">Tu pedido quedará como «Pendiente de pago» hasta que la tienda confirme el Yape.</p>
              <Button type="submit" size="lg" disabled={busy}>{busy ? "Procesando…" : `Yapear ${formatPEN(amountCents)}`}</Button>
            </form>
          )}
        </>
      )}
    </Dialog>
  );
}
