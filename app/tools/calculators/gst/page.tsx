"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useCallback } from "react";
import {
  Receipt,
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
  Building2,
  Truck,
  PlusCircle,
  MinusCircle,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  calculateAddGST,
  calculateRemoveGST,
  GST_PRESET_RATES,
  type GSTMode,
  type GSTTaxType,
  type GSTCalculationResult,
} from "@/src/components/tools/processors/calculators/gst";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const gstCalculatorMetadata: ToolMetadata = {
  id: "gst",
  name: "GST Calculator",
  description:
    "Free online Goods and Services Tax (GST) calculator. Add or remove GST, calculate intra-state (CGST + SGST) and inter-state (IGST) tax splits, and view step-by-step tax invoices.",
  category: "Calculators",
  categoryHref: "/tools?category=Calculators",
  icon: Receipt,
  badge: "Free",
  privacyNote:
    "All calculations happen locally in your browser. No financial information is uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Choose calculation mode",
      description:
        "Select 'Add GST' to calculate tax and gross amount from a net price, or 'Remove GST' to extract taxable value and embedded tax from a gross price.",
    },
    {
      step: 2,
      title: "Select tax type & rate",
      description:
        "Choose Intra-State (CGST + SGST) or Inter-State (IGST), then pick a standard GST slab (0%, 5%, 12%, 18%, 28%) or enter a custom rate.",
    },
    {
      step: 3,
      title: "View tax breakdown & copy",
      description:
        "Inspect the exact taxable value, itemized tax components (CGST, SGST, IGST), final gross total, and copy the full report with one click.",
    },
  ],
  features: [
    {
      title: "Add & Remove GST Modes",
      description:
        "Effortlessly calculate tax inclusive amounts (exclusive to inclusive) or back-calculate original base prices (inclusive to exclusive).",
      icon: Receipt,
    },
    {
      title: "CGST, SGST & IGST Breakdown",
      description:
        "Accurately splits intra-state transactions into 50% CGST + 50% SGST or applies 100% IGST for inter-state transactions.",
      icon: Building2,
    },
    {
      title: "Standard GST Slabs & Custom Rates",
      description:
        "Quick-select buttons for standard Indian tax slabs (0%, 5%, 12%, 18%, 28%) plus full support for custom decimal rates.",
      icon: Percent,
    },
    {
      title: "Browser-Based Processing",
      description:
        "Calculations execute entirely inside your local browser tab. No prices, invoices, or financial data are ever stored or sent to a server.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "What is the difference between CGST, SGST, and IGST?",
      answer:
        "Intra-state supplies generally use CGST plus SGST or UTGST, while inter-state supplies generally use IGST. Determine the treatment using the applicable place-of-supply rules. For an illustrative 18% rate, an equal intra-state split is 9% plus 9%.",
    },
    {
      question: "How do I calculate GST to add to a price?",
      answer:
        "Multiply the taxable base amount by the GST rate divided by 100 to get the GST amount. Then add the GST amount to the original base price to find the total gross invoice amount. Formula: Gross = Net + (Net × GST% / 100).",
    },
    {
      question: "How do I remove GST to find the pre-tax price?",
      answer:
        "Divide the total inclusive price by (1 + GST rate / 100). For example, if an item costs ₹1,180 with 18% GST included: Taxable Base = 1,180 / (1 + 0.18) = ₹1,000. The GST amount is 1,180 - 1,000 = ₹180.",
    },
    {
      question: "How do I choose a GST rate?",
      answer:
        "Check the current CBIC guidance for the classification and rate applicable to your supply. The preset buttons are shortcuts for calculation. Choose Custom if the applicable rate is not listed.",
    },
    {
      question: "Does this calculator provide official tax advice?",
      answer:
        "No. This calculator is a mathematical estimation tool for general informational purposes. Product classifications, cess charges, and exemptions must be verified against current official GST tax rules before filing returns.",
    },
    { question: "Should I enter the invoice total or the pre-tax price?", answer: "Use the pre-tax price when adding GST. Use the tax-inclusive amount when finding the price before GST." },
    { question: "Does the tool automatically look up a rate from a product name?", answer: "No. Select or enter the rate that applies to the transaction yourself." },
    { question: "Can I estimate GST for an invoice with different rates per item?", answer: "Calculate separately for items with different rates or use the document generator’s per-item tax options to prepare a draft." },
    { question: "Why can my calculation differ from a supplier’s invoice by a small amount?", answer: "Rounding each line separately can produce a different result from rounding the combined amount. Check the supplier’s method." },
    { question: "Where can I review examples of inclusive and exclusive pricing?", answer: "Open the Calculate GST in India guide under Guides for worked examples and links to official reference material." },
  ],
};

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function GSTCalculatorPage() {
  // Mode selection
  const [mode, setMode] = useState<GSTMode>("add-gst");

  // Tax Type: Intra-state (CGST+SGST) vs Inter-state (IGST)
  const [taxType, setTaxType] = useState<GSTTaxType>("intra-state");

  // Amount input
  const [amount, setAmount] = useState<string>("1000");

  // GST Rate selection
  const [ratePreset, setRatePreset] = useState<number | "custom">(18);
  const [customRate, setCustomRate] = useState<string>("");

  // Copy status
  const [copiedAmount, setCopiedAmount] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  // Active numerical GST rate
  const activeRate: number = useMemo(() => {
    if (ratePreset === "custom") {
      const parsed = parseFloat(customRate);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return ratePreset;
  }, [ratePreset, customRate]);

  // ---------------------------------------------------------------------------
  // Calculations
  // ---------------------------------------------------------------------------
  const resultObservation = useMemo(() => measureToolResult(() => {
    const parsedAmount = parseFloat(amount);

    if (mode === "add-gst") {
      return calculateAddGST({
        originalAmount: parsedAmount,
        gstRate: activeRate,
        taxType,
        currency: "INR",
      });
    } else {
      return calculateRemoveGST({
        inclusiveAmount: parsedAmount,
        gstRate: activeRate,
        taxType,
        currency: "INR",
      });
    }
  }), [mode, amount, activeRate, taxType]);
  const result: GSTCalculationResult = resultObservation.value;
  useToolResult("calculate", resultObservation, result.isValid ? "complete" : "invalid_input");

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------
  const handleReset = useCallback(() => {
    setAmount("");
    setRatePreset(18);
    setCustomRate("");
  }, []);

  const handleSelectPreset = useCallback((preset: number) => {
    setRatePreset(preset);
  }, []);

  const handleSelectCustom = useCallback(() => {
    setRatePreset("custom");
    if (!customRate) {
      setCustomRate("18");
    }
  }, [customRate]);

  const copyFinalAmount = useCallback(async () => {
    if (!result.isValid) return;
    try {
      const text =
        mode === "add-gst"
          ? result.formattedFinalGrossAmount
          : result.formattedTaxableAmount;
      await copyToolText(text);
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [result, mode]);

  const copyBreakdownReport = useCallback(async () => {
    if (!result.isValid) return;
    try {
      const isIntra = result.breakdown.taxType === "intra-state";
      const reportLines = [
        "--- iUseDaily GST Calculation Invoice Report ---",
        `Calculation Type: ${mode === "add-gst" ? "Add GST (Exclusive to Inclusive)" : "Remove GST (Inclusive to Exclusive)"}`,
        `Transaction Type: ${isIntra ? "Intra-State (CGST + SGST)" : "Inter-State (IGST)"}`,
        `GST Rate: ${result.formattedGSTRate}`,
        "",
        `Taxable Amount (Net): ${result.formattedTaxableAmount}`,
      ];

      if (isIntra) {
        reportLines.push(
          `CGST (${result.breakdown.cgstRate}%): ${result.breakdown.formattedCgstAmount}`,
          `SGST (${result.breakdown.sgstRate}%): ${result.breakdown.formattedSgstAmount}`
        );
      } else {
        reportLines.push(
          `IGST (${result.breakdown.igstRate}%): ${result.breakdown.formattedIgstAmount}`
        );
      }

      reportLines.push(
        `Total GST Tax: ${result.formattedTotalGSTAmount}`,
        `Total Gross Amount: ${result.formattedFinalGrossAmount}`,
        "",
        `Formula: ${result.substitutedFormula}`,
        "",
        "Disclaimer: This calculation provides mathematical estimates for informational purposes.",
        "Verify applicable rates with tax authorities before business or filing use."
      );

      await copyToolText(reportLines.join("\n"));
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [result, mode]);

  // ---------------------------------------------------------------------------
  // Sidebar Content
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="GST Slabs & Reference">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* GST Slab Rates Guide */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            Standard GST Slabs Guide
          </span>
          <div className="space-y-2 text-[11px] text-muted-foreground">
            <div>
              <strong className="text-foreground">0% (Nil):</strong> Fresh milk, grains, flour, salt, unbranded food items.
            </div>
            <div>
              <strong className="text-foreground">5%:</strong> Packaged food, medicines, domestic LPG, tea, coffee, edible oil.
            </div>
            <div>
              <strong className="text-foreground">12%:</strong> Processed foods, computers, mobile phones, business flight tickets.
            </div>
            <div>
              <strong className="text-foreground">18%:</strong> Most electronics, restaurants, software, capital goods, hair care.
            </div>
            <div>
              <strong className="text-foreground">28%:</strong> Automobiles, aerated beverages, tobacco, luxury watches, air conditioners.
            </div>
          </div>
        </div>

        {/* Intra vs Inter-State Explanation */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground text-[11px]">
            Tax Type Reference
          </span>
          <div className="space-y-1.5 text-[11px] text-muted-foreground">
            <div>
              <strong className="text-foreground">Intra-State:</strong> Buyer and seller are in the same state. Tax is shared equally between Central (CGST) and State (SGST).
            </div>
            <div>
              <strong className="text-foreground">Inter-State:</strong> Buyer and seller are in different states. The entire tax is levied as Integrated GST (IGST).
            </div>
          </div>
        </div>

        {/* Quick Amount Presets */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Common Invoices</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {["500", "1000", "2500", "5000", "10000", "50000"].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(val)}
                className="rounded-xl border border-border/70 bg-card py-2 text-center font-mono font-medium text-foreground transition-all hover:border-primary/50 hover:bg-muted/40"
              >
                ₹{Number(val).toLocaleString("en-IN")}
              </button>
            ))}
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
      {/* ── Mode Selection Segmented Control ───────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-2 shadow-xs">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setMode("add-gst")}
            className={`flex items-center justify-center gap-2 rounded-xl p-3 text-center text-xs font-medium transition-all ${
              mode === "add-gst"
                ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            <span>Add GST (Exclusive to Inclusive)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("remove-gst")}
            className={`flex items-center justify-center gap-2 rounded-xl p-3 text-center text-xs font-medium transition-all ${
              mode === "remove-gst"
                ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <MinusCircle className="h-4 w-4" />
            <span>Remove GST (Inclusive to Exclusive)</span>
          </button>
        </div>
      </div>

      {/* ── Inputs Card ───────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-primary/10 p-1.5 text-primary-text">
              <Receipt className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">
              {mode === "add-gst"
                ? "Add GST to Net Price"
                : "Extract Base Price & GST from Gross Price"}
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

        {/* ── Tax Type Toggle (Intra vs Inter State) ── */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground">
            Transaction Tax Type
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTaxType("intra-state")}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                taxType === "intra-state"
                  ? "border-primary bg-primary/5 text-foreground shadow-xs ring-1 ring-primary"
                  : "border-border bg-card text-muted-foreground hover:border-border hover:bg-muted/40"
              }`}
            >
              <Building2 className={`h-4 w-4 mt-0.5 shrink-0 ${taxType === "intra-state" ? "text-primary" : "text-muted-foreground"}`} />
              <div>
                <span className="block text-xs font-semibold text-foreground">
                  Intra-State (CGST + SGST)
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  Same-state transaction. Split equally (50% Central + 50% State).
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTaxType("inter-state")}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                taxType === "inter-state"
                  ? "border-primary bg-primary/5 text-foreground shadow-xs ring-1 ring-primary"
                  : "border-border bg-card text-muted-foreground hover:border-border hover:bg-muted/40"
              }`}
            >
              <Truck className={`h-4 w-4 mt-0.5 shrink-0 ${taxType === "inter-state" ? "text-primary" : "text-muted-foreground"}`} />
              <div>
                <span className="block text-xs font-semibold text-foreground">
                  Inter-State (IGST)
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  Different-state transaction. Full 100% tax collected as Integrated GST.
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* ── Price Amount Input ── */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>
              {mode === "add-gst"
                ? "Original Taxable Amount (Net Price)"
                : "Total Amount (Including GST)"}
            </span>
            <span className="text-[11px] font-normal text-muted-foreground">Indian Rupee (INR)</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-muted-foreground">
              ₹
            </span>
            <input
              type="number"
              step="any"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 1000"
              className="h-11 w-full rounded-xl border border-border bg-background pl-8 pr-12 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
              INR
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {mode === "add-gst"
              ? "Base price before adding any Goods and Services Tax."
              : "Final gross sticker price with embedded Goods and Services Tax."}
          </p>
        </div>

        {/* ── GST Rate Selection (Presets + Custom) ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground">
              GST Rate Slab
            </label>
            <span className="font-mono text-xs font-bold text-primary">
              Active: {activeRate}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {GST_PRESET_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => handleSelectPreset(rate)}
                className={`rounded-xl py-2.5 text-center text-xs font-semibold transition-all ${
                  ratePreset === rate
                    ? "bg-primary text-primary-foreground shadow-xs font-bold"
                    : "border border-border/80 bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {rate}%
              </button>
            ))}

            {/* Custom Rate Selector */}
            <button
              type="button"
              onClick={handleSelectCustom}
              className={`rounded-xl py-2.5 text-center text-xs font-semibold transition-all ${
                ratePreset === "custom"
                  ? "bg-primary text-primary-foreground shadow-xs font-bold"
                  : "border border-border/80 bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              Custom
            </button>
          </div>

          {/* Custom Input Field when Custom is Selected */}
          {ratePreset === "custom" && (
            <div className="pt-2">
              <div className="relative max-w-xs">
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="100"
                  value={customRate}
                  onChange={(e) => setCustomRate(e.target.value)}
                  placeholder="Enter custom rate (e.g. 7.5)"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 pr-8 text-xs font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  %
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground pt-1">
                Enter any valid tax rate between 0% and 100%.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Results Presentation ──────────────────────────────────────────── */}
      {result.isValid ? (
        <div className="space-y-5">
          {/* Main Highlights Card */}
          <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-xs space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {mode === "add-gst"
                    ? "Total Gross Amount (Including GST)"
                    : "Original Taxable Amount (Excluding GST)"}
                </span>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                    {mode === "add-gst"
                      ? result.formattedFinalGrossAmount
                      : result.formattedTaxableAmount}
                  </span>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary-text">
                    Tax: {result.formattedTotalGSTAmount} ({result.formattedGSTRate})
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground font-mono">
                  {result.substitutedFormula}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyFinalAmount}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                >
                  {copiedAmount ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Amount</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={copyBreakdownReport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  {copiedReport ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span className="text-primary">Copied Report!</span>
                    </>
                  ) : (
                    <>
                      <Receipt className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Copy Breakdown</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Itemized Tax Breakdown Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2">
              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  Net Taxable
                </span>
                <span className="text-base sm:text-lg font-bold text-foreground">
                  {result.formattedTaxableAmount}
                </span>
              </div>

              {result.breakdown.taxType === "intra-state" ? (
                <>
                  <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase">
                      CGST ({result.breakdown.cgstRate}%)
                    </span>
                    <span className="text-base sm:text-lg font-bold text-foreground">
                      {result.breakdown.formattedCgstAmount}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase">
                      SGST ({result.breakdown.sgstRate}%)
                    </span>
                    <span className="text-base sm:text-lg font-bold text-foreground">
                      {result.breakdown.formattedSgstAmount}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs col-span-2">
                  <span className="text-[11px] font-medium text-muted-foreground uppercase">
                    IGST ({result.breakdown.igstRate}%)
                  </span>
                  <span className="text-base sm:text-lg font-bold text-foreground">
                    {result.breakdown.formattedIgstAmount}
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  Total Gross
                </span>
                <span className="text-base sm:text-lg font-bold text-primary">
                  {result.formattedFinalGrossAmount}
                </span>
              </div>
            </div>
          </div>

          {/* ── Steps & Plain English Explanation ── */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Step-by-Step Breakdown */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Step-by-Step Tax Computation
                </h3>
              </div>
              <div className="space-y-2">
                {result.steps.map((st, i) => (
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
                    Tax Explanation
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {result.explanation}
                </p>
              </div>

              <div className="rounded-xl border border-border/80 bg-muted/30 p-3 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Mathematical Formula Used
                </span>
                <div className="font-mono text-xs font-semibold text-foreground">
                  {result.formula}
                </div>
              </div>
            </div>
          </div>

          {/* ── Disclaimer & Legal Notice Banner ── */}
          <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground space-y-1">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-muted-foreground" />
              Tax Information Disclaimer
            </span>
            <p>
              &ldquo;This calculator provides estimates for general informational purposes. Actual GST treatment and applicable rates depend on the goods or services and current tax rules. Verify applicable rates before using the result for business or tax purposes.&rdquo;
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
            {result.error || "Please enter valid numeric amounts to calculate GST."}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={gstCalculatorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
