/**
 * BMI Calculator Engine
 *
 * Implements standard adult Body Mass Index (BMI) calculations,
 * metric & imperial unit conversions, classification ranges,
 * healthy weight reference estimates, and input validation.
 *
 * Metric formula: BMI = weight (kg) / [height (m)]²
 * Imperial formula: BMI = [weight (lb) × 703] / [height (in)]²
 */

export type UnitSystem = "metric" | "imperial";

export type BMICategory = "underweight" | "healthy" | "overweight" | "obesity";

export interface HealthyWeightRange {
  min: number;
  max: number;
  unit: string;
  formatted: string;
}

export interface WeightDifference {
  amount: number;
  direction: "under" | "within" | "over";
  formatted: string;
}

export interface BMIResult {
  isValid: boolean;
  error?: string;
  bmi: number;
  formattedBmi: string;
  category: BMICategory;
  categoryLabel: string;
  categoryDescription: string;
  categoryColor: string;
  weightKg: number;
  heightCm: number;
  weightLb: number;
  heightTotalInches: number;
  heightFeet: number;
  heightRemainingInches: number;
  healthyWeightRange: HealthyWeightRange;
  weightDifference: WeightDifference;
  markerPercentage: number;
  formula: string;
  substitutedFormula: string;
  explanation: string;
}

// ---------------------------------------------------------------------------
// Conversion Constants & Utilities
// ---------------------------------------------------------------------------

export const KG_TO_LB = 2.20462262;
export const LB_TO_KG = 0.45359237;
export const INCH_TO_CM = 2.54;
export const CM_TO_INCH = 0.393700787;
export const IMPERIAL_BMI_FACTOR = 703;

