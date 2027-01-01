export interface GiftCardChargeBreakdown {
  faceValue: number;
  activationFee: number;
  subtotalBeforeTax: number;
  bankTaxRate: number;
  bankTaxRatePct: number;
  bankTaxAmount: number;
  totalCharge: number;
}

export const DEFAULT_GIFT_CARD_BANK_TAX_RATE = 0.025; // 2.5% bank tax
export const GIFT_CARD_TERMS_VERSION = '2026-12-v2';

export function roundMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Standard US open-loop prepaid card purchase/activation fee schedule
 * (mirrors Vanilla Visa / Mastercard retail prepaid fee tiers).
 * Closed-loop merchant gift cards (Apple, Amazon, Steam, Target, etc.) are $0.00.
 */
export function getPrepaidActivationFee(cardId: string, faceValue: number): number {
  const id = String(cardId || '').toLowerCase();
  const isOpenLoop = id === 'visa-gold' || id === 'visa-ribbon' || id === 'mastercard';
  if (!isOpenLoop) return 0;
  if (faceValue >= 250) return 6.95;
  if (faceValue >= 100) return 5.95;
  if (faceValue >= 50) return 4.95;
  return 3.95;
}

export function normalizeTaxRate(rawRate: unknown): number {
  const n = Number(rawRate);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_GIFT_CARD_BANK_TAX_RATE;
  // Accept either decimal (0.025) or percentage (2.5)
  const decimal = n > 0.25 ? n / 100 : n;
  if (decimal < 0 || decimal > 0.25) return DEFAULT_GIFT_CARD_BANK_TAX_RATE;
  return roundMoney(decimal * 10000) / 10000;
}

export function calculateGiftCardCharges(
  cardId: string,
  faceValue: number,
  bankTaxRate: number = DEFAULT_GIFT_CARD_BANK_TAX_RATE
): GiftCardChargeBreakdown {
  const safeFaceValue = roundMoney(Math.max(0, Number(faceValue) || 0));
  const activationFee = roundMoney(getPrepaidActivationFee(cardId, safeFaceValue));
  const subtotalBeforeTax = roundMoney(safeFaceValue + activationFee);
  const safeRate = normalizeTaxRate(bankTaxRate);
  const bankTaxAmount = roundMoney(subtotalBeforeTax * safeRate);
  const totalCharge = roundMoney(subtotalBeforeTax + bankTaxAmount);

  return {
    faceValue: safeFaceValue,
    activationFee,
    subtotalBeforeTax,
    bankTaxRate: safeRate,
    bankTaxRatePct: roundMoney(safeRate * 100),
    bankTaxAmount,
    totalCharge,
  };
}
