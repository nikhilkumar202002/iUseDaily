"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useCallback } from "react";
import {
  Percent,
  Copy,
  Check,
  RotateCcw,
  ArrowRightLeft,
  Calculator,
  TrendingUp,
  TrendingDown,
  History,
  ShieldCheck,
  Sparkles,
  Info,
  CheckCircle2,
  AlertCircle,
  Sliders,
  BookOpen,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  calculatePercentageOf,
  calculateWhatPercentage,
  calculatePercentageIncrease,
  calculatePercentageDecrease,
  calculateReversePercentage,
  type PercentageMode,
  type ReverseChangeType,
  type CalculationResult,
} from "@/src/components/tools/processors/calculators/percentage";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const percentageCalculatorMetadata: ToolMetadata = {
  id: "percentage",
  name: "Percentage Calculator",
  description:
    "Free online percentage calculator with 5 calculation modes. Calculate percentage of a number, percentage increase/decrease, part-of-whole, and reverse percentages with step-by-step formulas.",
  category: "Calculators",
  categoryHref: "/tools?category=Calculators",
  icon: Percent,
  badge: "Free",
  privacyNote:
    "Calculations happen locally in your browser. No data is uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Select calculation mode",
      description:
        "Choose what type of percentage you need: percentage of a number, part of a whole, percentage increase/decrease, or reverse percentage.",
    },
    {
      step: 2,
      title: "Enter your values",
      description:
        "Type your numeric values or use the quick preset examples. Swap inputs or adjust decimal precision as needed.",
    },
    {
      step: 3,
      title: "View steps & copy result",
      description:
        "Review the exact formula, substituted values, step-by-step calculation breakdown, and copy the result with one click.",
    },
  ],
  features: [
    {
      title: "5 Specialized Modes",
      description:
        "Covers percentage of a number, what percentage X is of Y, percentage increase, percentage decrease, and original value reverse calculations.",
      icon: Calculator,
    },
    {
      title: "Step-by-Step Breakdown",
      description:
        "Shows every calculation step, mathematical formula, substituted values, and clear plain-English explanation.",
      icon: BookOpen,
    },
    {
      title: "Precision & Formatting",
      description:
        "Customizable precision from 0 to 8 decimal places with automatic locale-aware thousands separators.",
      icon: Sliders,
    },
    {
      title: "Browser-Based Processing",
      description:
        "All calculations execute instantly in your browser. No data is ever transmitted or stored on external servers.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "How do I calculate what percentage one number is of another?",
      answer:
        "Divide the part (X) by the whole (Y), then multiply by 100. Formula: (X / Y) × 100. For example, to find what percentage 25 is of 50: (25 / 50) × 100 = 50%. Note that the whole (Y) cannot be zero.",
    },
    {
      question: "How do I calculate percentage increase or decrease?",
      answer:
        "For percentage increase: ((New - Original) / |Original|) × 100. For percentage decrease: ((Original - New) / |Original|) × 100. If the original value is zero, relative percentage change cannot be determined because dividing by zero is mathematically undefined.",
    },
    {
      question: "What is reverse percentage calculation?",
      answer:
        "Reverse percentage finds the original starting value before an increase or decrease occurred. For an increase: Original = Final / (1 + Rate). For a decrease: Original = Final / (1 - Rate). For example, if an item costs $120 after a 20% markup, the original price was 120 / 1.20 = $100.",
    },
    {
      question: "Why is X% of Y the same as Y% of X?",
      answer:
        "Multiplication is commutative. (X / 100) × Y = (X × Y) / 100 = (Y / 100) × X. This means calculating 16% of 50 is mentally identical to calculating 50% of 16, which is simply 8!",
    },
    {
      question: "Can I enter negative numbers or decimals?",
      answer:
        "Yes! The calculator supports positive and negative numbers as well as arbitrary decimals. Intermediate calculations use full double-precision floating-point arithmetic without premature rounding.",
    },
    { question: "Which mode should I use to turn a test score into a percentage?", answer: "Use the mode for what percentage one value is of another. A score of 42 out of 50 is 84%." },
    { question: "Why is going from 100 to 80 a 20% decrease but the reverse a 25% increase?", answer: "The starting value is the denominator. The same difference of 20 is measured against 100 in one direction and 80 in the other." },
    { question: "How do percentage points differ from percent change?", answer: "A change from 20% to 25% is 5 percentage points. Relative to 20%, the same increase is 25%." },
    { question: "How can I find a sale price from a discount percentage?", answer: "Calculate the percentage of the original price, then subtract it. Use Discount Calculator for sequential offers." },
    { question: "When should I round the result?", answer: "Keep the unrounded result for any follow-up calculation and round the displayed value to the precision your task requires." },
  ],
};

