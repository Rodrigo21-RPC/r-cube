import { describe, expect, it } from "vitest";
import { cardBrand, cardFormSchema, holderResult, installmentCents, installmentOptions, paymentMethodLabel, TEST_CARDS } from "../../src/shared/gateway";
import { isValidLuhn } from "../../src/shared/luhn";

const form = {
  number: "4009 1753 3280 6176", holder: "APRO", expMonth: 11, expYear: 2030, cvv: "123",
  documentType: "DNI", document: "70112233", installments: 1,
};
const errors = (over: Record<string, unknown>) => {
  const r = cardFormSchema.safeParse({ ...form, ...over });
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("HU-70: marca y datos de la tarjeta", () => {
  it("HU-70: reconoce Visa, Mastercard y American Express", () => {
    expect(["4009175332806176", "5031755734530604", "371180303257522", "6011000000000004"].map(cardBrand)).toEqual(["visa", "mastercard", "amex", null]);
  });

  it("HU-70: valida número, vencimiento, CVV según la marca y documento según su tipo", () => {
    expect(errors({})).toEqual([]);
    expect(errors({ number: "4009 1753 3280 6177" })).toEqual(["number"]);
    expect(errors({ expYear: 2001 })).toEqual(["expMonth"]);
    expect(errors({ cvv: "12" })).toEqual(["cvv"]);
    expect(errors({ number: "3711 803032 57522", cvv: "123" })).toEqual(["cvv"]);
    expect(errors({ number: "3711 803032 57522", cvv: "1234" })).toEqual([]);
    expect(errors({ holder: " " })).toEqual(["holder"]);
    expect(errors({ document: "1234" })).toEqual(["document"]);
    expect(errors({ documentType: "RUC", document: "20123456789" })).toEqual([]);
    expect(errors({ documentType: "CE", document: "001234567" })).toEqual([]);
  });
});

describe("HU-73, RN-16: tarjetas de prueba publicadas", () => {
  it("HU-73: las cuatro pasan Luhn y su marca coincide", () => {
    expect(TEST_CARDS).toHaveLength(4);
    for (const c of TEST_CARDS) {
      expect(isValidLuhn(c.number)).toBe(true);
      expect(cardBrand(c.number)).toBe(c.brand);
    }
  });
});

describe("HU-71: cuotas", () => {
  it("HU-71: crédito Visa o Mastercard admite cuotas; American Express y débito, solo 1", () => {
    expect(installmentOptions("4009175332806176")).toEqual([1, 3, 6, 9, 12]);
    expect(installmentOptions("5031755734530604")).toEqual([1, 3, 6, 9, 12]);
    expect(installmentOptions("371180303257522")).toEqual([1]);
    expect(installmentOptions("4002768694395619")).toEqual([1]);
    expect(installmentCents(10000, 3)).toBe(3333);
  });
});

describe("HU-72, RN-16: el nombre del titular decide", () => {
  it("HU-72: APRO aprueba, CONT queda pendiente y el resto se rechaza con su mensaje", () => {
    expect(holderResult("apro")).toMatchObject({ code: "APRO", outcome: "approved" });
    expect(holderResult(" CONT ")).toMatchObject({ code: "CONT", outcome: "pending" });
    const rejected = ["OTHE", "FUND", "SECU", "EXPI", "CALL", "Juan Pérez"].map(holderResult);
    expect(rejected.every((r) => r.outcome === "rejected")).toBe(true);
    expect(new Set(rejected.map((r) => r.message)).size).toBe(6);
    expect(rejected.at(-1)!.code).toBe("OTRO");
  });

  it("HU-76: el medio se muestra con la marca y los 4 últimos dígitos", () => {
    expect(paymentMethodLabel("visa", "6176")).toBe("Visa •••• 6176");
  });
});
