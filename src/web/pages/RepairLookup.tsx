import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import type { z } from "zod";
import { formatPEN } from "@shared/money";
import { repairLookupSchema } from "@shared/schemas";
import type { PublicRepair } from "@shared/types";
import { apiFetch } from "@web/api";
import { useTitle } from "@web/hooks/useTitle";
import { RepairQuote } from "@web/components/repair/RepairQuote";
import { RepairView } from "@web/components/repair/RepairView";
import { Button } from "@web/components/ui/button";
import { Field, Input } from "@web/components/ui/form";
import { Card } from "@web/components/ui/misc";

type Values = z.input<typeof repairLookupSchema>;

/** Consulta sin sesión con el código y el DNI o correo (HU-62). */
export default function RepairLookup() {
  useTitle("Consulta tu reparación");
  const form = useForm<Values>({ resolver: zodResolver(repairLookupSchema), defaultValues: { code: "", document: "" } });
  const lookup = useMutation({ mutationFn: (v: Values) => apiFetch<PublicRepair>("/repairs/lookup", { method: "POST", json: v }) });
  const { errors } = form.formState;
  const repair = lookup.data;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight">Consulta tu reparación</h1>
        <p className="text-muted">Escribe el código que recibiste y tu DNI o correo.</p>
      </div>
      <Card>
        <form onSubmit={form.handleSubmit((v) => lookup.mutate(v))} noValidate className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <Field label="Código" error={errors.code?.message}>
            {(p) => <Input {...p} autoCapitalize="characters" placeholder="RS-000001" {...form.register("code")} />}
          </Field>
          <Field label="DNI o correo" error={errors.document?.message}>
            {(p) => <Input {...p} {...form.register("document")} />}
          </Field>
          <Button type="submit" size="lg" disabled={lookup.isPending}>{lookup.isPending ? "Consultando…" : "Consultar"}</Button>
        </form>
        {lookup.isError && <p role="alert" className="mt-3 text-sm text-danger">{lookup.error.message}</p>}
      </Card>
      {repair && (
        <RepairView repair={repair} level="h2">
          {repair.quote ? (
            <RepairQuote quote={repair.quote} approved={repair.approved}>
              {repair.status === "quoted" && (
                <div className="flex flex-col items-start gap-2">
                  <p className="text-muted">Para aprobar o rechazar la cotización, ingresa con tu cuenta.</p>
                  <Button asChild><Link to={`/ingresar?volver=/reparaciones/${repair.code}`}>Ingresar para decidir</Link></Button>
                </div>
              )}
            </RepairQuote>
          ) : (
            <Card><p className="text-muted">Todavía no hay cotización. Te avisaremos cuando esté lista.</p></Card>
          )}
          {repair.amountDueCents > 0 && (
            <Card>
              <p>{repair.paid ? "Pago registrado." : `Monto a pagar: ${formatPEN(repair.amountDueCents)}`}</p>
            </Card>
          )}
        </RepairView>
      )}
    </div>
  );
}
