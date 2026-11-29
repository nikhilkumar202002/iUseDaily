/**
 * Percentage Calculator Engine
 *
 * Provides typed, pure calculation functions for all 5 percentage modes:
 * Mode 1: Percentage of a number (What is X% of Y?)
 * Mode 2: Percentage of one number to another (X is what % of Y?)
 * Mode 3: Percentage increase (What is the % increase from X to Y?)
 * Mode 4: Percentage decrease (What is the % decrease from X to Y?)
 * Mode 5: Reverse percentage (Find original value before X% increase/decrease)
 */

export type PercentageMode =
  | "percentage-of"
  | "what-percentage"
  | "percentage-increase"
  | "percentage-decrease"
  | "reverse-percentage";

export type ReverseChangeType = "increase" | "decrease";

export interface CalculationResult {
  isValid: boolean;
  rawResult?: number;
  formattedResult?: string;
  error?: string;
  warning?: string;
  formula: string;
  substitutedFormula: string;
  steps: string[];
  explanation: string;
  isNegative?: boolean;
  isContradictory?: boolean; // E.g., decrease mode resulted in an increase
  details?: Record<string, string | number>;
}

// ---------------------------------------------------------------------------
// Precision and Formatting Helpers
// ---------------------------------------------------------------------------

/**
 * Eliminates JavaScript IEEE 754 floating point artifacts like 0.30000000000000004
 */
export function cleanFloat(num: number, maxDecimals: number = 12): number {
  if (!Number.isFinite(num)) return 0;
  return Number(Math.round(Number(num + "e" + maxDecimals)) + "e-" + maxDecimals);
}

/**
 * Formats a number with locale-aware thousands separators and user-selected decimal precision.
 */
export function formatNumber(
  num: number,
  precision: number = 2,
  options?: { preserveTrailingZeros?: boolean }
): string {
  if (!Number.isFinite(num)) return "0";

  const clean = cleanFloat(num, 10);
  const preserveZeros = options?.preserveTrailingZeros ?? false;

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: preserveZeros ? precision : 0,
    maximumFractionDigits: precision,
  }).format(clean);
}

// ---------------------------------------------------------------------------
// Mode 1: Percentage of a Number (What is X% of Y?)
// ---------------------------------------------------------------------------

export interface PercentageOfOptions {
  percentage: number;
  number: number;
  precision?: number;
}

export function calculatePercentageOf(
  options: PercentageOfOptions
): CalculationResult {
  const { percentage, number, precision = 2 } = options;

  if (!Number.isFinite(percentage) || !Number.isFinite(number)) {
    return {
      isValid: false,
      error: "Please enter valid numbers for both percentage and base value.",
      formula: "Result = (X / 100) × Y",
      substitutedFormula: "Result = (? / 100) × ?",
      steps: [],
      explanation: "Unable to calculate with missing or non-finite inputs.",
    };
  }

  const decimalRate = percentage / 100;
  const rawResult = cleanFloat(decimalRate * number);
  const formattedResult = formatNumber(rawResult, precision);

  const formattedPct = formatNumber(percentage, 4);
  const formattedNum = formatNumber(number, 4);
  const formattedRate = formatNumber(decimalRate, 6);

  const steps = [
    `Step 1: Convert the percentage into a decimal by dividing by 100: ${formattedPct}% ÷ 100 = ${formattedRate}`,
    `Step 2: Multiply the decimal rate by the base number: ${formattedRate} × ${formattedNum} = ${formattedResult}`,
  ];

  let explanation = `${formattedPct}% of ${formattedNum} is ${formattedResult}.`;
  if (percentage === 0 || number === 0) {
    explanation += " Any percentage of zero or zero percent of any number equals zero.";
  } else if (number !== percentage) {
    // Note reciprocal property: X% of Y = Y% of X
    explanation += ` Mathematically, this is identical to ${formattedNum}% of ${formattedPct} = ${formattedResult}.`;
  }

  return {
    isValid: true,
    rawResult,
    formattedResult,
    formula: "Result = (X / 100) × Y",
    substitutedFormula: `Result = (${formattedPct} / 100) × ${formattedNum}`,
    steps,
    explanation,
    isNegative: rawResult < 0,
    details: {
      "Percentage (X)": `${formattedPct}%`,
      "Base Number (Y)": formattedNum,
      "Decimal Equivalent": formattedRate,
      "Calculated Result": formattedResult,
    },
  };
}

