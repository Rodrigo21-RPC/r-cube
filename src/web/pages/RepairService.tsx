import { useState } from "react";
import { Link } from "react-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ClipboardCheck, ShieldCheck, Wrench } from "lucide-react";
import type { z } from "zod";
import { formatPEN } from "@shared/money";
import { DEVICE_TYPES, deviceTypeLabel, WARRANTY_DAYS, type DeviceType } from "@shared/repair";
import { repairRequestSchema } from "@shared/schemas";
import type { RepairOptions } from "@shared/types";
import { apiFetch, queryClient } from "@web/api";
import { useSession } from "@web/auth";
import { useServerErrors } from "@web/hooks/useServerErrors";
import { useTitle } from "@web/hooks/useTitle";
import { ErrorState, LoadingBlock } from "@web/components/States";
import { Button } from "@web/components/ui/button";
import { Field, Input, Select } from "@web/components/ui/form";
import { Card } from "@web/components/ui/misc";

type Values = z.input<typeof repairRequestSchema>;

const ISSUE_MAX = 1000;
const textarea = "w-full rounded-2xl border border-input bg-surface p-4 text-[15px] aria-[invalid=true]:border-danger";

function Sent({ code }: { code: string }) {
  return (
    <Card className="flex flex-col items-center gap-3 text-center">
      <CheckCircle2 aria-hidden className="size-12 text-success" />
      <h2 className="text-xl font-semibold">Solicitud enviada</h2>
      <p className="text-muted">Guarda este código: con él y tu DNI o correo puedes seguir la reparación.</p>
      <p className="tabular text-3xl font-semibold tracking-tight" data-testid="codigo-reparacion">{code}</p>
      <p className="max-w-sm text-muted">Lleva el equipo al local que elegiste para que lo recibamos.</p>
      <Button asChild><Link to={`/reparaciones/${code}`}>Ver mi reparación</Link></Button>
    </Card>
  );
}

function RequestForm({ options, onSent }: { options: RepairOptions; onSent: (code: string) => void }) {
  const form = useForm<Values>({
    resolver: zodResolver(repairRequestSchema),
    defaultValues: { deviceType: "" as DeviceType, brand: "", model: "", issue: "", accessories: "", dni: "", storeId: "" },
  });
  const server = useServerErrors(form.setError);
  const issue = useWatch({ control: form.control, name: "issue" }) ?? "";
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(v: Values) {
    try {
      const { code } = await apiFetch<{ code: string }>("/repairs", { method: "POST", json: v });
      await queryClient.invalidateQueries({ queryKey: ["repairs"] });
      onSent(code);
    } catch (e) {
      server.handle(e);
    }
  }

  return (
    <Card>
      <h2 className="mb-4 text-[17px] font-semibold">Solicitar una reparación</h2>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4 md:grid-cols-2">
        {server.message && <p role="alert" className="text-sm text-danger md:col-span-2">{server.message}</p>}
        <Field label="Tipo de equipo" error={errors.deviceType?.message}>
          {(p) => (
            <Select {...p} {...form.register("deviceType")}>
              <option value="">Elige un tipo</option>
              {DEVICE_TYPES.map((t) => <option key={t} value={t}>{deviceTypeLabel[t]}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Marca" error={errors.brand?.message}>
          {(p) => <Input {...p} {...form.register("brand")} />}
        </Field>
        <Field label="Modelo" error={errors.model?.message}>
          {(p) => <Input {...p} {...form.register("model")} />}
        </Field>
        <Field label="DNI del titular" error={errors.dni?.message}>
          {(p) => <Input {...p} inputMode="numeric" maxLength={8} {...form.register("dni")} />}
        </Field>
        <div className="md:col-span-2">
          <Field label="¿Qué le pasa al equipo?" hint={`${issue.length} de ${ISSUE_MAX} caracteres`} error={errors.issue?.message}>
            {(p) => <textarea {...p} rows={4} maxLength={ISSUE_MAX} className={textarea} {...form.register("issue")} />}
          </Field>
        </div>
        <Field label="Accesorios que entregas (opcional)" error={errors.accessories?.message}>
          {(p) => <Input {...p} maxLength={300} {...form.register("accessories")} />}
        </Field>
        <Field label="Local donde lo dejas" error={errors.storeId?.message}>
          {(p) => (
            <Select {...p} {...form.register("storeId")}>
              <option value="">Elige un local</option>
              {options.stores.map((s) => <option key={s.id} value={s.id}>{s.name}, {s.district}</option>)}
            </Select>
          )}
        </Field>
        <p className="text-sm text-muted md:col-span-2">
          Usamos tu DNI solo para identificarte como dueño del equipo.
        </p>
        <div className="md:col-span-2">
          <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Enviando…" : "Enviar solicitud"}</Button>
        </div>
      </form>
    </Card>
  );
}

/** Explicación del servicio y solicitud de reparación (HU-61). */
export default function RepairService() {
  useTitle("Servicio técnico");
  const { data: me, isPending } = useSession();
  const [code, setCode] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["repair-options"], queryFn: () => apiFetch<RepairOptions>("/repairs/options") });

  if (isPending || q.isPending) return <LoadingBlock />;
  if (q.isError) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;

  const steps = [
    { icon: Wrench, title: "1. Pide la reparación", text: "Cuéntanos la falla y deja el equipo en un local." },
    { icon: ClipboardCheck, title: "2. Aprueba la cotización", text: `El diagnóstico cuesta ${formatPEN(q.data.diagnosisFeeCents)} y no se cobra aparte si apruebas.` },
    { icon: ShieldCheck, title: "3. Recoge con garantía", text: `Toda reparación tiene ${WARRANTY_DAYS} días de garantía.` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] font-semibold tracking-tight">Servicio técnico</h1>
        <p className="max-w-2xl text-muted">Reparamos celulares, laptops, tablets y relojes. Sigue cada paso desde aquí.</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild variant="secondary" size="sm"><Link to="/servicio-tecnico/consulta">Consultar con mi código</Link></Button>
          {me?.role === "cliente" && <Button asChild variant="secondary" size="sm"><Link to="/reparaciones">Mis reparaciones</Link></Button>}
        </div>
      </div>

      <ul className="grid gap-3 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <Card className="flex h-full flex-col gap-2">
              <Icon aria-hidden className="size-6 text-accent" />
              <h2 className="text-[17px] font-semibold">{title}</h2>
              <p className="text-muted">{text}</p>
            </Card>
          </li>
        ))}
      </ul>

      {code ? (
        <Sent code={code} />
      ) : !me ? (
        <Card className="flex flex-col items-start gap-3">
          <h2 className="text-[17px] font-semibold">Ingresa para pedir una reparación</h2>
          <p className="text-muted">Así podrás ver la cotización, aprobarla y recibir avisos.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild><Link to="/ingresar?volver=/servicio-tecnico">Ingresar</Link></Button>
            <Button asChild variant="secondary"><Link to="/registro?volver=/servicio-tecnico">Crear cuenta</Link></Button>
          </div>
        </Card>
      ) : me.role !== "cliente" ? (
        <Card><p className="text-muted">Las cuentas del personal no pueden pedir reparaciones. Usa el panel para atenderlas.</p></Card>
      ) : q.data.stores.length === 0 ? (
        <Card><p className="text-muted">Por ahora no hay locales recibiendo equipos. Vuelve a intentarlo más tarde.</p></Card>
      ) : (
        <RequestForm options={q.data} onSent={setCode} />
      )}
    </div>
  );
}
