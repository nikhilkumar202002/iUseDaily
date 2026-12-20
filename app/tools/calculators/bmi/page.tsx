"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useCallback } from "react";
import {
  Scale,
  Activity,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Info,
  AlertCircle,
  CheckCircle2,
  Sliders,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  calculateBMI,
  kgToLb,
  lbToKg,
  cmToTotalInches,
  totalInchesToCm,
  totalInchesToFeetAndInches,
  feetAndInchesToTotalInches,
  type UnitSystem,
  type BMIResult,
} from "@/src/components/tools/processors/calculators/bmi";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const bmiCalculatorMetadata: ToolMetadata = {
  id: "bmi",
  name: "BMI Calculator",
  description:
    "Free online Body Mass Index (BMI) calculator. Compute your adult BMI using metric (kg/cm) or imperial (lb/ft/in) units with an interactive visual range indicator and healthy reference weight estimates.",
  category: "Calculators",
  categoryHref: "/tools?category=Calculators",
  icon: Scale,
  badge: "Free",
  privacyNote:
    "Your measurements are calculated locally in your browser. They are not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Choose unit system",
      description:
        "Select Metric (kg, cm) or Imperial (lb, ft, in). You can switch between units at any time with automatic value conversion.",
    },
    {
      step: 2,
      title: "Enter your height & weight",
      description:
        "Input your measurements or use the quick one-click profile presets. Values update the BMI score instantly.",
    },
    {
      step: 3,
      title: "Review visual indicator & healthy range",
      description:
        "View your exact BMI score, visual position on the WHO classification scale, and estimated healthy weight range for your height.",
    },
  ],
  features: [
    {
      title: "Metric & Imperial Support",
      description:
        "Seamlessly switch between kilograms/centimeters and pounds/feet/inches without losing your entered measurements.",
      icon: Sliders,
    },
    {
      title: "Visual BMI Gauge",
      description:
        "Interactive horizontal range bar displaying standard WHO categories (Underweight, Healthy, Overweight, Obesity).",
      icon: Activity,
    },
    {
      title: "Healthy Weight Reference Range",
      description:
        "Calculates the estimated healthy adult weight range corresponding to BMI 18.5–24.9 for your specific height.",
      icon: BookOpen,
    },
    {
      title: "Browser-Based Processing",
      description:
        "Calculations execute entirely inside your browser memory. No height, weight, or personal measurements are ever transmitted.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "What is Body Mass Index (BMI)?",
      answer:
        "Body Mass Index (BMI) is a simple numerical calculation derived from a person's mass (weight) and height. The formula is weight divided by height squared: kg/m² for metric or (lb × 703)/in² for imperial.",
    },
    {
      question: "What are the standard adult BMI categories?",
      answer:
        "According to the World Health Organization (WHO) and CDC: Below 18.5 is Underweight; 18.5 to 24.9 is Healthy Weight; 25.0 to 29.9 is Overweight; 30.0 and above is categorized as Obesity.",
    },
    {
      question: "Why is BMI considered a screening tool rather than a diagnostic measure?",
      answer:
        "BMI does not measure body fat directly or differentiate between muscle mass, bone density, water, and fat tissue. An athlete with high muscle mass may have a high BMI while having low body fat, while an older individual may have lower muscle mass with higher body fat.",
    },
    {
      question: "How is the healthy weight range calculated?",
      answer:
        "The healthy weight reference range represents the minimum and maximum body weights that yield a BMI between 18.5 and 24.9 for your entered height. For example, for someone 175 cm tall, the healthy weight reference is 56.7 kg to 76.3 kg.",
    },
    {
      question: "Are these categories valid for children or teenagers?",
      answer:
        "No. Adult BMI categories apply to individuals aged 20 and older. For children and teens (ages 2–19), BMI must be interpreted using age-and-sex-specific growth percentiles.",
    },
    { question: "Will a pounds-and-inches entry give the same result as metric?", answer: "Equivalent height and weight give the same BMI apart from rounding. Select the units that match your measurements." },
    { question: "Why might a muscular person have a higher BMI?", answer: "BMI uses height and weight only, so it does not distinguish muscle from body fat." },
    { question: "Does the calculator directly measure body fat?", answer: "No. It calculates a ratio from the height and weight you enter." },
    { question: "What should I check if the result looks implausible?", answer: "Check the height and weight units and whether the values were entered in the intended fields." },
    { question: "Why can two people with the same BMI have different health profiles?", answer: "BMI alone does not describe body composition, medical history or other health measures." },
  ],
};

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function BMICalculatorPage() {
  // Unit System
  const [unit, setUnit] = useState<UnitSystem>("metric");

  // Metric states
  const [weightKg, setWeightKg] = useState<string>("70");
  const [heightCm, setHeightCm] = useState<string>("175");

  // Imperial states
  const [weightLb, setWeightLb] = useState<string>("154");
  const [heightFeet, setHeightFeet] = useState<string>("5");
  const [heightInches, setHeightInches] = useState<string>("9");

  // Expandable section state
  const [showHealthyRangeDetails, setShowHealthyRangeDetails] = useState<boolean>(true);

  // Copy status
  const [copiedBmi, setCopiedBmi] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // Unit Switching with Accurate Value Conversion
  // ---------------------------------------------------------------------------
  const handleUnitChange = useCallback(
    (newUnit: UnitSystem) => {
      if (newUnit === unit) return;

      if (newUnit === "imperial") {
        // Metric -> Imperial
        const kg = parseFloat(weightKg);
        const cm = parseFloat(heightCm);
        if (Number.isFinite(kg) && kg > 0) {
          setWeightLb(kgToLb(kg).toString());
        }
        if (Number.isFinite(cm) && cm > 0) {
          const totalIn = cmToTotalInches(cm);
          const { feet, inches } = totalInchesToFeetAndInches(totalIn);
          setHeightFeet(feet.toString());
          setHeightInches(inches.toString());
        }
      } else {
        // Imperial -> Metric
        const lb = parseFloat(weightLb);
        const ft = parseFloat(heightFeet) || 0;
        const inc = parseFloat(heightInches) || 0;
        if (Number.isFinite(lb) && lb > 0) {
          setWeightKg(lbToKg(lb).toString());
        }
        const totalIn = feetAndInchesToTotalInches(ft, inc);
        if (totalIn > 0) {
          setHeightCm(totalInchesToCm(totalIn).toString());
        }
      }

      setUnit(newUnit);
    },
    [unit, weightKg, heightCm, weightLb, heightFeet, heightInches]
  );

  // ---------------------------------------------------------------------------
  // Calculations
  // ---------------------------------------------------------------------------
  const bmiResultObservation = useMemo(() => measureToolResult(() => {
    if (unit === "metric") {
      const w = parseFloat(weightKg);
      const h = parseFloat(heightCm);
      return calculateBMI({
        unit: "metric",
        weightKg: w,
        heightCm: h,
      });
    } else {
      const w = parseFloat(weightLb);
      const ft = parseFloat(heightFeet);
      const inc = parseFloat(heightInches) || 0;
      return calculateBMI({
        unit: "imperial",
        weightLb: w,
        heightFeet: ft,
        heightInches: inc,
      });
    }
  }), [unit, weightKg, heightCm, weightLb, heightFeet, heightInches]);
  const bmiResult: BMIResult = bmiResultObservation.value;
  useToolResult("calculate", bmiResultObservation, bmiResult.isValid ? "complete" : "invalid_input");

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  const handleReset = useCallback(() => {
    if (unit === "metric") {
      setWeightKg("");
      setHeightCm("");
    } else {
      setWeightLb("");
      setHeightFeet("");
      setHeightInches("");
    }
  }, [unit]);

  const handleApplyPreset = useCallback(
    (profile: { metricWeight: number; metricHeight: number }) => {
      if (unit === "metric") {
        setWeightKg(profile.metricWeight.toString());
        setHeightCm(profile.metricHeight.toString());
      } else {
        const lb = kgToLb(profile.metricWeight);
        const totalIn = cmToTotalInches(profile.metricHeight);
        const { feet, inches } = totalInchesToFeetAndInches(totalIn);
        setWeightLb(lb.toString());
        setHeightFeet(feet.toString());
        setHeightInches(inches.toString());
      }
    },
    [unit]
  );

  const copyBmiResult = useCallback(async () => {
    if (!bmiResult.isValid) return;
    try {
      await copyToolText(
        `BMI: ${bmiResult.formattedBmi} (${bmiResult.categoryLabel})`
      );
      setCopiedBmi(true);
      setTimeout(() => setCopiedBmi(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [bmiResult]);

  const copyDetailedCalculation = useCallback(async () => {
    if (!bmiResult.isValid) return;
    try {
      const heightStr =
        unit === "metric"
          ? `${bmiResult.heightCm} cm`
          : `${bmiResult.heightFeet} ft ${bmiResult.heightRemainingInches} in`;
      const weightStr =
        unit === "metric"
          ? `${bmiResult.weightKg} kg`
          : `${bmiResult.weightLb} lb`;

      const summary = [
        "--- iUseDaily BMI Calculator Report ---",
        `BMI Value: ${bmiResult.formattedBmi}`,
        `Classification: ${bmiResult.categoryLabel}`,
        `Height Used: ${heightStr}`,
        `Weight Used: ${weightStr}`,
        `Formula: ${bmiResult.substitutedFormula}`,
        "",
        `Healthy Reference Weight Range: ${bmiResult.healthyWeightRange.formatted}`,
        `Comparison to Range: ${bmiResult.weightDifference.formatted}`,
        "",
        `Explanation: ${bmiResult.explanation}`,
        "",
        "Disclaimer: BMI is a general screening guide, not a medical diagnosis.",
      ].join("\n");

      await copyToolText(summary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [bmiResult, unit]);

  // ---------------------------------------------------------------------------
  // Sidebar Content
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="BMI Categories & Tools">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Sample Profile Presets */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Sample Profiles</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {[
              {
                name: "Average Adult",
                desc: "70 kg / 175 cm (154 lb, 5'9\")",
                metricWeight: 70,
                metricHeight: 175,
              },
              {
                name: "Petite Adult",
                desc: "52 kg / 160 cm (115 lb, 5'3\")",
                metricWeight: 52,
                metricHeight: 160,
              },
              {
                name: "Tall Adult",
                desc: "82 kg / 188 cm (181 lb, 6'2\")",
                metricWeight: 82,
                metricHeight: 188,
              },
              {
                name: "Athletic Build",
                desc: "88 kg / 180 cm (194 lb, 5'11\")",
                metricWeight: 88,
                metricHeight: 180,
              },
            ].map((prof, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(prof)}
                className="flex flex-col items-start gap-0.5 rounded-xl border border-border/70 bg-card p-2.5 text-left transition-all hover:border-primary/50 hover:bg-muted/40"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-semibold text-foreground">{prof.name}</span>
                  <span className="text-[10px] text-muted-foreground">Load</span>
                </div>
                <span className="text-[11px] text-muted-foreground">{prof.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* WHO Classification Table */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            WHO Classification Scale
          </span>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between text-sky-700 dark:text-sky-400">
              <span>Underweight</span>
              <span className="font-mono font-medium">&lt; 18.5</span>
            </div>
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
              <span>Healthy Weight</span>
              <span className="font-mono">18.5 – 24.9</span>
            </div>
            <div className="flex items-center justify-between text-amber-700 dark:text-amber-400">
              <span>Overweight</span>
              <span className="font-mono font-medium">25.0 – 29.9</span>
            </div>
            <div className="flex items-center justify-between text-rose-700 dark:text-rose-400">
              <span>Obesity</span>
              <span className="font-mono font-medium">&ge; 30.0</span>
            </div>
          </div>
        </div>

        {/* Formulas Reference */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground text-[11px]">
            Mathematical Formulas
          </span>
          <div className="space-y-1.5 font-mono text-[10px] text-muted-foreground">
            <div>
              <span className="block font-sans font-medium text-foreground">Metric:</span>
              <span>BMI = kg / m²</span>
            </div>
            <div>
              <span className="block font-sans font-medium text-foreground">Imperial:</span>
              <span>BMI = (lb × 703) / in²</span>
            </div>
          </div>
        </div>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="flex flex-col gap-6">
      {/* ── Inputs Card ───────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        {/* Header: Unit Toggle & Reset */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-primary/10 p-1.5 text-primary-text">
              <Scale className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">
              Calculate Your Body Mass Index
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Unit Segmented Control */}
            <div className="grid grid-cols-2 rounded-xl border border-border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => handleUnitChange("metric")}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                  unit === "metric"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Metric (kg, cm)
              </button>
              <button
                type="button"
                onClick={() => handleUnitChange("imperial")}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                  unit === "imperial"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Imperial (lb, ft)
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              title="Reset inputs"
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* ── Metric Inputs ── */}
        {unit === "metric" && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Height (cm) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Height</span>
                <span className="text-[11px] font-normal text-muted-foreground">Centimeters (cm)</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="e.g. 175"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-10 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  cm
                </span>
              </div>
              {/* Quick Height Presets */}
              <div className="flex flex-wrap gap-1 pt-1">
                {[155, 160, 165, 170, 175, 180, 185].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHeightCm(h.toString())}
                    className="rounded-md border border-border/80 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {h} cm
                  </button>
                ))}
              </div>
            </div>

            {/* Weight (kg) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Weight</span>
                <span className="text-[11px] font-normal text-muted-foreground">Kilograms (kg)</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="e.g. 70"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-10 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  kg
                </span>
              </div>
              {/* Quick Weight Presets */}
              <div className="flex flex-wrap gap-1 pt-1">
                {[50, 60, 65, 70, 75, 80, 85, 90].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeightKg(w.toString())}
                    className="rounded-md border border-border/80 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {w} kg
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Imperial Inputs ── */}
        {unit === "imperial" && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Height (feet + inches) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Height</span>
                <span className="text-[11px] font-normal text-muted-foreground">Feet & Inches</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={heightFeet}
                    onChange={(e) => setHeightFeet(e.target.value)}
                    placeholder="Feet"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-8 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                    ft
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max="11.9"
                    value={heightInches}
                    onChange={(e) => setHeightInches(e.target.value)}
                    placeholder="Inches"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-8 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                    in
                  </span>
                </div>
              </div>
              {/* Quick Imperial Height Presets */}
              <div className="flex flex-wrap gap-1 pt-1">
                {[
                  { ft: 5, inc: 4, l: "5'4\"" },
                  { ft: 5, inc: 7, l: "5'7\"" },
                  { ft: 5, inc: 9, l: "5'9\"" },
                  { ft: 5, inc: 11, l: "5'11\"" },
                  { ft: 6, inc: 1, l: "6'1\"" },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setHeightFeet(item.ft.toString());
                      setHeightInches(item.inc.toString());
                    }}
                    className="rounded-md border border-border/80 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {item.l}
                  </button>
                ))}
              </div>
            </div>

            {/* Weight (lb) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Weight</span>
                <span className="text-[11px] font-normal text-muted-foreground">Pounds (lb)</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  value={weightLb}
                  onChange={(e) => setWeightLb(e.target.value)}
                  placeholder="e.g. 154"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-10 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  lb
                </span>
              </div>
              {/* Quick Weight Presets */}
              <div className="flex flex-wrap gap-1 pt-1">
                {[120, 140, 150, 160, 175, 190, 200, 220].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeightLb(w.toString())}
                    className="rounded-md border border-border/80 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {w} lb
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── BMI Result Presentation ───────────────────────────────────────── */}
      {bmiResult.isValid ? (
        <div className="space-y-6">
          {/* Main Result Card */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Your Body Mass Index (BMI)
                </span>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                    {bmiResult.formattedBmi}
                  </span>
                  <span
                    className="rounded-full border bg-card px-3 py-1 text-xs font-bold text-foreground shadow-xs"
                    style={{ borderColor: bmiResult.categoryColor }}
                  >
                    {bmiResult.categoryLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground font-mono">
                  {bmiResult.substitutedFormula}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyBmiResult}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                >
                  {copiedBmi ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy BMI</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={copyDetailedCalculation}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span className="text-primary">Copied Summary!</span>
                    </>
                  ) : (
                    <>
                      <Activity className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Copy Report</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ── Visual Horizontal Range Indicator ── */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>BMI Scale Indicator</span>
                <span className="font-semibold text-foreground">
                  Status: {bmiResult.categoryLabel}
                </span>
              </div>

              {/* Range Bar Container */}
              <div className="relative pt-6 pb-2">
                {/* Pointer Marker */}
                <div
                  className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300"
                  style={{ left: `${bmiResult.markerPercentage}%` }}
                >
                  <span
                    className="rounded-md border bg-card px-1.5 py-0.5 text-[10px] font-bold text-foreground shadow-xs font-mono"
                    style={{ borderColor: bmiResult.categoryColor }}
                  >
                    {bmiResult.formattedBmi}
                  </span>
                  <div
                    className="h-2 w-2 rotate-45 -mt-1"
                    style={{ backgroundColor: bmiResult.categoryColor }}
                  />
                </div>

                {/* 4 Colored Category Segments */}
                <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-border/80 shadow-inner">
                  {/* Underweight: < 18.5 (approx 22% of bar) */}
                  <div
                    className="h-full bg-sky-500 transition-colors"
                    style={{ width: "22%" }}
                    title="Underweight (< 18.5)"
                  />
                  {/* Healthy: 18.5 - 24.9 (approx 21% of bar) */}
                  <div
                    className="h-full bg-emerald-500 transition-colors"
                    style={{ width: "21%" }}
                    title="Healthy weight (18.5 - 24.9)"
                  />
                  {/* Overweight: 25.0 - 29.9 (approx 17% of bar) */}
                  <div
                    className="h-full bg-amber-500 transition-colors"
                    style={{ width: "17%" }}
                    title="Overweight (25.0 - 29.9)"
                  />
                  {/* Obesity: >= 30.0 (approx 40% of bar) */}
                  <div
                    className="h-full bg-rose-500 transition-colors"
                    style={{ width: "40%" }}
                    title="Obesity (>= 30.0)"
                  />
                </div>

                {/* Threshold Labels Below Bar */}
                <div className="flex justify-between text-[10px] font-mono text-muted-foreground pt-1.5">
                  <span>12.0</span>
                  <span className="text-sky-700 dark:text-sky-400 font-semibold">18.5</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">25.0</span>
                  <span className="text-amber-700 dark:text-amber-400 font-semibold">30.0</span>
                  <span>42.0+</span>
                </div>
              </div>

              {/* Legend */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 pt-1">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-500 shrink-0" />
                  <span>&lt; 18.5 Underweight</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>18.5–24.9 Healthy</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span>25.0–29.9 Overweight</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shrink-0" />
                  <span>&ge; 30.0 Obesity</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Healthy Weight Reference Range Card ── */}
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowHealthyRangeDetails((prev) => !prev)}
              className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-muted/30"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary-text">
                  <Scale className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Healthy Reference Weight for Your Height
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    General adult reference based on BMI 18.5 – 24.9.
                  </p>
                </div>
              </div>
              {showHealthyRangeDetails ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {showHealthyRangeDetails && (
              <div className="border-t border-border/80 p-5 sm:p-6 space-y-4 bg-muted/10">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Reference Weight Range
                    </span>
                    <div className="text-xl font-bold text-foreground">
                      {bmiResult.healthyWeightRange.formatted}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Weight range for a standard healthy adult of your height.
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Comparison with Range
                    </span>
                    <div className="text-xl font-bold text-foreground">
                      {bmiResult.weightDifference.direction === "within" ? (
                        <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="h-5 w-5" />
                          Within Range
                        </span>
                      ) : (
                        <span>{bmiResult.weightDifference.formatted}</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Difference between current weight and reference boundary.
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span>
                    Healthy weight range estimates are general population references calculated from height, not personalized medical targets.
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* ── Important Health Context Banner ── */}
          <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-5 shadow-xs space-y-2 text-xs leading-relaxed text-foreground/90">
            <div className="flex items-center gap-2 font-semibold text-primary">
              <Info className="h-4 w-4" />
              <span>Important Health Context</span>
            </div>
            <p className="text-muted-foreground">
              &ldquo;BMI is a screening measure, not a diagnosis. It does not directly measure body fat or distinguish muscle from fat. Adult BMI categories may not be appropriate for children, teenagers, pregnant people, or every individual.&rdquo;
            </p>
          </div>
        </div>
      ) : (
        /* Error Display */
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <h3 className="text-sm font-semibold">Calculation Notice</h3>
          </div>
          <p className="text-xs text-destructive/90 leading-relaxed">
            {bmiResult.error || "Please enter valid height and weight values to calculate your BMI."}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={bmiCalculatorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
