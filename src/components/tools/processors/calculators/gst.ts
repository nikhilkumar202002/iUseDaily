/**
 * GST Calculator Engine
 *
 * Implements pure, typed calculation functions for:
 * - Adding GST (exclusive to inclusive amount)
 * - Removing GST (inclusive to exclusive amount)
 * - Tax breakdown into CGST + SGST (intra-state) or IGST (inter-state)
 * - Currency formatting with INR and global currencies
 */

export type GSTMode = "add-gst" | "remove-gst";

export type GSTTaxType = "intra-state" | "inter-state"; // intra = CGST+SGST, inter = IGST

export const GST_PRESET_RATES = [0, 5, 12, 18, 28] as const;

export interface GSTBreakdown {
  taxType: GSTTaxType;
  totalGSTRate: number;
  totalGSTAmount: number;
  formattedTotalGSTAmount: string;

  // Intra-state (CGST + SGST)
  cgstRate?: number;
  cgstAmount?: number;
  formattedCgstAmount?: string;
  sgstRate?: number;
  sgstAmount?: number;
  formattedSgstAmount?: string;

  // Inter-state (IGST)
  igstRate?: number;
  igstAmount?: number;
  formattedIgstAmount?: string;
}

export interface GSTCalculationResult {
  isValid: boolean;
  error?: string;
  mode: GSTMode;
  taxableAmount: number;
  gstRate: number;
  totalGSTAmount: number;
  finalGrossAmount: number;
  formattedTaxableAmount: string;
  formattedGSTRate: string;
  formattedTotalGSTAmount: string;
  formattedFinalGrossAmount: string;
  breakdown: GSTBreakdown;
  formula: string;
  substitutedFormula: string;
  steps: string[];
  explanation: string;
}

// ---------------------------------------------------------------------------
// Currency Formatting
// ---------------------------------------------------------------------------

export function formatGSTCurrency(
  amount: number,
  currencyCode: string = "INR"
): string {
  if (!Number.isFinite(amount)) return "₹0.00";

  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  const decimals = currencyCode === "JPY" ? 0 : 2;

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  } catch {
    return `₹${amount.toFixed(2)}`;
  }
}

export function formatGSTRate(rate: number): string {
  if (!Number.isFinite(rate)) return "0%";
  const clean = Number(Math.round(Number(rate + "e4")) + "e-4");
  return `${clean}%`;
}

// ---------------------------------------------------------------------------
// Split GST Breakdown Helper
// ---------------------------------------------------------------------------

export function computeGSTBreakdown(
  totalGSTAmount: number,
  totalRate: number,
  taxType: GSTTaxType,
  currency: string = "INR"
): GSTBreakdown {
  if (taxType === "intra-state") {
    const halfRate = totalRate / 2;
    const halfAmount = totalGSTAmount / 2;

    return {
      taxType,
      totalGSTRate: totalRate,
      totalGSTAmount,
      formattedTotalGSTAmount: formatGSTCurrency(totalGSTAmount, currency),
      cgstRate: halfRate,
      cgstAmount: halfAmount,
      formattedCgstAmount: formatGSTCurrency(halfAmount, currency),
      sgstRate: halfRate,
      sgstAmount: halfAmount,
      formattedSgstAmount: formatGSTCurrency(halfAmount, currency),
    };
  } else {
    return {
      taxType,
      totalGSTRate: totalRate,
      totalGSTAmount,
      formattedTotalGSTAmount: formatGSTCurrency(totalGSTAmount, currency),
      igstRate: totalRate,
      igstAmount: totalGSTAmount,
      formattedIgstAmount: formatGSTCurrency(totalGSTAmount, currency),
    };
  }
}

// ---------------------------------------------------------------------------
// Mode 1: Add GST (Exclusive -> Inclusive)
// ---------------------------------------------------------------------------

export interface AddGSTInput {
  originalAmount: number;
  gstRate: number;
  taxType?: GSTTaxType;
  currency?: string;
}

