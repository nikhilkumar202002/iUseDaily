/**
 * Discount Calculator Engine
 *
 * Implements pure, typed calculation functions for:
 * - Mode 1: Calculate discounted price from original price and discount percentage
 * - Mode 2: Calculate discount percentage from original price and sale price
 * - Mode 3: Calculate original price from final price and discount percentage
 * - Mode 4: Calculate sequential (multiple stacked) discounts
 * - Currency formatting with Intl.NumberFormat across 9 global currencies
 */

export type DiscountMode =
  | "discounted-price"
  | "discount-percentage"
  | "original-price"
  | "sequential-discount";

export type SupportedCurrency =
  | "INR"
  | "USD"
  | "EUR"
  | "GBP"
  | "AED"
  | "CAD"
  | "AUD"
  | "SGD"
  | "JPY";

export interface CurrencyConfig {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  locale: string;
  decimals: number;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US", decimals: 2 },
  { code: "EUR", symbol: "€", name: "Euro", locale: "en-US", decimals: 2 },
  { code: "GBP", symbol: "£", name: "British Pound", locale: "en-GB", decimals: 2 },
  { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-IN", decimals: 2 },
  { code: "AED", symbol: "AED", name: "UAE Dirham", locale: "en-AE", decimals: 2 },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar", locale: "en-CA", decimals: 2 },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", locale: "en-AU", decimals: 2 },
  { code: "SGD", symbol: "SG$", name: "Singapore Dollar", locale: "en-SG", decimals: 2 },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", locale: "en-US", decimals: 0 },
];

export const CURRENCY_MAP: Record<SupportedCurrency, CurrencyConfig> =
  SUPPORTED_CURRENCIES.reduce(
    (acc, curr) => ({ ...acc, [curr.code]: curr }),
    {} as Record<SupportedCurrency, CurrencyConfig>
  );

/**
 * Formats monetary amounts using locale-aware Intl.NumberFormat.
 */
export function formatCurrency(
  amount: number,
  currencyCode: SupportedCurrency = "USD"
): string {
  if (!Number.isFinite(amount)) return "0";
  const cfg = CURRENCY_MAP[currencyCode] || CURRENCY_MAP.USD;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(amount);
}

/**
 * Formats a percentage value (e.g. 25% or 33.33%)
 */
export function formatPercentage(pct: number, maxDecimals: number = 2): string {
  if (!Number.isFinite(pct)) return "0%";
  const clean = Number(Math.round(Number(pct + "e" + maxDecimals)) + "e-" + maxDecimals);
  return `${clean.toLocaleString("en-US", { maximumFractionDigits: maxDecimals })}%`;
}

// ---------------------------------------------------------------------------
// Calculation Interfaces
// ---------------------------------------------------------------------------

export interface BaseDiscountResult {
  isValid: boolean;
  error?: string;
  warning?: string;
  originalPrice: number;
  finalPrice: number;
  discountAmount: number;
  discountPercentage: number;
  formattedOriginalPrice: string;
  formattedFinalPrice: string;
  formattedDiscountAmount: string;
  formattedDiscountPercentage: string;
  formula: string;
  substitutedFormula: string;
  steps: string[];
  explanation: string;
  isPriceIncrease?: boolean;
}

export interface SequentialStep {
  stepNumber: number;
  discountPercent: number;
  startingPrice: number;
  savings: number;
  newPrice: number;
}

export interface SequentialDiscountResult extends BaseDiscountResult {
  stepsBreakdown: SequentialStep[];
  sumOfDiscounts: number;
  effectiveDiscountDifference: number;
}

// ---------------------------------------------------------------------------
// Mode 1: Calculate Discounted Price
// ---------------------------------------------------------------------------

export interface CalculateDiscountedPriceInput {
  originalPrice: number;
  discountPercentage: number;
  currency?: SupportedCurrency;
}

