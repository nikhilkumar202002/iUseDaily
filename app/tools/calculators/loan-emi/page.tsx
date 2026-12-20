"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useCallback } from "react";
import {
  Wallet,
  Calendar,
  Copy,
  Check,
  RotateCcw,
  Download,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ArrowRightLeft,
  Home,
  User,
  Car,
  GraduationCap,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  calculateLoanEMI,
  compareLoans,
  exportAmortizationCSV,
  formatLoanCurrency,
  LOAN_CURRENCIES,
  type TenureUnit,
  type LoanCalculationResult,
  type LoanComparisonResult,
} from "@/src/components/tools/processors/calculators/loan-emi";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const loanEmiMetadata: ToolMetadata = {
  id: "loan-emi",
  name: "Loan EMI Calculator",
  description:
    "Calculate equated monthly installments (EMI) for home, car, personal, and education loans. Features interactive repayment charts, full amortization schedules, and loan comparison.",
  category: "Calculators",
  categoryHref: "/tools?category=Calculators",
  icon: Wallet,
  badge: "Free",
  privacyNote:
    "All calculations happen locally in your browser. No financial information is uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Enter loan details",
      description:
        "Input your principal loan amount, annual interest rate (%), and repayment tenure in years or months.",
    },
    {
      step: 2,
      title: "View EMI & interest breakdown",
      description:
        "Instantly inspect your monthly installment, total interest payable, and the principal-to-interest percentage share.",
    },
    {
      step: 3,
      title: "Explore schedule & export CSV",
      description:
        "Review the complete month-by-month or year-by-year amortization schedule and download it as a spreadsheet CSV file.",
    },
  ],
  features: [
    {
      title: "Standard Reducing-Balance EMI",
      description:
        "Accurately implements reducing-balance compound interest used by banks and financial institutions globally.",
      icon: Wallet,
    },
    {
      title: "Full Amortization Schedule",
      description:
        "Month-by-month and year-wise breakdown of opening balance, EMI paid, principal repaid, interest paid, and closing balance.",
      icon: BookOpen,
    },
    {
      title: "Side-by-Side Loan Comparison",
      description:
        "Compare two loan scenarios with different interest rates or tenures to see which saves more money in total interest.",
      icon: ArrowRightLeft,
    },
    {
      title: "Spreadsheet CSV Export",
      description:
        "Export the complete repayment schedule into a cleanly structured CSV spreadsheet for financial planning.",
      icon: Download,
    },
  ],
  faqs: [
    {
      question: "What is an Equated Monthly Installment (EMI)?",
      answer:
        "An EMI is a fixed payment amount made by a borrower to a lender at a specified date each calendar month. EMIs are applied to both interest and principal each month, so over a specified number of years, the loan is fully paid off.",
    },
    {
      question: "How is reducing-balance EMI calculated?",
      answer:
        "The standard formula is: EMI = P × r × (1 + r)^n / ((1 + r)^n - 1), where P is the Principal loan amount, r is the monthly interest rate (Annual rate / 12 / 100), and n is the total number of monthly payments.",
    },
    {
      question: "Why does the interest component decrease each month in an amortization schedule?",
      answer:
        "Because EMI uses a reducing-balance method, interest is computed on the outstanding loan balance. As you pay down principal each month, the outstanding balance decreases, which reduces the monthly interest charge and increases the portion applied toward principal.",
    },
    {
      question: "How does changing loan tenure affect my monthly EMI and total interest?",
      answer:
        "A longer tenure reduces your monthly EMI payment, making it easier on short-term cash flow, but significantly increases the total interest paid over the life of the loan. Conversely, a shorter tenure increases the monthly EMI but saves you money on total interest.",
    },
    {
      question: "Does this calculator account for processing fees or pre-closure charges?",
      answer:
        "No. This calculator computes pure mathematical interest and principal amortization. Bank processing fees, documentation charges, GST on fees, and prepayment penalties should be verified with your specific lender.",
    },
    { question: "Should I enter an annual or monthly interest rate?", answer: "Enter the annual interest rate indicated in the calculator. The reducing-balance calculation converts it to a monthly rate." },
    { question: "What do total repayment and total interest represent?", answer: "Total repayment is the sum of estimated monthly payments. Total interest is that amount minus the principal." },
    { question: "Why can two loans with the same EMI cost different amounts?", answer: "They can have different terms or fees. Check total repayments, the interest total and any lender charges." },
    { question: "Can the schedule predict a future rate change?", answer: "The displayed schedule uses the rate you entered. Compare separate scenarios to see how a different fixed rate would affect the estimate." },
    { question: "How can I compare two repayment terms fairly?", answer: "Keep principal and rate the same, change the term, then compare both monthly EMI and total interest." },
  ],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function downloadAmortizationCSV(csvData: string, filename = "loan-amortization-schedule.csv"): void {
  const blob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function LoanEMICalculatorPage() {
  // Main Loan Inputs
  const [principal, setPrincipal] = useState<string>("1000000"); // 10 Lakhs
  const [annualRate, setAnnualRate] = useState<string>("8.5");
  const [tenureValue, setTenureValue] = useState<string>("20");
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>("years");
  const [startDate, setStartDate] = useState<string>("2025-01");
  const [currency, setCurrency] = useState<string>("INR");

  // Schedule View Mode
  const [scheduleView, setScheduleView] = useState<"yearly" | "monthly">("yearly");
  const [showSchedule, setShowSchedule] = useState<boolean>(true);
  const [showComparison, setShowComparison] = useState<boolean>(false);
  const [monthlyLimit, setMonthlyLimit] = useState<number>(36); // Initial display limit for performance

  // Comparison Loan Inputs
  const [compPrincipal, setCompPrincipal] = useState<string>("1000000");
  const [compAnnualRate, setCompAnnualRate] = useState<string>("8.0");
  const [compTenureValue, setCompTenureValue] = useState<string>("15");
  const [compTenureUnit] = useState<TenureUnit>("years");

  // Copy status
  const [copiedEMI, setCopiedEMI] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // Calculations
  // ---------------------------------------------------------------------------
  const resultObservation = useMemo(() => measureToolResult(() => {
    return calculateLoanEMI({
      principal: parseFloat(principal),
      annualRate: parseFloat(annualRate),
      tenureValue: parseFloat(tenureValue),
      tenureUnit,
      startDate: startDate ? `${startDate}-01` : undefined,
      currency,
    });
  }), [principal, annualRate, tenureValue, tenureUnit, startDate, currency]);
  const result: LoanCalculationResult = resultObservation.value;
  useToolResult("calculate", resultObservation, result.isValid ? "complete" : "invalid_input");

  const comparisonResultObservation = useMemo(() => measureToolResult(() => {
    if (!showComparison) return null;
    return compareLoans(
      {
        principal: parseFloat(principal),
        annualRate: parseFloat(annualRate),
        tenureValue: parseFloat(tenureValue),
        tenureUnit,
      },
      {
        principal: parseFloat(compPrincipal),
        annualRate: parseFloat(compAnnualRate),
        tenureValue: parseFloat(compTenureValue),
        tenureUnit: compTenureUnit,
      },
      currency
    );
  }), [
    showComparison,
    principal,
    annualRate,
    tenureValue,
    tenureUnit,
    compPrincipal,
    compAnnualRate,
    compTenureValue,
    compTenureUnit,
    currency,
  ]);
  const comparisonResult: LoanComparisonResult | null = comparisonResultObservation.value;
  useToolResult("compare", comparisonResultObservation, showComparison ? (comparisonResult !== null ? "complete" : "invalid_input") : false);

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------
  const handleReset = useCallback(() => {
    setPrincipal("");
    setAnnualRate("");
    setTenureValue("");
  }, []);

  const handleApplyPreset = useCallback(
    (preset: { p: string; r: string; t: string; unit: TenureUnit }) => {
      setPrincipal(preset.p);
      setAnnualRate(preset.r);
      setTenureValue(preset.t);
      setTenureUnit(preset.unit);
    },
    []
  );

  const copyEMIToClipboard = useCallback(async () => {
    if (!result.isValid) return;
    try {
      await copyToolText(result.formattedMonthlyEMI);
      setCopiedEMI(true);
      setTimeout(() => setCopiedEMI(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [result]);

  const copySummaryReport = useCallback(async () => {
    if (!result.isValid) return;
    try {
      const summaryText = [
        "--- Loan EMI Calculation Summary ---",
        `Loan Amount (Principal): ${result.formattedPrincipal}`,
        `Annual Interest Rate: ${result.formattedAnnualRate}`,
        `Loan Tenure: ${result.formattedTenure}`,
        `Monthly EMI: ${result.formattedMonthlyEMI}`,
        "",
        `Total Interest Payable: ${result.formattedTotalInterest} (${result.interestSharePercent.toFixed(1)}%)`,
        `Total Repayment Amount: ${result.formattedTotalRepayment}`,
        "",
        `Formula: ${result.formula}`,
        "",
        "Disclaimer: This calculation provides estimates for informational purposes only.",
      ].join("\n");

      await copyToolText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [result]);

  const handleDownloadCSV = useCallback(() => {
    if (!result.isValid || result.schedule.length === 0) return;
    const csvContent = exportAmortizationCSV(result.schedule, currency);
    downloadAmortizationCSV(csvContent, `loan-emi-schedule-${currency.toLowerCase()}.csv`);
  }, [result, currency]);

  // ---------------------------------------------------------------------------
  // Sidebar Content
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Loan Presets & Tips">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Currency Selector */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground flex items-center justify-between">
            <span>Currency</span>
            <span className="font-mono text-muted-foreground">{currency}</span>
          </label>
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-muted/30 p-1">
            {LOAN_CURRENCIES.map((c) => (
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
        </div>

        {/* Quick Loan Type Presets */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Quick Loan Presets</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {[
              {
                name: "Home Loan",
                p: "2500000",
                r: "8.5",
                t: "20",
                unit: "years" as TenureUnit,
                icon: Home,
                desc: "₹25 Lakhs @ 8.5% for 20 yrs",
              },
              {
                name: "Car Loan",
                p: "800000",
                r: "9.0",
                t: "5",
                unit: "years" as TenureUnit,
                icon: Car,
                desc: "₹8 Lakhs @ 9.0% for 5 yrs",
              },
              {
                name: "Personal Loan",
                p: "500000",
                r: "12.0",
                t: "3",
                unit: "years" as TenureUnit,
                icon: User,
                desc: "₹5 Lakhs @ 12.0% for 3 yrs",
              },
              {
                name: "Education Loan",
                p: "1000000",
                r: "10.5",
                t: "7",
                unit: "years" as TenureUnit,
                icon: GraduationCap,
                desc: "₹10 Lakhs @ 10.5% for 7 yrs",
              },
            ].map((p, idx) => {
              const Icon = p.icon;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(p)}
                  className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-card p-2.5 text-left transition-all hover:border-primary/50 hover:bg-muted/40"
                >
                  <Icon className="h-4 w-4 shrink-0 text-primary" />
                  <div className="flex-1 truncate">
                    <span className="block font-semibold text-foreground">{p.name}</span>
                    <span className="block text-[10px] text-muted-foreground">{p.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tips to Lower EMI */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            Smart Borrowing Tips
          </span>
          <div className="space-y-2 text-[11px] text-muted-foreground">
            <div>
              <strong className="text-foreground">Prepayments:</strong> Making periodic extra principal payments dramatically cuts total interest and tenure.
            </div>
            <div>
              <strong className="text-foreground">Tenure Impact:</strong> A 15-year loan instead of 20-year increases monthly EMI slightly but can save up to 40% in total interest.
            </div>
            <div>
              <strong className="text-foreground">Step-up EMI:</strong> If expecting salary raises, choose plans that increase repayments yearly.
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
      {/* ── Main Inputs Box ───────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-primary/10 p-1.5 text-primary-text">
              <Wallet className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">
              Loan Repayment Parameters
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {/* Principal Loan Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Loan Amount</span>
              <span className="text-[11px] font-normal text-muted-foreground">{currency}</span>
            </label>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="0"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                placeholder="e.g. 1000000"
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-12 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                {currency}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">Total borrowed principal amount.</p>
          </div>

          {/* Annual Interest Rate */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Annual Interest Rate
            </label>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="0"
                max="100"
                value={annualRate}
                onChange={(e) => setAnnualRate(e.target.value)}
                placeholder="e.g. 8.5"
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-8 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                %
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">Annual reducing interest rate.</p>
          </div>

          {/* Loan Tenure with Unit Toggle */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">
                Loan Tenure
              </label>
              <div className="flex rounded-md border border-border bg-muted/40 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setTenureUnit("years")}
                  className={`rounded px-1.5 py-0.5 font-medium transition-all ${
                    tenureUnit === "years"
                      ? "bg-card text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  Yr
                </button>
                <button
                  type="button"
                  onClick={() => setTenureUnit("months")}
                  className={`rounded px-1.5 py-0.5 font-medium transition-all ${
                    tenureUnit === "months"
                      ? "bg-card text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  Mo
                </button>
              </div>
            </div>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="1"
                value={tenureValue}
                onChange={(e) => setTenureValue(e.target.value)}
                placeholder={tenureUnit === "years" ? "e.g. 20" : "e.g. 240"}
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-14 text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground capitalize">
                {tenureUnit}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Total repayment duration.
            </p>
          </div>
        </div>

        {/* Optional Start Month */}
        <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between border-t border-border/60">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">
              First EMI Payment Month:
            </span>
            <input
              type="month"
              aria-label="First payment month"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <span className="text-[11px] text-muted-foreground">
            Payment Frequency: Monthly (Reducing Balance)
          </span>
        </div>
      </div>

      {/* ── Results Presentation ──────────────────────────────────────────── */}
      {result.isValid ? (
        <div className="space-y-6">
          {/* Main Highlights Card */}
          <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-xs space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Monthly Loan EMI
                </span>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                    {result.formattedMonthlyEMI}
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">
                    / month for {result.tenureMonths} months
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
                  onClick={copyEMIToClipboard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                >
                  {copiedEMI ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy EMI</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={copySummaryReport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span className="text-primary">Copied!</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Copy Summary</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 3 Metrics Strip */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  Principal Amount
                </span>
                <span className="text-lg sm:text-xl font-bold text-foreground">
                  {result.formattedPrincipal}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {result.principalSharePercent.toFixed(1)}% of total payment
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  Total Interest Payable
                </span>
                <span className="text-lg sm:text-xl font-bold text-amber-700 dark:text-amber-400">
                  {result.formattedTotalInterest}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {result.interestSharePercent.toFixed(1)}% of total payment
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground uppercase">
                  Total Repayment
                </span>
                <span className="text-lg sm:text-xl font-bold text-primary">
                  {result.formattedTotalRepayment}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Principal + Total Interest
                </span>
              </div>
            </div>

            {/* Visual Repayment Breakdown Progress Bar */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-primary">
                  Principal: {result.formattedPrincipal} ({result.principalSharePercent.toFixed(1)}%)
                </span>
                <span className="text-amber-700 dark:text-amber-400">
                  Interest: {result.formattedTotalInterest} ({result.interestSharePercent.toFixed(1)}%)
                </span>
              </div>
              <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-border/80 bg-muted">
                <div
                  className="bg-primary transition-all duration-300"
                  style={{ width: `${result.principalSharePercent}%` }}
                  title={`Principal: ${result.principalSharePercent.toFixed(1)}%`}
                />
                <div
                  className="bg-amber-500 transition-all duration-300"
                  style={{ width: `${result.interestSharePercent}%` }}
                  title={`Interest: ${result.interestSharePercent.toFixed(1)}%`}
                />
              </div>
            </div>
          </div>

          {/* ── Expandable Amortization Schedule ───────────────────────────────── */}
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between border-b border-border/80">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary-text">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Loan Amortization Schedule
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Month-by-month and year-wise breakdown of balance and interest.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Year-wise / Monthly Toggle */}
                <div className="grid grid-cols-2 rounded-xl border border-border bg-muted/40 p-1">
                  <button
                    type="button"
                    onClick={() => setScheduleView("yearly")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                      scheduleView === "yearly"
                        ? "bg-card text-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Yearly Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleView("monthly")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                      scheduleView === "monthly"
                        ? "bg-card text-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Monthly Schedule
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadCSV}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  aria-label="Amortization schedule"
                  aria-expanded={showSchedule}
                  onClick={() => setShowSchedule((prev) => !prev)}
                  className="p-1.5 text-muted-foreground hover:text-foreground"
                >
                  {showSchedule ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {showSchedule && (
              <div className="p-5 sm:p-6 space-y-4">
                {scheduleView === "yearly" ? (
                  /* ── Yearly Summary Table ── */
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border/80 text-muted-foreground">
                          <th className="pb-2.5 font-semibold">Year</th>
                          <th className="pb-2.5 font-semibold">Opening Balance</th>
                          <th className="pb-2.5 font-semibold">EMI Paid</th>
                          <th className="pb-2.5 font-semibold">Principal Repaid</th>
                          <th className="pb-2.5 font-semibold">Interest Paid</th>
                          <th className="pb-2.5 font-semibold">Closing Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50 font-mono">
                        {result.yearlySummary.map((yr) => (
                          <tr key={yr.yearNumber} className="hover:bg-muted/20">
                            <td className="py-2.5 font-sans font-medium text-foreground">
                              {yr.yearLabel}
                            </td>
                            <td className="py-2.5 text-muted-foreground">
                              {formatLoanCurrency(yr.openingBalance, currency)}
                            </td>
                            <td className="py-2.5 font-bold text-foreground">
                              {formatLoanCurrency(yr.totalEmiPaid, currency)}
                            </td>
                            <td className="py-2.5 text-primary font-semibold">
                              {formatLoanCurrency(yr.totalPrincipalPaid, currency)}
                            </td>
                            <td className="py-2.5 text-amber-700 dark:text-amber-400 font-semibold">
                              {formatLoanCurrency(yr.totalInterestPaid, currency)}
                            </td>
                            <td className="py-2.5 text-foreground font-semibold">
                              {formatLoanCurrency(yr.closingBalance, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  /* ── Monthly Schedule Table ── */
                  <div className="space-y-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border/80 text-muted-foreground">
                            <th className="pb-2.5 font-semibold">#</th>
                            <th className="pb-2.5 font-semibold">Date</th>
                            <th className="pb-2.5 font-semibold">Opening Balance</th>
                            <th className="pb-2.5 font-semibold">EMI</th>
                            <th className="pb-2.5 font-semibold">Principal</th>
                            <th className="pb-2.5 font-semibold">Interest</th>
                            <th className="pb-2.5 font-semibold">Closing Balance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50 font-mono">
                          {result.schedule.slice(0, monthlyLimit).map((pmt) => (
                            <tr key={pmt.paymentNumber} className="hover:bg-muted/20">
                              <td className="py-2 text-muted-foreground font-sans">
                                {pmt.paymentNumber}
                              </td>
                              <td className="py-2 font-sans font-medium text-foreground">
                                {pmt.paymentDate}
                              </td>
                              <td className="py-2 text-muted-foreground">
                                {formatLoanCurrency(pmt.openingBalance, currency)}
                              </td>
                              <td className="py-2 font-bold text-foreground">
                                {formatLoanCurrency(pmt.emi, currency)}
                              </td>
                              <td className="py-2 text-primary">
                                {formatLoanCurrency(pmt.principalComponent, currency)}
                              </td>
                              <td className="py-2 text-amber-700 dark:text-amber-400">
                                {formatLoanCurrency(pmt.interestComponent, currency)}
                              </td>
                              <td className="py-2 text-foreground font-semibold">
                                {formatLoanCurrency(pmt.closingBalance, currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination / Expand More Rows */}
                    {result.schedule.length > monthlyLimit && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          onClick={() => setMonthlyLimit((prev) => prev + 36)}
                          className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground shadow-xs hover:bg-muted"
                        >
                          Show Next 36 Months ({result.schedule.length - monthlyLimit} remaining)
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Loan Comparison Tool ───────────────────────────────────────────── */}
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowComparison((prev) => !prev)}
              className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-muted/30"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary-text">
                  <ArrowRightLeft className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Compare Two Loan Scenarios
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Evaluate different interest rates or tenures to see which saves more money.
                  </p>
                </div>
              </div>
              {showComparison ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {showComparison && (
              <div className="border-t border-border/80 p-5 sm:p-6 space-y-6 bg-muted/10">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {/* Scenario A Card */}
                  <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                    <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary-text">
                      Scenario A (Current Loan)
                    </span>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Principal:</span>
                        <span className="font-semibold text-foreground">{result.formattedPrincipal}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Interest Rate:</span>
                        <span className="font-semibold text-foreground">{result.formattedAnnualRate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tenure:</span>
                        <span className="font-semibold text-foreground">{result.formattedTenure}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-border/60">
                        <span className="font-semibold text-foreground">Monthly EMI:</span>
                        <span className="font-bold text-primary">{result.formattedMonthlyEMI}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-semibold text-foreground">Total Interest:</span>
                        <span className="font-bold text-amber-700 dark:text-amber-400">
                          {result.formattedTotalInterest}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Scenario B Card (Inputs) */}
                  <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
                      Scenario B (Alternative Loan)
                    </span>
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <label className="text-[10px] text-muted-foreground">Amount</label>
                          <input
                            type="number"
                            aria-label="Comparison loan amount"
                            value={compPrincipal}
                            onChange={(e) => setCompPrincipal(e.target.value)}
                            className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground">Rate (%)</label>
                          <input
                            type="number"
                            aria-label="Comparison annual interest rate"
                            value={compAnnualRate}
                            onChange={(e) => setCompAnnualRate(e.target.value)}
                            className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground">Tenure (Yrs)</label>
                          <input
                            type="number"
                            aria-label="Comparison term in years"
                            value={compTenureValue}
                            onChange={(e) => setCompTenureValue(e.target.value)}
                            className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground"
                          />
                        </div>
                      </div>

                      {comparisonResult && (
                        <div className="space-y-1 text-xs pt-1 border-t border-border/60">
                          <div className="flex justify-between">
                            <span className="font-semibold text-foreground">Monthly EMI:</span>
                            <span className="font-bold text-foreground">
                              {comparisonResult.scenarioB.formattedMonthlyEMI}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-semibold text-foreground">Total Interest:</span>
                            <span className="font-bold text-amber-700 dark:text-amber-400">
                              {comparisonResult.scenarioB.formattedTotalInterest}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Comparison Result Highlights */}
                {comparisonResult && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-2 text-xs">
                    <div className="font-semibold text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      Comparison Result
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      {comparisonResult.explanation}
                    </p>
                    <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">
                      <div>
                        <span className="text-[10px] text-muted-foreground block">EMI Difference:</span>
                        <span className="font-bold font-mono text-foreground">
                          {comparisonResult.formattedEmiDiff} / mo
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Interest Savings:</span>
                        <span className="font-bold font-mono text-amber-700 dark:text-amber-400">
                          {comparisonResult.formattedInterestDiff}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Total Repayment Diff:</span>
                        <span className="font-bold font-mono text-primary">
                          {comparisonResult.formattedRepaymentDiff}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Disclaimer Banner ── */}
          <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground space-y-1">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-muted-foreground" />
              Financial Estimation Disclaimer
            </span>
            <p>
              &ldquo;This calculator provides estimates for informational purposes only. Actual EMI, fees, interest calculation methods, taxes and repayment terms may vary depending on the lender and loan agreement.&rdquo;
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
            {result.error || "Please enter valid numeric parameters to compute the loan EMI."}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={loanEmiMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