// ---------------------------------------------------------------------------
// Mode 2: What Percentage One Number is of Another (X is what % of Y?)
// ---------------------------------------------------------------------------

export interface WhatPercentageOptions {
  part: number;
  whole: number;
  precision?: number;
}

export function calculateWhatPercentage(
  options: WhatPercentageOptions
): CalculationResult {
  const { part, whole, precision = 2 } = options;

  if (!Number.isFinite(part) || !Number.isFinite(whole)) {
    return {
      isValid: false,
      error: "Please enter valid numbers for both part and whole.",
      formula: "Percentage = (X / Y) × 100",
      substitutedFormula: "Percentage = (? / ?) × 100",
      steps: [],
      explanation: "Unable to calculate with missing or non-finite inputs.",
    };
  }

  if (whole === 0) {
    return {
      isValid: false,
      error: "The whole (Y) cannot be zero because division by zero is undefined.",
      formula: "Percentage = (X / Y) × 100",
      substitutedFormula: `Percentage = (${formatNumber(part, 4)} / 0) × 100`,
      steps: [
        "Division by zero is undefined in mathematics.",
        "To calculate a percentage of a total, the total must be non-zero.",
      ],
      explanation:
        "Division by zero is mathematically impossible. A percentage represents a fraction of a non-zero whole.",
    };
  }

  const ratio = part / whole;
  const rawResult = cleanFloat(ratio * 100);
  const formattedResult = formatNumber(rawResult, precision);

  const formattedPart = formatNumber(part, 4);
  const formattedWhole = formatNumber(whole, 4);
  const formattedRatio = formatNumber(ratio, 6);

  const steps = [
    `Step 1: Divide the part (X) by the whole (Y) to find the decimal ratio: ${formattedPart} ÷ ${formattedWhole} = ${formattedRatio}`,
    `Step 2: Multiply the decimal ratio by 100 to convert to a percentage: ${formattedRatio} × 100 = ${formattedResult}%`,
  ];

  let explanation = `${formattedPart} is ${formattedResult}% of ${formattedWhole}.`;
  if (Math.abs(part) > Math.abs(whole)) {
    explanation += ` Because the part is larger than the whole, the result is greater than 100%.`;
  }

  return {
    isValid: true,
    rawResult,
    formattedResult: `${formattedResult}%`,
    formula: "Percentage = (X / Y) × 100",
    substitutedFormula: `Percentage = (${formattedPart} / ${formattedWhole}) × 100`,
    steps,
    explanation,
    isNegative: rawResult < 0,
    details: {
      "Part (X)": formattedPart,
      "Whole (Y)": formattedWhole,
      "Decimal Ratio": formattedRatio,
      "Calculated Percentage": `${formattedResult}%`,
    },
  };
}

// ---------------------------------------------------------------------------
// Mode 3: Percentage Increase (From X to Y)
// ---------------------------------------------------------------------------

export interface PercentageIncreaseOptions {
  original: number;
  newVal: number;
  precision?: number;
}