export function calculateDiscountedPrice(
  input: CalculateDiscountedPriceInput
): BaseDiscountResult {
  const { originalPrice, discountPercentage, currency = "USD" } = input;

  const errorResult = (msg: string): BaseDiscountResult => ({
    isValid: false,
    error: msg,
    originalPrice,
    finalPrice: 0,
    discountAmount: 0,
    discountPercentage,
    formattedOriginalPrice: formatCurrency(originalPrice, currency),
    formattedFinalPrice: formatCurrency(0, currency),
    formattedDiscountAmount: formatCurrency(0, currency),
    formattedDiscountPercentage: formatPercentage(discountPercentage),
    formula: "Final Price = Original Price - (Original Price × Discount% / 100)",
    substitutedFormula: "",
    steps: [],
    explanation: msg,
  });

  if (!Number.isFinite(originalPrice) || !Number.isFinite(discountPercentage)) {
    return errorResult("Please enter valid numbers for price and discount.");
  }

  if (originalPrice < 0) {
    return errorResult("Original price cannot be negative.");
  }

  if (discountPercentage < 0) {
    return errorResult("Discount percentage cannot be negative.");
  }

  if (discountPercentage > 100) {
    return errorResult("Discount percentage cannot exceed 100%.");
  }

  const discountAmount = (originalPrice * discountPercentage) / 100;
  const finalPrice = Math.max(0, originalPrice - discountAmount);

  const formattedOrig = formatCurrency(originalPrice, currency);
  const formattedFinal = formatCurrency(finalPrice, currency);
  const formattedSaved = formatCurrency(discountAmount, currency);
  const formattedPct = formatPercentage(discountPercentage);

  const steps = [
    `Step 1: Calculate savings amount: ${formattedOrig} × (${formattedPct} ÷ 100) = ${formattedSaved}`,
    `Step 2: Subtract savings from original price: ${formattedOrig} - ${formattedSaved} = ${formattedFinal}`,
  ];

  let explanation = `A ${formattedPct} discount on ${formattedOrig} saves you ${formattedSaved}, bringing the final price to ${formattedFinal}.`;
  if (discountPercentage === 0) {
    explanation = `With a 0% discount, the price remains unchanged at ${formattedOrig}.`;
  } else if (discountPercentage === 100) {
    explanation = `With a 100% discount, the item is completely free (${formattedFinal}), saving the entire ${formattedOrig}.`;
  }

  return {
    isValid: true,
    originalPrice,
    finalPrice,
    discountAmount,
    discountPercentage,
    formattedOriginalPrice: formattedOrig,
    formattedFinalPrice: formattedFinal,
    formattedDiscountAmount: formattedSaved,
    formattedDiscountPercentage: formattedPct,
    formula: "Final Price = Original Price - (Original Price × Discount% / 100)",
    substitutedFormula: `Final Price = ${formattedOrig} - (${formattedOrig} × ${formattedPct} / 100) = ${formattedFinal}`,
    steps,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Mode 2: Calculate Discount Percentage
// ---------------------------------------------------------------------------

export interface CalculateDiscountPercentageInput {
  originalPrice: number;
  salePrice: number;
  currency?: SupportedCurrency;
}

export function calculateDiscountPercentage(
  input: CalculateDiscountPercentageInput
): BaseDiscountResult {
  const { originalPrice, salePrice, currency = "USD" } = input;

  const errorResult = (msg: string): BaseDiscountResult => ({
    isValid: false,
    error: msg,
    originalPrice,
    finalPrice: salePrice,
    discountAmount: 0,
    discountPercentage: 0,
    formattedOriginalPrice: formatCurrency(originalPrice, currency),
    formattedFinalPrice: formatCurrency(salePrice, currency),
    formattedDiscountAmount: formatCurrency(0, currency),
    formattedDiscountPercentage: "0%",
    formula: "Discount% = ((Original Price - Sale Price) / Original Price) × 100",
    substitutedFormula: "",
    steps: [],
    explanation: msg,
  });

  if (!Number.isFinite(originalPrice) || !Number.isFinite(salePrice)) {
    return errorResult("Please enter valid numbers for both original and sale price.");
  }

  if (originalPrice < 0 || salePrice < 0) {
    return errorResult("Prices cannot be negative numbers.");
  }

  if (originalPrice === 0) {
    return errorResult("Original price cannot be zero because calculating relative percentage requires a non-zero base.");
  }

  const discountAmount = originalPrice - salePrice;
  const rawDiscountPercentage = (discountAmount / originalPrice) * 100;

  const formattedOrig = formatCurrency(originalPrice, currency);
  const formattedSale = formatCurrency(salePrice, currency);
  const formattedSaved = formatCurrency(Math.abs(discountAmount), currency);
  const formattedPct = formatPercentage(Math.abs(rawDiscountPercentage));

  const isPriceIncrease = salePrice > originalPrice;

  let explanation = "";
  let warning: string | undefined;

  const steps = [
    `Step 1: Calculate price difference: ${formattedOrig} - ${formattedSale} = ${formatCurrency(discountAmount, currency)}`,
    `Step 2: Divide difference by original price: ${formatCurrency(discountAmount, currency)} ÷ ${formattedOrig} = ${(discountAmount / originalPrice).toFixed(4)}`,
    `Step 3: Multiply by 100 to get percentage: ${formattedPct}`,
  ];

  if (isPriceIncrease) {
    explanation = `The sale price (${formattedSale}) is higher than the original price (${formattedOrig}), representing a price increase (markup) of ${formattedPct} (+${formattedSaved}).`;
    warning = `Note: The sale price exceeds the original price, representing a ${formattedPct} markup rather than a discount.`;
  } else if (discountAmount === 0) {
    explanation = `The sale price is identical to the original price (${formattedOrig}), representing a 0% discount.`;
  } else {
    explanation = `Buying at ${formattedSale} instead of ${formattedOrig} gives you a ${formattedPct} discount, saving you ${formattedSaved}.`;
  }

  return {
    isValid: true,
    warning,
    isPriceIncrease,
    originalPrice,
    finalPrice: salePrice,
    discountAmount: isPriceIncrease ? -discountAmount : discountAmount,
    discountPercentage: rawDiscountPercentage,
    formattedOriginalPrice: formattedOrig,
    formattedFinalPrice: formattedSale,
    formattedDiscountAmount: isPriceIncrease ? `+${formattedSaved}` : formattedSaved,
    formattedDiscountPercentage: isPriceIncrease ? `+${formattedPct}` : formattedPct,
    formula: "Discount% = ((Original Price - Sale Price) / Original Price) × 100",
    substitutedFormula: `Discount% = ((${formattedOrig} - ${formattedSale}) / ${formattedOrig}) × 100 = ${formattedPct}`,
    steps,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Mode 3: Calculate Original Price
// ---------------------------------------------------------------------------

export interface CalculateOriginalPriceInput {
  finalPrice: number;
  discountPercentage: number;
  currency?: SupportedCurrency;
}

export function calculateOriginalPrice(
  input: CalculateOriginalPriceInput
): BaseDiscountResult {
  const { finalPrice, discountPercentage, currency = "USD" } = input;

  const errorResult = (msg: string): BaseDiscountResult => ({
    isValid: false,
    error: msg,
    originalPrice: 0,
    finalPrice,
    discountAmount: 0,
    discountPercentage,
    formattedOriginalPrice: formatCurrency(0, currency),
    formattedFinalPrice: formatCurrency(finalPrice, currency),
    formattedDiscountAmount: formatCurrency(0, currency),
    formattedDiscountPercentage: formatPercentage(discountPercentage),
    formula: "Original Price = Final Price / (1 - Discount% / 100)",
    substitutedFormula: "",
    steps: [],
    explanation: msg,
  });

  if (!Number.isFinite(finalPrice) || !Number.isFinite(discountPercentage)) {
    return errorResult("Please enter valid numbers for final price and discount percentage.");
  }

  if (finalPrice < 0) {
    return errorResult("Final price cannot be negative.");
  }

  if (discountPercentage < 0) {
    return errorResult("Discount percentage cannot be negative.");
  }

  if (discountPercentage >= 100) {
    return errorResult(
      discountPercentage === 100
        ? "A 100% discount reduces the final price to zero. Reversing a 100% discount with a non-zero final price is impossible (division by zero)."
        : "Discount percentage cannot be 100% or greater for reverse calculation."
    );
  }

  const rate = discountPercentage / 100;
  const originalPrice = finalPrice / (1 - rate);
  const discountAmount = originalPrice - finalPrice;

  const formattedOrig = formatCurrency(originalPrice, currency);
  const formattedFinal = formatCurrency(finalPrice, currency);
  const formattedSaved = formatCurrency(discountAmount, currency);
  const formattedPct = formatPercentage(discountPercentage);

  const steps = [
    `Step 1: Calculate the remaining paid ratio (1 - Discount% / 100): 1 - ${rate} = ${(1 - rate).toFixed(4)}`,
    `Step 2: Divide final price by remaining ratio: ${formattedFinal} ÷ ${(1 - rate).toFixed(4)} = ${formattedOrig}`,
    `Step 3: Calculate total discount savings: ${formattedOrig} - ${formattedFinal} = ${formattedSaved}`,
  ];

  const explanation = `If an item costs ${formattedFinal} after a ${formattedPct} discount, its original retail price was ${formattedOrig} (saving ${formattedSaved}).`;

  return {
    isValid: true,
    originalPrice,
    finalPrice,
    discountAmount,
    discountPercentage,
    formattedOriginalPrice: formattedOrig,
    formattedFinalPrice: formattedFinal,
    formattedDiscountAmount: formattedSaved,
    formattedDiscountPercentage: formattedPct,
    formula: "Original Price = Final Price / (1 - Discount% / 100)",
    substitutedFormula: `Original Price = ${formattedFinal} / (1 - ${formattedPct} / 100) = ${formattedOrig}`,
    steps,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Mode 4: Multiple Sequential (Stacked) Discounts
// ---------------------------------------------------------------------------

export interface CalculateSequentialDiscountsInput {
  originalPrice: number;
  discounts: number[]; // e.g. [20, 10, 5]
  currency?: SupportedCurrency;
}

export function calculateSequentialDiscounts(
  input: CalculateSequentialDiscountsInput
): SequentialDiscountResult {
  const { originalPrice, discounts, currency = "USD" } = input;

  const cleanDiscounts = discounts.filter((d) => Number.isFinite(d) && d > 0);

  const errorResult = (msg: string): SequentialDiscountResult => ({
    isValid: false,
    error: msg,
    originalPrice,
    finalPrice: 0,
    discountAmount: 0,
    discountPercentage: 0,
    sumOfDiscounts: 0,
    effectiveDiscountDifference: 0,
    stepsBreakdown: [],
    formattedOriginalPrice: formatCurrency(originalPrice, currency),
    formattedFinalPrice: formatCurrency(0, currency),
    formattedDiscountAmount: formatCurrency(0, currency),
    formattedDiscountPercentage: "0%",
    formula: "Final Price = Original × (1 - D1) × (1 - D2) ...",
    substitutedFormula: "",
    steps: [],
    explanation: msg,
  });

  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    return errorResult("Original price must be a valid non-negative number.");
  }

  if (cleanDiscounts.length === 0) {
    return errorResult("Please enter at least one valid discount percentage.");
  }

  for (const d of cleanDiscounts) {
    if (d > 100) {
      return errorResult(`Each discount percentage must not exceed 100% (found ${d}%).`);
    }
  }

  let currentPrice = originalPrice;
  const stepsBreakdown: SequentialStep[] = [];
  const steps: string[] = [];

  cleanDiscounts.forEach((pct, index) => {
    const stepSavings = (currentPrice * pct) / 100;
    const nextPrice = Math.max(0, currentPrice - stepSavings);

    stepsBreakdown.push({
      stepNumber: index + 1,
      discountPercent: pct,
      startingPrice: currentPrice,
      savings: stepSavings,
      newPrice: nextPrice,
    });

    steps.push(
      `Discount #${index + 1} (${pct}% off): ${formatCurrency(currentPrice, currency)} - ${formatCurrency(stepSavings, currency)} = ${formatCurrency(nextPrice, currency)}`
    );

    currentPrice = nextPrice;
  });

  const finalPrice = currentPrice;
  const totalSavings = originalPrice - finalPrice;
  const effectiveDiscountPercentage =
    originalPrice > 0 ? (totalSavings / originalPrice) * 100 : 0;
  const sumOfDiscounts = cleanDiscounts.reduce((a, b) => a + b, 0);
  const effectiveDiscountDifference = sumOfDiscounts - effectiveDiscountPercentage;

  const formattedOrig = formatCurrency(originalPrice, currency);
  const formattedFinal = formatCurrency(finalPrice, currency);
  const formattedSaved = formatCurrency(totalSavings, currency);
  const formattedEffectivePct = formatPercentage(effectiveDiscountPercentage);
  const formattedSumPct = formatPercentage(sumOfDiscounts);

  const formulaComponents = cleanDiscounts
    .map((d) => `(1 - ${d / 100})`)
    .join(" × ");

  const explanation = `Applying successive discounts of ${cleanDiscounts.map((d) => `${d}%`).join(" + ")} yields an effective discount of ${formattedEffectivePct} (saving ${formattedSaved}), resulting in a final price of ${formattedFinal}. Notice that this is less than adding the discounts together (${formattedSumPct}) because subsequent discounts apply to the already reduced balance.`;

  return {
    isValid: true,
    originalPrice,
    finalPrice,
    discountAmount: totalSavings,
    discountPercentage: effectiveDiscountPercentage,
    sumOfDiscounts,
    effectiveDiscountDifference,
    stepsBreakdown,
    formattedOriginalPrice: formattedOrig,
    formattedFinalPrice: formattedFinal,
    formattedDiscountAmount: formattedSaved,
    formattedDiscountPercentage: formattedEffectivePct,
    formula: "Final Price = Original × (1 - D1/100) × (1 - D2/100) ...",
    substitutedFormula: `Final Price = ${formattedOrig} × ${formulaComponents} = ${formattedFinal}`,
    steps,
    explanation,
  };
}