export function calculateAddGST(input: AddGSTInput): GSTCalculationResult {
  const { originalAmount, gstRate, taxType = "intra-state", currency = "INR" } = input;

  const emptyBreakdown = computeGSTBreakdown(0, gstRate, taxType, currency);

  const errorResult = (msg: string): GSTCalculationResult => ({
    isValid: false,
    error: msg,
    mode: "add-gst",
    taxableAmount: originalAmount,
    gstRate,
    totalGSTAmount: 0,
    finalGrossAmount: 0,
    formattedTaxableAmount: formatGSTCurrency(originalAmount, currency),
    formattedGSTRate: formatGSTRate(gstRate),
    formattedTotalGSTAmount: formatGSTCurrency(0, currency),
    formattedFinalGrossAmount: formatGSTCurrency(0, currency),
    breakdown: emptyBreakdown,
    formula: "Gross Amount = Net Amount + (Net Amount × GST% / 100)",
    substitutedFormula: "",
    steps: [],
    explanation: msg,
  });

  if (!Number.isFinite(originalAmount) || !Number.isFinite(gstRate)) {
    return errorResult("Please enter valid numbers for amount and GST rate.");
  }

  if (originalAmount < 0) {
    return errorResult("Original amount cannot be a negative value.");
  }

  if (gstRate < 0) {
    return errorResult("GST rate percentage cannot be negative.");
  }

  if (gstRate > 100) {
    return errorResult("GST rate percentage cannot exceed 100%.");
  }

  const taxableAmount = originalAmount;
  const totalGSTAmount = (taxableAmount * gstRate) / 100;
  const finalGrossAmount = taxableAmount + totalGSTAmount;

  const breakdown = computeGSTBreakdown(totalGSTAmount, gstRate, taxType, currency);

  const formattedTaxable = formatGSTCurrency(taxableAmount, currency);
  const formattedRate = formatGSTRate(gstRate);
  const formattedGST = formatGSTCurrency(totalGSTAmount, currency);
  const formattedFinal = formatGSTCurrency(finalGrossAmount, currency);

  const steps: string[] = [
    `Step 1: Calculate total GST amount: ${formattedTaxable} × (${formattedRate} ÷ 100) = ${formattedGST}`,
  ];

  if (taxType === "intra-state") {
    steps.push(
      `Step 2: Intra-state tax split (50% CGST + 50% SGST):`,
      `  • CGST (${formatGSTRate(breakdown.cgstRate ?? 0)}): ${breakdown.formattedCgstAmount}`,
      `  • SGST (${formatGSTRate(breakdown.sgstRate ?? 0)}): ${breakdown.formattedSgstAmount}`
    );
  } else {
    steps.push(
      `Step 2: Inter-state tax (100% IGST):`,
      `  • IGST (${formatGSTRate(breakdown.igstRate ?? 0)}): ${breakdown.formattedIgstAmount}`
    );
  }

  steps.push(
    `Step 3: Calculate gross final amount: ${formattedTaxable} + ${formattedGST} = ${formattedFinal}`
  );

  let explanation = `Adding ${formattedRate} GST to a net amount of ${formattedTaxable} incurs ${formattedGST} in tax, resulting in a total payable amount of ${formattedFinal}.`;
  if (taxType === "intra-state") {
    explanation += ` For this intra-state transaction, tax is split equally into CGST (${breakdown.formattedCgstAmount}) and SGST (${breakdown.formattedSgstAmount}).`;
  } else {
    explanation += ` For this inter-state transaction, the full tax is collected as IGST (${breakdown.formattedIgstAmount}).`;
  }

  return {
    isValid: true,
    mode: "add-gst",
    taxableAmount,
    gstRate,
    totalGSTAmount,
    finalGrossAmount,
    formattedTaxableAmount: formattedTaxable,
    formattedGSTRate: formattedRate,
    formattedTotalGSTAmount: formattedGST,
    formattedFinalGrossAmount: formattedFinal,
    breakdown,
    formula: "Gross Amount = Net Amount + (Net Amount × GST% / 100)",
    substitutedFormula: `Gross Amount = ${formattedTaxable} + (${formattedTaxable} × ${formattedRate} / 100) = ${formattedFinal}`,
    steps,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Mode 2: Remove GST (Inclusive -> Exclusive)
// ---------------------------------------------------------------------------

export interface RemoveGSTInput {
  inclusiveAmount: number;
  gstRate: number;
  taxType?: GSTTaxType;
  currency?: string;
}

export function calculateRemoveGST(input: RemoveGSTInput): GSTCalculationResult {
  const { inclusiveAmount, gstRate, taxType = "intra-state", currency = "INR" } = input;

  const emptyBreakdown = computeGSTBreakdown(0, gstRate, taxType, currency);

  const errorResult = (msg: string): GSTCalculationResult => ({
    isValid: false,
    error: msg,
    mode: "remove-gst",
    taxableAmount: 0,
    gstRate,
    totalGSTAmount: 0,
    finalGrossAmount: inclusiveAmount,
    formattedTaxableAmount: formatGSTCurrency(0, currency),
    formattedGSTRate: formatGSTRate(gstRate),
    formattedTotalGSTAmount: formatGSTCurrency(0, currency),
    formattedFinalGrossAmount: formatGSTCurrency(inclusiveAmount, currency),
    breakdown: emptyBreakdown,
    formula: "Taxable Amount = Inclusive Amount / (1 + GST% / 100)",
    substitutedFormula: "",
    steps: [],
    explanation: msg,
  });

  if (!Number.isFinite(inclusiveAmount) || !Number.isFinite(gstRate)) {
    return errorResult("Please enter valid numbers for inclusive amount and GST rate.");
  }

  if (inclusiveAmount < 0) {
    return errorResult("Amount including GST cannot be negative.");
  }

  if (gstRate < 0) {
    return errorResult("GST rate percentage cannot be negative.");
  }

  if (gstRate > 100) {
    return errorResult("GST rate percentage cannot exceed 100%.");
  }

  const rateFactor = 1 + gstRate / 100;
  const taxableAmount = inclusiveAmount / rateFactor;
  const totalGSTAmount = inclusiveAmount - taxableAmount;
  const finalGrossAmount = inclusiveAmount;

  const breakdown = computeGSTBreakdown(totalGSTAmount, gstRate, taxType, currency);

  const formattedTaxable = formatGSTCurrency(taxableAmount, currency);
  const formattedRate = formatGSTRate(gstRate);
  const formattedGST = formatGSTCurrency(totalGSTAmount, currency);
  const formattedFinal = formatGSTCurrency(finalGrossAmount, currency);

  const steps: string[] = [
    `Step 1: Calculate original taxable amount: ${formattedFinal} ÷ (1 + ${formattedRate} ÷ 100) = ${formattedTaxable}`,
    `Step 2: Calculate embedded GST amount: ${formattedFinal} - ${formattedTaxable} = ${formattedGST}`,
  ];

  if (taxType === "intra-state") {
    steps.push(
      `Step 3: Intra-state tax split (50% CGST + 50% SGST):`,
      `  • CGST (${formatGSTRate(breakdown.cgstRate ?? 0)}): ${breakdown.formattedCgstAmount}`,
      `  • SGST (${formatGSTRate(breakdown.sgstRate ?? 0)}): ${breakdown.formattedSgstAmount}`
    );
  } else {
    steps.push(
      `Step 3: Inter-state tax (100% IGST):`,
      `  • IGST (${formatGSTRate(breakdown.igstRate ?? 0)}): ${breakdown.formattedIgstAmount}`
    );
  }

  let explanation = `Removing ${formattedRate} GST from a total inclusive price of ${formattedFinal} reveals an original taxable price of ${formattedTaxable} and ${formattedGST} in tax.`;
  if (taxType === "intra-state") {
    explanation += ` The tax comprises CGST of ${breakdown.formattedCgstAmount} and SGST of ${breakdown.formattedSgstAmount}.`;
  } else {
    explanation += ` The entire tax comprises IGST of ${breakdown.formattedIgstAmount}.`;
  }

  return {
    isValid: true,
    mode: "remove-gst",
    taxableAmount,
    gstRate,
    totalGSTAmount,
    finalGrossAmount,
    formattedTaxableAmount: formattedTaxable,
    formattedGSTRate: formattedRate,
    formattedTotalGSTAmount: formattedGST,
    formattedFinalGrossAmount: formattedFinal,
    breakdown,
    formula: "Taxable Amount = Inclusive Amount / (1 + GST% / 100)",
    substitutedFormula: `Taxable Amount = ${formattedFinal} / (1 + ${formattedRate} / 100) = ${formattedTaxable}`,
    steps,
    explanation,
  };
}