export function calculatePercentageIncrease(
  options: PercentageIncreaseOptions
): CalculationResult {
  const { original, newVal, precision = 2 } = options;

  if (!Number.isFinite(original) || !Number.isFinite(newVal)) {
    return {
      isValid: false,
      error: "Please enter valid numbers for both original and new values.",
      formula: "Percentage Increase = ((Y - X) / |X|) × 100",
      substitutedFormula: "Percentage Increase = ((? - ?) / |?|) × 100",
      steps: [],
      explanation: "Unable to calculate with missing or non-finite inputs.",
    };
  }

  if (original === 0) {
    const absDiff = newVal - original;
    return {
      isValid: false,
      error:
        "The original value (X) cannot be zero. Calculating percentage change from zero requires division by zero.",
      formula: "Percentage Increase = ((Y - X) / |X|) × 100",
      substitutedFormula: `Percentage Increase = ((${formatNumber(newVal, 4)} - 0) / |0|) × 100`,
      steps: [
        `The absolute difference is ${formatNumber(newVal, 4)} - 0 = ${formatNumber(absDiff, 4)}.`,
        "However, percentage change is relative to the starting value (|X| = 0), which makes the percentage undefined (division by zero).",
      ],
      explanation:
        "Cannot compute relative percentage increase from an original value of 0. While the absolute change is known, dividing by zero is undefined.",
    };
  }

  const difference = cleanFloat(newVal - original);
  const ratio = difference / Math.abs(original);
  const rawResult = cleanFloat(ratio * 100);
  const formattedResult = formatNumber(rawResult, precision);

  const formattedOrig = formatNumber(original, 4);
  const formattedNew = formatNumber(newVal, 4);
  const formattedDiff = formatNumber(difference, 4);
  const formattedAbsOrig = formatNumber(Math.abs(original), 4);

  const isContradictory = newVal < original;

  const steps = [
    `Step 1: Calculate the absolute difference (New - Original): ${formattedNew} - ${formattedOrig} = ${formattedDiff}`,
    `Step 2: Divide the difference by the absolute value of the original value: ${formattedDiff} ÷ ${formattedAbsOrig} = ${formatNumber(ratio, 6)}`,
    `Step 3: Multiply by 100 to convert to a percentage: ${formatNumber(ratio, 6)} × 100 = ${formattedResult}%`,
  ];

  let explanation: string;
  let warning: string | undefined;

  if (newVal > original) {
    explanation = `Going from ${formattedOrig} to ${formattedNew} is an increase of ${formattedResult}% (an absolute gain of +${formattedDiff}).`;
  } else if (newVal === original) {
    explanation = `The value remained unchanged at ${formattedOrig}, resulting in a 0% change.`;
  } else {
    const positiveDecrease = formatNumber(Math.abs(rawResult), precision);
    explanation = `Going from ${formattedOrig} to ${formattedNew} is actually a decrease of ${positiveDecrease}%, or an increase of ${formattedResult}%.`;
    warning = `Note: The new value is smaller than the original value, which represents a ${positiveDecrease}% decrease rather than an increase.`;
  }

  return {
    isValid: true,
    rawResult,
    formattedResult: `${formattedResult}%`,
    warning,
    isContradictory,
    formula: "Percentage Increase = ((Y - X) / |X|) × 100",
    substitutedFormula: `Percentage Increase = ((${formattedNew} - ${formattedOrig}) / |${formattedOrig}|) × 100`,
    steps,
    explanation,
    isNegative: rawResult < 0,
    details: {
      "Original Value (X)": formattedOrig,
      "New Value (Y)": formattedNew,
      "Absolute Change": `${difference >= 0 ? "+" : ""}${formattedDiff}`,
      "Calculated Change": `${formattedResult}%`,
    },
  };
}

// ---------------------------------------------------------------------------
// Mode 4: Percentage Decrease (From X to Y)
// ---------------------------------------------------------------------------

export interface PercentageDecreaseOptions {
  original: number;
  newVal: number;
  precision?: number;
}

