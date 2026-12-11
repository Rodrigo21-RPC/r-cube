import { cardBrand, findTestCard, holderResult, installmentOptions, type CardBrand, type CardForm, type HolderCode } from "@shared/gateway";
import { AppError } from "../middleware";

/** Lo único que sale de la tarjeta: ni el número completo, ni el CVV, ni el documento (RN-16). */
export interface Authorization {
  brand: CardBrand;
  last4: string;
  installments: number;
  holder: HolderCode;
}

/** Puerto de la pasarela: un proveedor real se conecta implementando esta interfaz. */
export interface PaymentGateway {
  authorize(card: CardForm): Authorization;
}

const field = (name: string, message: string) => new AppError(400, "VALIDATION", message, { [name]: message });

export const testGateway: PaymentGateway = {
  authorize(card) {
    const test = findTestCard(card.number);
    if (!test) throw field("number", "Esta pasarela es de prueba: usa una tarjeta de prueba.");
    if (!installmentOptions(card.number).includes(card.installments)) throw field("installments", "Esa tarjeta no admite esas cuotas.");
    return { brand: cardBrand(card.number)!, last4: test.number.slice(-4), installments: card.installments, holder: holderResult(card.holder).code };
  },
};
