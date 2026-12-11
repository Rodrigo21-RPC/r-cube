import { describe, expect, it } from "vitest";
import { amountInWords, docNumber, documentErrors, isValidRuc, saleSchema, seriesFor } from "@shared/pos";

const doc = (over: Record<string, string> = {}) => ({ type: "boleta" as const, number: "", name: "", address: "", ...over });

describe("HU-83: boleta y factura", () => {
  it("HU-83, RN-18: valida el RUC por longitud, prefijo y dígito verificador", () => {
    expect(isValidRuc("20600000013")).toBe(true);
    expect(isValidRuc("10701122335")).toBe(true);
    expect(isValidRuc("20600000014")).toBe(false);
    expect(isValidRuc("30600000013")).toBe(false);
    expect(isValidRuc("2060000001")).toBe(false);
  });

  it("HU-83, RN-18: la boleta exige DNI y nombre solo si el total supera S/ 700", () => {
    expect(documentErrors(doc(), 70_000)).toEqual({});
    expect(Object.keys(documentErrors(doc(), 70_001))).toEqual(["document.number", "document.name"]);
    expect(documentErrors(doc({ number: "70112233", name: "Ana Díaz" }), 70_001)).toEqual({});
    expect(Object.keys(documentErrors(doc({ number: "123" }), 100))).toEqual(["document.number"]);
  });

  it("HU-83: la factura exige RUC válido, razón social y dirección", () => {
    const empty = documentErrors(doc({ type: "factura" }), 100);
    expect(Object.keys(empty)).toEqual(["document.number", "document.name", "document.address"]);
    expect(documentErrors(doc({ type: "factura", number: "20600000013", name: "Ejemplo SAC", address: "Av. Uno 1" }), 100)).toEqual({});
  });

  it("HU-83: arma la serie del local y el número del comprobante", () => {
    expect(seriesFor("boleta", 1)).toBe("B001");
    expect(seriesFor("factura", 12)).toBe("F012");
    expect(docNumber("B001", 1)).toBe("B001-00000001");
  });
});

describe("HU-85: total en letras", () => {
  it.each([
    [7_990, "SON: SETENTA Y NUEVE CON 90/100 SOLES"],
    [100, "SON: UNO CON 00/100 SOL"],
    [2_100, "SON: VEINTIUNO CON 00/100 SOLES"],
    [10_000, "SON: CIEN CON 00/100 SOLES"],
    [11_505, "SON: CIENTO QUINCE CON 05/100 SOLES"],
    [499_900, "SON: CUATRO MIL NOVECIENTOS NOVENTA Y NUEVE CON 00/100 SOLES"],
    [2_100_000, "SON: VEINTIÚN MIL CON 00/100 SOLES"],
    [100_000_000, "SON: UN MILLÓN CON 00/100 SOLES"],
    [0, "SON: CERO CON 00/100 SOLES"],
  ])("HU-85: %i céntimos se escribe en letras", (cents, text) => {
    expect(amountInWords(cents)).toBe(text);
  });
});

describe("HU-84: venta", () => {
  const sale = {
    requestId: "5b2f6c1e-0f2a-4d53-9a3b-1c2d3e4f5a6b",
    lines: [{ productId: "p1", quantity: 1 }],
    payment: { method: "cash", receivedCents: 1000 },
    document: { type: "boleta", number: "  70112233  " },
    expectedTotalCents: 1000,
  };

  it("HU-84, HU-83: recorta los espacios del documento y completa lo que falta", () => {
    const parsed = saleSchema.parse(sale);
    expect(parsed.document).toEqual({ type: "boleta", number: "70112233", name: "", address: "" });
    expect(parsed.lines[0]).toEqual({ productId: "p1", variantId: null, quantity: 1 });
  });

  it("HU-84: Yape exige un código de operación de 6 a 12 dígitos y no admite un ticket vacío", () => {
    expect(saleSchema.safeParse({ ...sale, payment: { method: "yape", yapeCode: "123" } }).success).toBe(false);
    expect(saleSchema.safeParse({ ...sale, payment: { method: "yape", yapeCode: "123456" } }).success).toBe(true);
    expect(saleSchema.safeParse({ ...sale, lines: [] }).success).toBe(false);
  });
});