export function calculatePercentageDecrease(
  options: PercentageDecreaseOptions
): CalculationResult {
  const { original, newVal, precision = 2 } = options;

  if (!Number.isFinite(original) || !Number.isFinite(newVal)) {
    return {
      isValid: false,
      error: "Please enter valid numbers for both original and new values.",
      formula: "Percentage Decrease = ((X - Y) / |X|) × 100",
      substitutedFormula: "Percentage Decrease = ((? - ?) / |?|) × 100",
      steps: [],
      explanation: "Unable to calculate with missing or non-finite inputs.",
    };
  }

  if (original === 0) {
    return {
      isValid: false,
      error:
        "The original value (X) cannot be zero. Calculating percentage change from zero requires division by zero.",
      formula: "Percentage Decrease = ((X - Y) / |X|) × 100",
      substitutedFormula: `Percentage Decrease = ((0 - ${formatNumber(newVal, 4)}) / |0|) × 100`,
      steps: [
        "Percentage decrease measures change relative to the initial value.",
        "Because the initial value is 0, dividing by 0 is undefined in mathematics.",
      ],
      explanation:
        "Cannot calculate a percentage decrease from an original value of 0 due to division by zero.",
    };
  }

  const difference = cleanFloat(original - newVal);
  const ratio = difference / Math.abs(original);
  const rawResult = cleanFloat(ratio * 100);
  const formattedResult = formatNumber(rawResult, precision);

  const formattedOrig = formatNumber(original, 4);
  const formattedNew = formatNumber(newVal, 4);
  const formattedDiff = formatNumber(difference, 4);
  const formattedAbsOrig = formatNumber(Math.abs(original), 4);

  const isContradictory = newVal > original;

  const steps = [
    `Step 1: Calculate the decrease amount (Original - New): ${formattedOrig} - ${formattedNew} = ${formattedDiff}`,
    `Step 2: Divide the decrease by the absolute value of the original: ${formattedDiff} ÷ ${formattedAbsOrig} = ${formatNumber(ratio, 6)}`,
    `Step 3: Multiply by 100 to convert to a percentage: ${formatNumber(ratio, 6)} × 100 = ${formattedResult}%`,
  ];

  let explanation: string;
  let warning: string | undefined;

  if (newVal < original) {
    explanation = `Going from ${formattedOrig} to ${formattedNew} is a decrease of ${formattedResult}% (an absolute drop of -${formattedDiff}).`;
  } else if (newVal === original) {
    explanation = `The value remained unchanged at ${formattedOrig}, resulting in a 0% decrease.`;
  } else {
    const positiveIncrease = formatNumber(Math.abs(rawResult), precision);
    explanation = `Going from ${formattedOrig} to ${formattedNew} is actually an increase of ${positiveIncrease}%, expressed as a decrease of ${formattedResult}%.`;
    warning = `Note: The new value is greater than the original value, which represents an increase of ${positiveIncrease}% rather than a decrease.`;
  }

  return {
    isValid: true,
    rawResult,
    formattedResult: `${formattedResult}%`,
    warning,
    isContradictory,
    formula: "Percentage Decrease = ((X - Y) / |X|) × 100",
    substitutedFormula: `Percentage Decrease = ((${formattedOrig} - ${formattedNew}) / |${formattedOrig}|) × 100`,
    steps,
    explanation,
    isNegative: rawResult < 0,
    details: {
      "Original Value (X)": formattedOrig,
      "New Value (Y)": formattedNew,
      "Decrease Amount": formattedDiff,
      "Calculated Decrease": `${formattedResult}%`,
    },
  };
}

// ---------------------------------------------------------------------------
// Mode 5: Reverse Percentage (Find Original Value Before Change)
// ---------------------------------------------------------------------------

export interface ReversePercentageOptions {
  finalValue: number;
  percentageChange: number;
  changeType: ReverseChangeType;
  precision?: number;
}

