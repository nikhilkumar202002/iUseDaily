"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useCallback } from "react";
import {
  Tag,
  Percent,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Info,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  DollarSign,
  Layers,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  calculateDiscountedPrice,
  calculateDiscountPercentage,
  calculateOriginalPrice,
  calculateSequentialDiscounts,
  formatCurrency,
  SUPPORTED_CURRENCIES,
  type DiscountMode,
  type SupportedCurrency,
  type BaseDiscountResult,
  type SequentialDiscountResult,
} from "@/src/components/tools/processors/calculators/discount";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const discountCalculatorMetadata: ToolMetadata = {
  id: "discount",
  name: "Discount Calculator",
  description:
    "Calculate sale prices, discount percentages, original prices, and stacked multiple discounts across global currencies with step-by-step savings breakdowns.",
  category: "Calculators",
  categoryHref: "/tools?category=Calculators",
  icon: Tag,
  badge: "Free",
  privacyNote:
    "All calculations happen locally in your browser. No financial information is uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Choose calculation mode & currency",
      description:
        "Select whether to find the final price, discount percentage, original price, or stacked sequential discounts, and select your preferred currency.",
    },
    {
      step: 2,
      title: "Enter prices & discounts",
      description:
        "Type your item price and percentage, or click one of the quick discount chips (10%, 20%, 30%, 50%).",
    },
    {
      step: 3,
      title: "View savings & copy details",
      description:
        "Instantly view your final price, total money saved, step-by-step math breakdown, and copy the receipt report.",
    },
  ],
  features: [
    {
      title: "4 Specialized Discount Modes",
      description:
        "Calculate final discounted price, find unknown discount %, determine original pre-sale price, and compute stacked multiple discounts.",
      icon: Tag,
    },
    {
      title: "Sequential Discount Stacking",
      description:
        "Accurately calculate '20% off + extra 10% off' sales by chaining discounts sequentially rather than incorrectly adding percentages.",
      icon: Layers,
    },
    {
      title: "9 Global Currencies",
      description:
        "Display results formatted in USD ($), EUR (€), GBP (£), INR (₹), AED (AED), CAD, AUD, SGD, or JPY (¥).",
      icon: DollarSign,
    },
    {
      title: "Browser-Based Processing",
      description:
        "All calculations execute locally in your browser. No financial data or prices are ever uploaded to any server.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "How do I calculate a discount amount and final price?",
      answer:
        "Multiply the original price by the discount percentage divided by 100 to get your savings. Then subtract that savings amount from the original price to get the final sale price. Formula: Final Price = Original - (Original × Discount% / 100).",
    },
    {
      question: "How do stacked or sequential discounts work (e.g. 20% off plus extra 10% off)?",
      answer:
        "Sequential discounts do not add together (20% + 10% is NOT 30%). The first discount is applied to the original price, and the second discount is applied to the already-reduced intermediate price. For a $100 item: 20% off drops it to $80; an extra 10% off of $80 saves $8, bringing the final price to $72 (an effective 28% total discount).",
    },
    {
      question: "How do I find the original price before a discount was applied?",
      answer:
        "Divide the sale price by (1 - Discount% / 100). For example, if you bought a jacket on sale for $80 after a 20% discount: $80 / (1 - 0.20) = $80 / 0.80 = $100 original price.",
    },
    {
      question: "What happens if the sale price is higher than the original price?",
      answer:
        "The calculator automatically detects that the price increased and highlights the result as a price increase (markup) rather than a discount.",
    },
    {
      question: "Is any currency conversion performed?",
      answer:
        "No. The currency selector determines display symbols and formatting conventions only. No currency exchange rates are applied.",
    },
    { question: "How do I compare a fixed coupon with a percentage discount?", answer: "Convert the percentage offer to an amount off the same starting price. Compare the final prices using the same fees and taxes." },
    { question: "How can I compare offers with different shipping charges?", answer: "Calculate each discounted subtotal, then include each seller’s shipping and other charges before comparing totals." },
    { question: "Can I treat 30% off as the same offer as 20% off plus 10% off?", answer: "No. A 20% discount followed by 10% reduces the original price by 28%." },
    { question: "Where should I include tax or shipping?", answer: "The discount result is based on the values you enter. Apply shipping and tax separately according to the seller’s checkout rules." },
    { question: "Which price should I enter to calculate savings?", answer: "Start with the advertised original price and compare the result with the checkout price before assuming the difference is a saving." },
  ],
};

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function DiscountCalculatorPage() {
  // Mode selection
  const [mode, setMode] = useState<DiscountMode>("discounted-price");

  // Currency selection
  const [currency, setCurrency] = useState<SupportedCurrency>("USD");

  // Mode 1: Discounted Price inputs
  const [m1Original, setM1Original] = useState<string>("100");
  const [m1Discount, setM1Discount] = useState<string>("20");

  // Mode 2: Discount Percentage inputs
  const [m2Original, setM2Original] = useState<string>("100");
  const [m2Sale, setM2Sale] = useState<string>("75");

  // Mode 3: Original Price inputs
  const [m3Final, setM3Final] = useState<string>("80");
  const [m3Discount, setM3Discount] = useState<string>("20");

  // Mode 4: Sequential Discounts inputs
  const [m4Original, setM4Original] = useState<string>("100");
  const [m4Discount1, setM4Discount1] = useState<string>("20");
  const [m4Discount2, setM4Discount2] = useState<string>("10");
  const [m4Discount3, setM4Discount3] = useState<string>("");

  // Copy statuses
  const [copiedPrice, setCopiedPrice] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // Calculations
  // ---------------------------------------------------------------------------
  const baseResultObservation = useMemo(() => measureToolResult(() => {
    switch (mode) {
      case "discounted-price": {
        const orig = parseFloat(m1Original);
        const disc = parseFloat(m1Discount);
        return calculateDiscountedPrice({
          originalPrice: orig,
          discountPercentage: disc,
          currency,
        });
      }
      case "discount-percentage": {
        const orig = parseFloat(m2Original);
        const sale = parseFloat(m2Sale);
        return calculateDiscountPercentage({
          originalPrice: orig,
          salePrice: sale,
          currency,
        });
      }
      case "original-price": {
        const fnl = parseFloat(m3Final);
        const disc = parseFloat(m3Discount);
        return calculateOriginalPrice({
          finalPrice: fnl,
          discountPercentage: disc,
          currency,
        });
      }
      default:
        return null;
    }
  }), [mode, currency, m1Original, m1Discount, m2Original, m2Sale, m3Final, m3Discount]);
  const baseResult: BaseDiscountResult | null = baseResultObservation.value;
  useToolResult("calculate", baseResultObservation, baseResult !== null && mode !== "sequential-discount" ? (baseResult.isValid ? "complete" : "invalid_input") : false);

  const sequentialResultObservation = useMemo(() => measureToolResult(() => {
    if (mode !== "sequential-discount") return null;
    const orig = parseFloat(m4Original);
    const d1 = parseFloat(m4Discount1);
    const d2 = parseFloat(m4Discount2);
    const d3 = parseFloat(m4Discount3);

    const discs: number[] = [];
    if (Number.isFinite(d1) && d1 > 0) discs.push(d1);
    if (Number.isFinite(d2) && d2 > 0) discs.push(d2);
    if (Number.isFinite(d3) && d3 > 0) discs.push(d3);

    return calculateSequentialDiscounts({
      originalPrice: orig,
      discounts: discs,
      currency,
    });
  }), [mode, currency, m4Original, m4Discount1, m4Discount2, m4Discount3]);
  const sequentialResult: SequentialDiscountResult | null = sequentialResultObservation.value;
  useToolResult("calculate", sequentialResultObservation, sequentialResult !== null && mode === "sequential-discount" ? (sequentialResult.isValid ? "complete" : "invalid_input") : false);

  const activeResult = mode === "sequential-discount" ? sequentialResult : baseResult;

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------
  const handleReset = useCallback(() => {
    switch (mode) {
      case "discounted-price":
        setM1Original("");
        setM1Discount("");
        break;
      case "discount-percentage":
        setM2Original("");
        setM2Sale("");
        break;
      case "original-price":
        setM3Final("");
        setM3Discount("");
        break;
      case "sequential-discount":
        setM4Original("");
        setM4Discount1("");
        setM4Discount2("");
        setM4Discount3("");
        break;
    }
  }, [mode]);

  const copyPriceToClipboard = useCallback(async () => {
    if (!activeResult || !activeResult.isValid) return;
    try {
      const text =
        mode === "discount-percentage"
          ? activeResult.formattedDiscountPercentage
          : mode === "original-price"
          ? activeResult.formattedOriginalPrice
          : activeResult.formattedFinalPrice;
      await copyToolText(text);
      setCopiedPrice(true);
      setTimeout(() => setCopiedPrice(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [activeResult, mode]);

  const copyCalculationSummary = useCallback(async () => {
    if (!activeResult || !activeResult.isValid) return;
    try {
      const text = [
        "--- Discount Calculation Summary ---",
        `Original Price: ${activeResult.formattedOriginalPrice}`,
        `Discount: ${activeResult.formattedDiscountPercentage}`,
        `Savings: ${activeResult.formattedDiscountAmount}`,
        `Final Price: ${activeResult.formattedFinalPrice}`,
        "",
        `Formula: ${activeResult.formula}`,
        `Substituted: ${activeResult.substitutedFormula}`,
        "",
        "Step-by-Step Breakdown:",
        ...activeResult.steps,
        "",
        `Explanation: ${activeResult.explanation}`,
      ].join("\n");

      await copyToolText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [activeResult]);

  // ---------------------------------------------------------------------------
  // Sidebar Content
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Currency & Presets">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Currency Selector */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground flex items-center justify-between">
            <span>Display Currency</span>
            <span className="font-mono text-muted-foreground">{currency}</span>
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/30 p-1">
            {SUPPORTED_CURRENCIES.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setCurrency(c.code)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  currency === c.code
                    ? "bg-card text-primary font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {c.symbol} {c.code}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Currency formatting is for display only; no exchange rates are applied.
          </p>
        </div>

        {/* Quick Shopping Presets */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Common Shopping Presets</span>
          </div>
          <div className="flex flex-col gap-2">
            {[
              { label: "Quarter Off (25% off $80)", orig: "80", disc: "25" },
              { label: "One-Third Off (33.3% off $120)", orig: "120", disc: "33.33" },
              { label: "Half Off (50% off $150)", orig: "150", disc: "50" },
              { label: "Black Friday (40% off $250)", orig: "250", disc: "40" },
            ].map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setMode("discounted-price");
                  setM1Original(p.orig);
                  setM1Discount(p.disc);
                }}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-card p-2.5 text-left transition-all hover:border-primary/50 hover:bg-muted/40"
              >
                <span className="font-semibold text-foreground">{p.label}</span>
                <span className="text-[10px] text-muted-foreground">Load</span>
              </button>
            ))}
          </div>
        </div>

        {/* Mental Math Cheat Sheet */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            Mental Math Tricks
          </span>
          <div className="space-y-1.5 text-[11px] text-muted-foreground">
            <div>
              <strong className="text-foreground">10% off:</strong> Move decimal point one place left ($65 $\rightarrow$ $6.50).
            </div>
            <div>
              <strong className="text-foreground">20% off:</strong> Find 10% and double it ($6.50 $\times$ 2 = $13).
            </div>
            <div>
              <strong className="text-foreground">25% off:</strong> Divide by 4 ($80 $\div$ 4 = $20).
            </div>
            <div>
              <strong className="text-foreground">50% off:</strong> Cut the price in half ($120 $\div$ 2 = $60).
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
      {/* ── Mode Segmented Navigation ─────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-2 shadow-xs">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {[
            { id: "discounted-price" as DiscountMode, label: "Discounted Price", icon: Tag },
            { id: "discount-percentage" as DiscountMode, label: "Discount %", icon: Percent },
            { id: "original-price" as DiscountMode, label: "Original Price", icon: RotateCcw },
            { id: "sequential-discount" as DiscountMode, label: "Stacked Discounts", icon: Layers },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`flex items-center justify-center gap-2 rounded-xl p-2.5 text-center text-xs transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Inputs Card ───────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-primary/10 p-1.5 text-primary-text">
              <Tag className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">
              {mode === "discounted-price" && "Calculate Final Price & Savings"}
              {mode === "discount-percentage" && "Calculate Discount Percentage"}
              {mode === "original-price" && "Calculate Original Retail Price"}
              {mode === "sequential-discount" && "Calculate Stacked Sequential Discounts"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>

        {/* ── Mode 1 Inputs: Discounted Price ── */}
        {mode === "discounted-price" && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Original Price
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={m1Original}
                  onChange={(e) => setM1Original(e.target.value)}
                  placeholder="e.g. 100"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-12 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  {currency}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Pre-discount sticker price.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Discount Percentage
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="100"
                  value={m1Discount}
                  onChange={(e) => setM1Discount(e.target.value)}
                  placeholder="e.g. 20"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-8 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  %
                </span>
              </div>
              {/* Quick discount chips */}
              <div className="flex flex-wrap gap-1 pt-1">
                {[10, 15, 20, 25, 30, 40, 50, 70].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setM1Discount(d.toString())}
                    className="rounded-md border border-border/80 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {d}%
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Mode 2 Inputs: Discount Percentage ── */}
        {mode === "discount-percentage" && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Original Price
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={m2Original}
                  onChange={(e) => setM2Original(e.target.value)}
                  placeholder="e.g. 100"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-12 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  {currency}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Original starting retail price.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Sale / Final Price
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={m2Sale}
                  onChange={(e) => setM2Sale(e.target.value)}
                  placeholder="e.g. 75"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-12 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  {currency}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Actual amount paid after discount.</p>
            </div>
          </div>
        )}

        {/* ── Mode 3 Inputs: Original Price ── */}
        {mode === "original-price" && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Final / Sale Price
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={m3Final}
                  onChange={(e) => setM3Final(e.target.value)}
                  placeholder="e.g. 80"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-12 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  {currency}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Price after the discount was applied.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Discount Percentage
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="99.9"
                  value={m3Discount}
                  onChange={(e) => setM3Discount(e.target.value)}
                  placeholder="e.g. 20"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-8 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  %
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Must be less than 100%.</p>
            </div>
          </div>
        )}

        {/* ── Mode 4 Inputs: Sequential Discounts ── */}
        {mode === "sequential-discount" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Original Price
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={m4Original}
                    onChange={(e) => setM4Original(e.target.value)}
                    placeholder="e.g. 100"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  1st Discount %
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    value={m4Discount1}
                    onChange={(e) => setM4Discount1(e.target.value)}
                    placeholder="e.g. 20"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  2nd Discount %
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    value={m4Discount2}
                    onChange={(e) => setM4Discount2(e.target.value)}
                    placeholder="e.g. 10"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>3rd Discount %</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Optional</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    value={m4Discount3}
                    onChange={(e) => setM4Discount3(e.target.value)}
                    placeholder="e.g. 5"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Sequential discounts apply consecutively to each reduced subtotal, not added together.
            </p>
          </div>
        )}
      </div>

      {/* ── Results Presentation ──────────────────────────────────────────── */}
      {activeResult && activeResult.isValid ? (
        <div className="space-y-5">
          {/* Main Highlights Card */}
          <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-xs space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {mode === "discount-percentage"
                    ? activeResult.isPriceIncrease
                      ? "Price Markup Percentage"
                      : "Calculated Discount Percentage"
                    : mode === "original-price"
                    ? "Original Pre-Discount Price"
                    : "Final Discounted Price"}
                </span>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                    {mode === "discount-percentage"
                      ? activeResult.formattedDiscountPercentage
                      : mode === "original-price"
                      ? activeResult.formattedOriginalPrice
                      : activeResult.formattedFinalPrice}
                  </span>
                  {!activeResult.isPriceIncrease && (
                    <span className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white shadow-xs">
                      Save {activeResult.formattedDiscountAmount} ({activeResult.formattedDiscountPercentage})
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground font-mono">
                  {activeResult.substitutedFormula}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyPriceToClipboard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                >
                  {copiedPrice ? (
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
                  onClick={copyCalculationSummary}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span className="text-primary">Copied Report!</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Copy Report</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Warning or Price Increase Notification */}
            {activeResult.warning && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <span>{activeResult.warning}</span>
              </div>
            )}

            {/* 3 Metrics Strip */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  Original Price
                </span>
                <span className="text-lg sm:text-xl font-bold text-foreground">
                  {activeResult.formattedOriginalPrice}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  You Save
                </span>
                <span className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  {activeResult.formattedDiscountAmount}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  Final Price
                </span>
                <span className="text-lg sm:text-xl font-bold text-primary">
                  {activeResult.formattedFinalPrice}
                </span>
              </div>
            </div>
          </div>

          {/* ── Mode 4 Stacked Steps Breakdown Table ── */}
          {sequentialResult && sequentialResult.stepsBreakdown.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Sequential Discount Stacking Table
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border/80 text-muted-foreground">
                      <th className="pb-2 font-semibold">Step</th>
                      <th className="pb-2 font-semibold">Starting Price</th>
                      <th className="pb-2 font-semibold">Discount Applied</th>
                      <th className="pb-2 font-semibold">Savings</th>
                      <th className="pb-2 font-semibold">Resulting Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 font-mono">
                    {sequentialResult.stepsBreakdown.map((s) => (
                      <tr key={s.stepNumber} className="hover:bg-muted/20">
                        <td className="py-2.5 font-sans font-medium text-foreground">
                          Discount #{s.stepNumber}
                        </td>
                        <td className="py-2.5 text-muted-foreground">
                          {formatCurrency(s.startingPrice, currency)}
                        </td>
                        <td className="py-2.5 font-sans font-bold text-primary">
                          {s.discountPercent}% off
                        </td>
                        <td className="py-2.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                          -{formatCurrency(s.savings, currency)}
                        </td>
                        <td className="py-2.5 font-bold text-foreground">
                          {formatCurrency(s.newPrice, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Effective Discount vs Sum Comparison */}
              <div className="flex flex-col gap-2 rounded-xl bg-muted/40 p-3.5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="font-semibold text-foreground">Effective Discount: </span>
                  <span className="font-bold text-primary font-mono">
                    {sequentialResult.formattedDiscountPercentage}
                  </span>
                  <span className="text-[11px] ml-1">
                    (versus simple sum of {sequentialResult.sumOfDiscounts}%)
                  </span>
                </div>
                <div className="text-[11px]">
                  Difference: {sequentialResult.effectiveDiscountDifference.toFixed(2)}% due to consecutive base compounding.
                </div>
              </div>
            </div>
          )}

          {/* ── Steps & Plain English Explanation ── */}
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
                {activeResult.steps.map((st, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 rounded-xl bg-muted/40 p-2.5 text-xs text-foreground/90 font-mono"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary-text font-sans">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed pt-0.5">{st}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Explanation & Formula */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Explanation
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {activeResult.explanation}
                </p>
              </div>

              <div className="rounded-xl border border-border/80 bg-muted/30 p-3 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Mathematical Formula Used
                </span>
                <div className="font-mono text-xs font-semibold text-foreground">
                  {activeResult.formula}
                </div>
              </div>
            </div>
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
            {activeResult?.error || "Please enter valid numeric values to compute the discount."}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={discountCalculatorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