// ---------------------------------------------------------------------------
// Preset Examples for Each Mode
// ---------------------------------------------------------------------------

interface ModePreset {
  label: string;
  sub: string;
  values: Record<string, string>;
}

const MODE_PRESETS: Record<PercentageMode, ModePreset[]> = {
  "percentage-of": [
    { label: "Sales Tax", sub: "8.25% of $120", values: { percentage: "8.25", number: "120" } },
    { label: "Restaurant Tip", sub: "18% of $65", values: { percentage: "18", number: "65" } },
    { label: "Store Discount", sub: "30% of $89.99", values: { percentage: "30", number: "89.99" } },
    { label: "Quick 20%", sub: "20% of 500", values: { percentage: "20", number: "500" } },
  ],
  "what-percentage": [
    { label: "Test Score", sub: "42 out of 50", values: { part: "42", whole: "50" } },
    { label: "Progress Goal", sub: "750 out of 1,000", values: { part: "750", whole: "1000" } },
    { label: "Conversion Rate", sub: "12 out of 400", values: { part: "12", whole: "400" } },
    { label: "Exceeding Target", sub: "150 out of 100", values: { part: "150", whole: "100" } },
  ],
  "percentage-increase": [
    { label: "Salary Raise", sub: "From $75,000 to $85,000", values: { original: "75000", newVal: "85000" } },
    { label: "Stock Growth", sub: "From $150 to $195", values: { original: "150", newVal: "195" } },
    { label: "Website Traffic", sub: "From 1,200 to 1,800", values: { original: "1200", newVal: "1800" } },
    { label: "Simple +50%", sub: "From 100 to 150", values: { original: "100", newVal: "150" } },
  ],
  "percentage-decrease": [
    { label: "Store Clearance", sub: "From $120 to $72", values: { original: "120", newVal: "72" } },
    { label: "Weight Loss", sub: "From 190 to 171 lbs", values: { original: "190", newVal: "171" } },
    { label: "Price Reduction", sub: "From $500 to $425", values: { original: "500", newVal: "425" } },
    { label: "Simple -20%", sub: "From 100 to 80", values: { original: "100", newVal: "80" } },
  ],
  "reverse-percentage": [
    { label: "Price After Tax", sub: "$120 after 20% tax", values: { finalValue: "120", percentageChange: "20", changeType: "increase" } },
    { label: "Sale Price", sub: "$75 after 25% off", values: { finalValue: "75", percentageChange: "25", changeType: "decrease" } },
    { label: "Post-Bonus Pay", sub: "$110,000 after 10% raise", values: { finalValue: "110000", percentageChange: "10", changeType: "increase" } },
    { label: "Depreciated Asset", sub: "$8,000 after 20% loss", values: { finalValue: "8000", percentageChange: "20", changeType: "decrease" } },
  ],
};

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function PercentageCalculatorPage() {
  // Mode selection
  const [mode, setMode] = useState<PercentageMode>("percentage-of");

  // Precision settings
  const [precision, setPrecision] = useState<number>(2);

  // Clipboard copy status
  const [copiedResult, setCopiedResult] = useState<boolean>(false);
  const [copiedSteps, setCopiedSteps] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // Inputs state for all 5 modes
  // ---------------------------------------------------------------------------
  // Mode 1: What is X% of Y?
  const [m1Percentage, setM1Percentage] = useState<string>("20");
  const [m1Number, setM1Number] = useState<string>("500");

  // Mode 2: X is what % of Y?
  const [m2Part, setM2Part] = useState<string>("25");
  const [m2Whole, setM2Whole] = useState<string>("50");

  // Mode 3: % increase from X to Y
  const [m3Original, setM3Original] = useState<string>("100");
  const [m3New, setM3New] = useState<string>("150");

  // Mode 4: % decrease from X to Y
  const [m4Original, setM4Original] = useState<string>("100");
  const [m4New, setM4New] = useState<string>("80");

  // Mode 5: Value after X% change is Y
  const [m5Final, setM5Final] = useState<string>("120");
  const [m5Percentage, setM5Percentage] = useState<string>("20");
  const [m5ChangeType, setM5ChangeType] = useState<ReverseChangeType>("increase");

  // ---------------------------------------------------------------------------
  // Active Calculation Result
  // ---------------------------------------------------------------------------
  const resultObservation = useMemo(() => measureToolResult(() => {
    switch (mode) {
      case "percentage-of": {
        const pct = parseFloat(m1Percentage);
        const num = parseFloat(m1Number);
        return calculatePercentageOf({ percentage: pct, number: num, precision });
      }
      case "what-percentage": {
        const part = parseFloat(m2Part);
        const whole = parseFloat(m2Whole);
        return calculateWhatPercentage({ part, whole, precision });
      }
      case "percentage-increase": {
        const orig = parseFloat(m3Original);
        const nw = parseFloat(m3New);
        return calculatePercentageIncrease({ original: orig, newVal: nw, precision });
      }
      case "percentage-decrease": {
        const orig = parseFloat(m4Original);
        const nw = parseFloat(m4New);
        return calculatePercentageDecrease({ original: orig, newVal: nw, precision });
      }
      case "reverse-percentage": {
        const finalVal = parseFloat(m5Final);
        const pctChange = parseFloat(m5Percentage);
        return calculateReversePercentage({
          finalValue: finalVal,
          percentageChange: pctChange,
          changeType: m5ChangeType,
          precision,
        });
      }
    }
  }), [
    mode,
    precision,
    m1Percentage,
    m1Number,
    m2Part,
    m2Whole,
    m3Original,
    m3New,
    m4Original,
    m4New,
    m5Final,
    m5Percentage,
    m5ChangeType,
  ]);
  const result: CalculationResult = resultObservation.value;
  useToolResult("calculate", resultObservation, result.isValid ? "complete" : "invalid_input");

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------
  const handleSwap = useCallback(() => {
    switch (mode) {
      case "percentage-of":
        setM1Percentage(m1Number);
        setM1Number(m1Percentage);
        break;
      case "what-percentage":
        setM2Part(m2Whole);
        setM2Whole(m2Part);
        break;
      case "percentage-increase":
        setM3Original(m3New);
        setM3New(m3Original);
        break;
      case "percentage-decrease":
        setM4Original(m4New);
        setM4New(m4Original);
        break;
      case "reverse-percentage":
        setM5ChangeType((prev) => (prev === "increase" ? "decrease" : "increase"));
        break;
    }
  }, [mode, m1Percentage, m1Number, m2Part, m2Whole, m3Original, m3New, m4Original, m4New]);

  const handleReset = useCallback(() => {
    switch (mode) {
      case "percentage-of":
        setM1Percentage("");
        setM1Number("");
        break;
      case "what-percentage":
        setM2Part("");
        setM2Whole("");
        break;
      case "percentage-increase":
        setM3Original("");
        setM3New("");
        break;
      case "percentage-decrease":
        setM4Original("");
        setM4New("");
        break;
      case "reverse-percentage":
        setM5Final("");
        setM5Percentage("");
        break;
    }
  }, [mode]);

  const handleApplyPreset = useCallback((preset: ModePreset) => {
    if (preset.values.percentage !== undefined && preset.values.number !== undefined) {
      setM1Percentage(preset.values.percentage);
      setM1Number(preset.values.number);
    } else if (preset.values.part !== undefined && preset.values.whole !== undefined) {
      setM2Part(preset.values.part);
      setM2Whole(preset.values.whole);
    } else if (preset.values.original !== undefined && preset.values.newVal !== undefined) {
      if (mode === "percentage-increase") {
        setM3Original(preset.values.original);
        setM3New(preset.values.newVal);
      } else {
        setM4Original(preset.values.original);
        setM4New(preset.values.newVal);
      }
    } else if (preset.values.finalValue !== undefined && preset.values.percentageChange !== undefined) {
      setM5Final(preset.values.finalValue);
      setM5Percentage(preset.values.percentageChange);
      if (preset.values.changeType) {
        setM5ChangeType(preset.values.changeType as ReverseChangeType);
      }
    }
  }, [mode]);

  const copyResultToClipboard = useCallback(async () => {
    if (!result.isValid || !result.formattedResult) return;
    try {
      await copyToolText(result.formattedResult);
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [result]);

  const copyCalculationToClipboard = useCallback(async () => {
    if (!result.isValid) return;
    try {
      const text = [
        `Formula: ${result.formula}`,
        `Substituted: ${result.substitutedFormula}`,
        `Result: ${result.formattedResult}`,
        "",
        "Step-by-Step Breakdown:",
        ...result.steps,
        "",
        `Explanation: ${result.explanation}`,
      ].join("\n");
      await copyToolText(text);
      setCopiedSteps(true);
      setTimeout(() => setCopiedSteps(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [result]);

  // ---------------------------------------------------------------------------
  // Navigation Tabs Configuration
  // ---------------------------------------------------------------------------
  const modeTabs = [
    {
      id: "percentage-of" as PercentageMode,
      label: "% of Number",
      icon: Percent,
      description: "What is X% of Y?",
    },
    {
      id: "what-percentage" as PercentageMode,
      label: "Part of Whole",
      icon: Calculator,
      description: "X is what % of Y?",
    },
    {
      id: "percentage-increase" as PercentageMode,
      label: "% Increase",
      icon: TrendingUp,
      description: "% increase from X to Y",
    },
    {
      id: "percentage-decrease" as PercentageMode,
      label: "% Decrease",
      icon: TrendingDown,
      description: "% decrease from X to Y",
    },
    {
      id: "reverse-percentage" as PercentageMode,
      label: "Original Value",
      icon: History,
      description: "Value before % change",
    },
  ];

  // ---------------------------------------------------------------------------
  // Sidebar Content: Configuration & Quick Presets
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Calculator Settings">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Precision Setting */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="font-semibold text-foreground">Decimal Precision</label>
            <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-mono text-muted-foreground">
              {precision} {precision === 1 ? "place" : "places"}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-border bg-muted/30 p-1">
            {[0, 1, 2, 3, 4, 6, 8].map((dec) => (
              <button
                key={dec}
                type="button"
                onClick={() => setPrecision(dec)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  precision === dec
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {dec}
              </button>
            ))}
          </div>
        </div>

        {/* Real-World Quick Presets */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Quick Presets</span>
          </div>
          <div className="flex flex-col gap-2">
            {MODE_PRESETS[mode].map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="group flex flex-col items-start gap-0.5 rounded-xl border border-border/70 bg-card p-2.5 text-left transition-all hover:border-primary/50 hover:bg-muted/40"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-semibold text-foreground group-hover:text-primary">
                    {preset.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">Click to load</span>
                </div>
                <span className="text-[11px] text-muted-foreground">{preset.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Formulas Cheat Sheet */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            Formula Reference
          </span>
          <div className="space-y-2 font-mono text-[11px] text-muted-foreground">
            <div>
              <span className="block font-sans font-medium text-foreground text-[10px]">% of Number:</span>
              <span>(X ÷ 100) × Y</span>
            </div>
            <div>
              <span className="block font-sans font-medium text-foreground text-[10px]">Part of Whole:</span>
              <span>(X ÷ Y) × 100</span>
            </div>
            <div>
              <span className="block font-sans font-medium text-foreground text-[10px]">% Increase:</span>
              <span>((New - Orig) ÷ |Orig|) × 100</span>
            </div>
            <div>
              <span className="block font-sans font-medium text-foreground text-[10px]">% Decrease:</span>
              <span>((Orig - New) ÷ |Orig|) × 100</span>
            </div>
            <div>
              <span className="block font-sans font-medium text-foreground text-[10px]">Original Value:</span>
              <span>Final ÷ (1 ± Rate)</span>
            </div>
          </div>
        </div>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content: Interactive Calculator
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="flex flex-col gap-6">
      {/* ── Mode Selection Segmented Tabs ─────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-2 shadow-xs">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
          {modeTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl p-2.5 text-center transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                <span className="text-xs">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Interactive Input Box ─────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        {/* Active Question Badge */}
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-text">
              Calculation Mode
            </span>
            <span className="text-sm font-medium text-foreground">
              {modeTabs.find((t) => t.id === mode)?.description}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSwap}
              title="Swap inputs"
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowRightLeft className="h-3 w-3" />
              <span className="hidden sm:inline">Swap</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset inputs"
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* ── Inputs Layout for Mode 1 ── */}
        {mode === "percentage-of" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Percentage (X)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m1Percentage}
                    onChange={(e) => setM1Percentage(e.target.value)}
                    placeholder="e.g. 20"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-8 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                    %
                  </span>
                </div>
                {/* Quick percentage buttons */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {[5, 10, 15, 20, 25, 50, 75].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setM1Percentage(String(pct))}
                      className="rounded-md border border-border/80 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Base Number (Y)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m1Number}
                    onChange={(e) => setM1Number(e.target.value)}
                    placeholder="e.g. 500"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  The total or reference amount.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Inputs Layout for Mode 2 ── */}
        {mode === "what-percentage" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Part (X)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m2Part}
                    onChange={(e) => setM2Part(e.target.value)}
                    placeholder="e.g. 25"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  The portion or sub-quantity being evaluated.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Whole / Total (Y)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m2Whole}
                    onChange={(e) => setM2Whole(e.target.value)}
                    placeholder="e.g. 50"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  The total base amount (must not be zero).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Inputs Layout for Mode 3 ── */}
        {mode === "percentage-increase" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Original Value (X)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m3Original}
                    onChange={(e) => setM3Original(e.target.value)}
                    placeholder="e.g. 100"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Starting quantity (cannot be zero).
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  New Value (Y)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m3New}
                    onChange={(e) => setM3New(e.target.value)}
                    placeholder="e.g. 150"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Final quantity after increase.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Inputs Layout for Mode 4 ── */}
        {mode === "percentage-decrease" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Original Value (X)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m4Original}
                    onChange={(e) => setM4Original(e.target.value)}
                    placeholder="e.g. 100"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Starting quantity before decrease (cannot be zero).
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  New Value (Y)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m4New}
                    onChange={(e) => setM4New(e.target.value)}
                    placeholder="e.g. 80"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Final reduced quantity.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Inputs Layout for Mode 5 ── */}
        {mode === "reverse-percentage" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Final Value (Y)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m5Final}
                    onChange={(e) => setM5Final(e.target.value)}
                    placeholder="e.g. 120"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Value after the percentage change.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Percentage Change (X)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={m5Percentage}
                    onChange={(e) => setM5Percentage(e.target.value)}
                    placeholder="e.g. 20"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-8 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                    %
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Change rate applied.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Change Direction
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted/30 p-1 h-11">
                  <button
                    type="button"
                    onClick={() => setM5ChangeType("increase")}
                    className={`flex items-center justify-center gap-1 rounded-lg text-xs font-medium transition-all ${
                      m5ChangeType === "increase"
                        ? "bg-card text-primary font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    Increase
                  </button>
                  <button
                    type="button"
                    onClick={() => setM5ChangeType("decrease")}
                    className={`flex items-center justify-center gap-1 rounded-lg text-xs font-medium transition-all ${
                      m5ChangeType === "decrease"
                        ? "bg-card text-destructive font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <TrendingDown className="h-3.5 w-3.5" />
                    Decrease
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Whether original grew or shrank.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Results & Step-by-Step Breakdown ─────────────────────────────────── */}
      {result.isValid ? (
        <div className="space-y-4">
          {/* Main Result Card */}
          <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Calculation Result
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                    {result.formattedResult}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-mono">
                  {result.substitutedFormula}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyResultToClipboard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                >
                  {copiedResult ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Result</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={copyCalculationToClipboard}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  {copiedSteps ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span className="text-primary">Copied!</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Copy Steps</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Contradictory Warning Notice */}
            {result.warning && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <span>{result.warning}</span>
              </div>
            )}
          </div>

          {/* Details & Explanation Grid */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Step-by-Step Breakdown */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Step-by-Step Calculation
                </h3>
              </div>
              <div className="space-y-2">
                {result.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-muted/40 p-2.5 text-xs text-foreground/90 font-mono"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary-text font-sans">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed pt-0.5">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Plain English Explanation & Formula */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Plain English Explanation
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {result.explanation}
                </p>
              </div>

              {/* Substituted Formula Card */}
              <div className="rounded-xl border border-border/80 bg-muted/30 p-3 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Mathematical Formula
                </span>
                <div className="font-mono text-xs font-semibold text-foreground">
                  {result.formula}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Error or Incomplete Input Notice */
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <h3 className="text-sm font-semibold">Calculation Error</h3>
          </div>
          <p className="text-xs text-destructive/90 leading-relaxed">
            {result.error || "Please verify your inputs."}
          </p>
          {result.steps.length > 0 && (
            <div className="space-y-1 pt-1 text-xs text-muted-foreground">
              {result.steps.map((st, i) => (
                <div key={i} className="font-mono">• {st}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={percentageCalculatorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