export function calculateReversePercentage(
  options: ReversePercentageOptions
): CalculationResult {
  const { finalValue, percentageChange, changeType, precision = 2 } = options;

  if (!Number.isFinite(finalValue) || !Number.isFinite(percentageChange)) {
    return {
      isValid: false,
      error: "Please enter valid numbers for both final value and percentage change.",
      formula:
        changeType === "increase"
          ? "Original = Y / (1 + X / 100)"
          : "Original = Y / (1 - X / 100)",
      substitutedFormula: "Original = ? / (1 ± ? / 100)",
      steps: [],
      explanation: "Unable to calculate with missing or non-finite inputs.",
    };
  }

  const rate = percentageChange / 100;
  const multiplier = changeType === "increase" ? 1 + rate : 1 - rate;

  const formattedFinal = formatNumber(finalValue, 4);
  const formattedPct = formatNumber(percentageChange, 4);
  const formattedRate = formatNumber(rate, 6);
  const formattedMult = formatNumber(multiplier, 6);

  const formulaStr =
    changeType === "increase"
      ? "Original = Y / (1 + X / 100)"
      : "Original = Y / (1 - X / 100)";

  const substitutedStr =
    changeType === "increase"
      ? `Original = ${formattedFinal} / (1 + ${formattedPct} / 100)`
      : `Original = ${formattedFinal} / (1 - ${formattedPct} / 100)`;

  // Denominator validation
  if (Math.abs(multiplier) < 1e-9) {
    const errorMsg =
      changeType === "decrease" && Math.abs(percentageChange - 100) < 1e-9
        ? "A 100% decrease reduces any starting value to 0. It is impossible to determine the original value from a non-zero final value (division by zero)."
        : "The percentage change creates a multiplier of zero, which results in division by zero.";

    return {
      isValid: false,
      error: errorMsg,
      formula: formulaStr,
      substitutedFormula: substitutedStr,
      steps: [
        `Step 1: Decimal rate: ${formattedPct}% ÷ 100 = ${formattedRate}`,
        `Step 2: Multiplier (1 ${changeType === "increase" ? "+" : "-"} ${formattedRate}) = 0`,
        "Step 3: Division by zero is undefined.",
      ],
      explanation: errorMsg,
    };
  }

  if (changeType === "decrease" && percentageChange > 100) {
    return {
      isValid: false,
      error:
        "A decrease of greater than 100% yields a negative multiplier (1 - X/100 < 0), meaning an original positive number would have been reduced past zero.",
      formula: formulaStr,
      substitutedFormula: substitutedStr,
      steps: [
        `Step 1: Decimal rate: ${formattedPct}% ÷ 100 = ${formattedRate}`,
        `Step 2: Multiplier (1 - ${formattedRate}) = ${formattedMult} (negative)`,
      ],
      explanation:
        "Decreasing a quantity by more than 100% is physically or mathematically invalid for standard quantities because reducing by 100% already eliminates the entire initial value.",
    };
  }

  const rawResult = cleanFloat(finalValue / multiplier);
  const formattedResult = formatNumber(rawResult, precision);

  const steps = [
    `Step 1: Convert the percentage change to a decimal rate: ${formattedPct}% ÷ 100 = ${formattedRate}`,
    `Step 2: Calculate the multiplier (1 ${changeType === "increase" ? "+" : "-"} ${formattedRate}): 1 ${changeType === "increase" ? "+" : "-"} ${formattedRate} = ${formattedMult}`,
    `Step 3: Divide the final value by the multiplier: ${formattedFinal} ÷ ${formattedMult} = ${formattedResult}`,
  ];

  const diff = cleanFloat(finalValue - rawResult);
  const formattedDiff = formatNumber(Math.abs(diff), precision);

  const verificationFormula =
    changeType === "increase"
      ? `${formattedResult} + (${formattedPct}% of ${formattedResult}) = ${formattedFinal}`
      : `${formattedResult} - (${formattedPct}% of ${formattedResult}) = ${formattedFinal}`;

  const explanation = `If an original value of ${formattedResult} is ${changeType}d by ${formattedPct}%, the final value becomes ${formattedFinal} (a difference of ${formattedDiff}). Verification: ${verificationFormula}.`;

  return {
    isValid: true,
    rawResult,
    formattedResult,
    formula: formulaStr,
    substitutedFormula: substitutedStr,
    steps,
    explanation,
    isNegative: rawResult < 0,
    details: {
      "Final Value (Y)": formattedFinal,
      "Percentage Change (X)": `${formattedPct}% (${changeType})`,
      "Growth/Decay Multiplier": formattedMult,
      "Original Starting Value": formattedResult,
    },
  };
}