export function roundTo(val: number, decimals: number = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function kgToLb(kg: number): number {
  return roundTo(kg * KG_TO_LB, 1);
}

export function lbToKg(lb: number): number {
  return roundTo(lb * LB_TO_KG, 1);
}

export function cmToTotalInches(cm: number): number {
  return roundTo(cm * CM_TO_INCH, 1);
}

export function totalInchesToCm(inches: number): number {
  return roundTo(inches * INCH_TO_CM, 1);
}

export function totalInchesToFeetAndInches(totalInches: number): {
  feet: number;
  inches: number;
} {
  const cleanInches = Math.max(0, totalInches);
  const feet = Math.floor(cleanInches / 12);
  const remainingInches = roundTo(cleanInches % 12, 1);
  return { feet, inches: remainingInches };
}

export function feetAndInchesToTotalInches(feet: number, inches: number): number {
  return (feet || 0) * 12 + (inches || 0);
}

// ---------------------------------------------------------------------------
// Category Definitions
// ---------------------------------------------------------------------------

export function getBMICategoryInfo(bmi: number): {
  category: BMICategory;
  label: string;
  description: string;
  color: string;
} {
  if (bmi < 18.5) {
    return {
      category: "underweight",
      label: "Underweight",
      description: "BMI is below the standard healthy reference range (< 18.5).",
      color: "#0284C7", // Sky/Blue
    };
  }
  if (bmi < 25.0) {
    return {
      category: "healthy",
      label: "Healthy weight",
      description: "BMI falls within the standard healthy reference range (18.5–24.9).",
      color: "#16A34A", // Green
    };
  }
  if (bmi < 30.0) {
    return {
      category: "overweight",
      label: "Overweight",
      description: "BMI is above the standard healthy reference range (25.0–29.9).",
      color: "#D97706", // Amber
    };
  }
  return {
    category: "obesity",
    label: "Obesity",
    description: "BMI is 30.0 or higher, falling into the obesity classification.",
    color: "#DC2626", // Red
  };
}

/**
 * Maps BMI value (from 12 to 42) to a 0-100% position on the horizontal gauge.
 */
export function calculateMarkerPercentage(bmi: number): number {
  const minBmi = 12;
  const maxBmi = 42;
  const clamped = Math.min(maxBmi, Math.max(minBmi, bmi));
  return roundTo(((clamped - minBmi) / (maxBmi - minBmi)) * 100, 1);
}

// ---------------------------------------------------------------------------
// Main BMI Calculation
// ---------------------------------------------------------------------------

export interface MetricInput {
  unit: "metric";
  weightKg: number;
  heightCm: number;
}

export interface ImperialInput {
  unit: "imperial";
  weightLb: number;
  heightFeet: number;
  heightInches: number;
}

export type CalculateBMIInput = MetricInput | ImperialInput;

export function calculateBMI(input: CalculateBMIInput): BMIResult {
  const isMetric = input.unit === "metric";

  let weightKg = 0;
  let heightCm = 0;
  let weightLb = 0;
  let heightTotalInches = 0;
  let heightFeet = 0;
  let heightRemainingInches = 0;

  if (isMetric) {
    weightKg = input.weightKg;
    heightCm = input.heightCm;
    weightLb = kgToLb(weightKg);
    heightTotalInches = cmToTotalInches(heightCm);
    const fi = totalInchesToFeetAndInches(heightTotalInches);
    heightFeet = fi.feet;
    heightRemainingInches = fi.inches;
  } else {
    weightLb = input.weightLb;
    heightFeet = input.heightFeet;
    heightRemainingInches = input.heightInches;
    heightTotalInches = feetAndInchesToTotalInches(heightFeet, heightRemainingInches);
    weightKg = lbToKg(weightLb);
    heightCm = totalInchesToCm(heightTotalInches);
  }

  // Validation
  const errorResult = (msg: string): BMIResult => ({
    isValid: false,
    error: msg,
    bmi: 0,
    formattedBmi: "0.0",
    category: "underweight",
    categoryLabel: "",
    categoryDescription: "",
    categoryColor: "#94A3B8",
    weightKg,
    heightCm,
    weightLb,
    heightTotalInches,
    heightFeet,
    heightRemainingInches,
    healthyWeightRange: { min: 0, max: 0, unit: isMetric ? "kg" : "lb", formatted: "" },
    weightDifference: { amount: 0, direction: "within", formatted: "" },
    markerPercentage: 0,
    formula: "",
    substitutedFormula: "",
    explanation: msg,
  });

  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm)) {
    return errorResult("Please enter valid positive numbers for height and weight.");
  }

  if (weightKg <= 0 || weightLb <= 0) {
    return errorResult("Weight must be greater than zero.");
  }

  if (heightCm <= 0 || heightTotalInches <= 0) {
    return errorResult("Height must be greater than zero.");
  }

  // Realistic bounds validation
  if (heightCm < 50 || heightCm > 280) {
    return errorResult("Please enter a realistic height between 50 cm (1 ft 8 in) and 280 cm (9 ft 2 in).");
  }

  if (weightKg < 10 || weightKg > 500) {
    return errorResult("Please enter a realistic weight between 10 kg (22 lb) and 500 kg (1,100 lb).");
  }

  // Standard Formula Execution
  let rawBmi = 0;
  let formulaStr = "";
  let substitutedFormulaStr = "";

  if (isMetric) {
    const heightM = heightCm / 100;
    rawBmi = weightKg / (heightM * heightM);
    formulaStr = "BMI = weight (kg) / [height (m)]²";
    substitutedFormulaStr = `BMI = ${weightKg} / (${roundTo(heightM, 2)})² = ${roundTo(rawBmi, 1)}`;
  } else {
    rawBmi = (weightLb * IMPERIAL_BMI_FACTOR) / (heightTotalInches * heightTotalInches);
    formulaStr = "BMI = [weight (lb) × 703] / [height (in)]²";
    substitutedFormulaStr = `BMI = (${weightLb} × 703) / (${roundTo(heightTotalInches, 1)})² = ${roundTo(rawBmi, 1)}`;
  }

  if (!Number.isFinite(rawBmi) || isNaN(rawBmi)) {
    return errorResult("Calculated BMI is not a valid finite number.");
  }

  const formattedBmi = rawBmi.toFixed(1);
  const categoryInfo = getBMICategoryInfo(rawBmi);
  const markerPercentage = calculateMarkerPercentage(rawBmi);

  // Healthy Weight Range Calculation for entered height (BMI 18.5 to 24.9)
  let minHealthy = 0;
  let maxHealthy = 0;

  if (isMetric) {
    const heightM = heightCm / 100;
    minHealthy = roundTo(18.5 * (heightM * heightM), 1);
    maxHealthy = roundTo(24.9 * (heightM * heightM), 1);
  } else {
    minHealthy = roundTo((18.5 * (heightTotalInches * heightTotalInches)) / IMPERIAL_BMI_FACTOR, 1);
    maxHealthy = roundTo((24.9 * (heightTotalInches * heightTotalInches)) / IMPERIAL_BMI_FACTOR, 1);
  }

  const activeWeight = isMetric ? weightKg : weightLb;
  const activeUnit = isMetric ? "kg" : "lb";

  let diffAmount = 0;
  let diffDirection: "under" | "within" | "over" = "within";
  let diffFormatted = "";

  if (activeWeight < minHealthy) {
    diffAmount = roundTo(minHealthy - activeWeight, 1);
    diffDirection = "under";
    diffFormatted = `${diffAmount} ${activeUnit} below healthy reference range`;
  } else if (activeWeight > maxHealthy) {
    diffAmount = roundTo(activeWeight - maxHealthy, 1);
    diffDirection = "over";
    diffFormatted = `${diffAmount} ${activeUnit} above healthy reference range`;
  } else {
    diffAmount = 0;
    diffDirection = "within";
    diffFormatted = "Within healthy reference range";
  }

  const heightDisplay = isMetric
    ? `${heightCm} cm`
    : `${heightFeet} ft ${heightRemainingInches} in (${roundTo(heightTotalInches, 1)} in)`;
  const weightDisplay = isMetric ? `${weightKg} kg` : `${weightLb} lb`;

  let explanation = `With a height of ${heightDisplay} and weight of ${weightDisplay}, your calculated BMI is ${formattedBmi}. `;
  if (categoryInfo.category === "healthy") {
    explanation += "This falls within the standard adult healthy weight reference category (18.5–24.9).";
  } else if (categoryInfo.category === "underweight") {
    explanation += `This is below the standard healthy weight category (< 18.5), representing ${diffFormatted}.`;
  } else if (categoryInfo.category === "overweight") {
    explanation += `This is above the standard healthy weight category (25.0–29.9), representing ${diffFormatted}.`;
  } else {
    explanation += `This is in the obesity category (≥ 30.0), representing ${diffFormatted}.`;
  }

  return {
    isValid: true,
    bmi: rawBmi,
    formattedBmi,
    category: categoryInfo.category,
    categoryLabel: categoryInfo.label,
    categoryDescription: categoryInfo.description,
    categoryColor: categoryInfo.color,
    weightKg,
    heightCm,
    weightLb,
    heightTotalInches,
    heightFeet,
    heightRemainingInches,
    healthyWeightRange: {
      min: minHealthy,
      max: maxHealthy,
      unit: activeUnit,
      formatted: `${minHealthy} – ${maxHealthy} ${activeUnit}`,
    },
    weightDifference: {
      amount: diffAmount,
      direction: diffDirection,
      formatted: diffFormatted,
    },
    markerPercentage,
    formula: formulaStr,
    substitutedFormula: substitutedFormulaStr,
    explanation,
  };
}
