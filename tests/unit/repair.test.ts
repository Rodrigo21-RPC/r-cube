import { describe, expect, it } from "vitest";
import {
  REPAIR_STATUSES,
  amountDue,
  canMove,
  repairMessage,
  repairStatusLabel,
  warrantyUntil,
  type RepairStatus,
} from "@shared/repair";

const pairs = REPAIR_STATUSES.flatMap((from) => REPAIR_STATUSES.map((to) => [from, to] as const));
const allowed = (actor: "cliente" | "taller", quoted: boolean) =>
  pairs.filter(([from, to]) => canMove(from, to, actor, quoted)).map(([a, b]) => `${a}>${b}`);

describe("HU-63: estados de una reparación (RN-15)", () => {
  it("HU-63: el taller solo mueve por las transiciones de REQUISITOS §7", () => {
    expect(allowed("taller", true).sort()).toEqual(
      [
        "requested>received",
        "requested>rejected",
        "received>diagnosing",
        "diagnosing>quoted",
        "approved>repairing",
        "repairing>ready",
        "rejected>ready",
        "ready>delivered",
      ].sort(),
    );
  });

  it("HU-65: el cliente solo aprueba o rechaza una cotización", () => {
    expect(allowed("cliente", true).sort()).toEqual(["quoted>approved", "quoted>rejected"].sort());
  });

  it("HU-63: si el local no aceptó el equipo (sin cotización), la reparación termina ahí", () => {
    expect(canMove("rejected", "ready", "taller", false)).toBe(false);
  });

  it("HU-63: cada estado tiene su nombre en español", () => {
    expect(REPAIR_STATUSES.map((s) => repairStatusLabel[s])).toEqual([
      "Solicitada",
      "Recibida",
      "En diagnóstico",
      "Cotizada",
      "Aprobada",
      "Rechazada",
      "En reparación",
      "Lista para recoger",
      "Entregada",
    ]);
  });
});

describe("HU-65, HU-67: monto a pagar", () => {
  const base = { totalCents: 25000, diagnosisFeeCents: 3000, quoted: true, approved: null as boolean | null };
  const due = (o: Partial<typeof base>) => amountDue({ ...base, ...o });

  it("HU-65: si aprobó paga el total; el diagnóstico no se suma", () => {
    expect(due({ approved: true })).toBe(25000);
  });
  it("HU-65: si rechazó la cotización paga solo el diagnóstico", () => {
    expect(due({ approved: false })).toBe(3000);
  });
  it("HU-65: antes de decidir no hay nada que pagar", () => {
    expect(due({})).toBe(0);
  });
  it("HU-65: si el local no aceptó el equipo no se cobra", () => {
    expect(due({ quoted: false })).toBe(0);
  });
});

describe("HU-68: garantía de 90 días en hora de Lima", () => {
  it("HU-68: cuenta 90 días desde el día de entrega", () => {
    expect(warrantyUntil(new Date("2026-01-10T15:00:00Z"))).toBe("2026-04-10");
  });
  it("HU-68: una entrega de noche en Lima no salta al día siguiente de UTC", () => {
    // 02:00 UTC del 11 de enero todavía es 10 de enero en Lima (UTC-5).
    expect(warrantyUntil(new Date("2026-01-11T02:00:00Z"))).toBe("2026-04-10");
  });
});

describe("HU-69: texto del aviso", () => {
  it("HU-69: nombra el código y el estado", () => {
    const cases: [RepairStatus, string][] = [
      ["received", "Tu reparación RS-000001 está Recibida"],
      ["quoted", "Tu reparación RS-000001 está Cotizada"],
      ["ready", "Tu reparación RS-000001 está Lista para recoger"],
    ];
    for (const [status, text] of cases) expect(repairMessage("RS-000001", status)).toBe(text);
  });
});
