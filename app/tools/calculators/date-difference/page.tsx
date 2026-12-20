"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useCallback } from "react";
import {
  CalendarDays,
  Calendar,
  Plus,
  Minus,
  ArrowRightLeft,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Info,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  calculateDateDifference,
  performDateOperation,
  getCalendarShortcuts,
  getTodayDateParts,
  formatDateString,
  type DateCalculatorMode,
  type DateDifferenceResult,
  type DateOperationResult,
} from "@/src/components/tools/processors/calculators/date-difference";
import { BrowserDateCalculator } from "../browser-date-calculator";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const dateDifferenceMetadata: ToolMetadata = {
  id: "date-difference",
  name: "Date Difference Calculator",
  description:
    "Calculate the exact duration between two dates in years, months, and days. Add or subtract days, weeks, months, or years with precise calendar arithmetic and leap-year support.",
  category: "Calculators",
  categoryHref: "/tools?category=Calculators",
  icon: CalendarDays,
  badge: "Free",
  privacyNote:
    "All date calculations happen locally in your browser. No personal date information is uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Choose calculation mode",
      description:
        "Select 'Date Difference' to find the duration between two dates, or 'Add / Subtract' to calculate a future or past target date.",
    },
    {
      step: 2,
      title: "Select dates or duration",
      description:
        "Pick dates using the calendar input or quick shortcut chips (Today, Tomorrow, Start/End of Month or Year).",
    },
    {
      step: 3,
      title: "Inspect breakdown & copy",
      description:
        "View the exact calendar breakdown in years, months, days, total weeks, and estimated hours, then copy the result with one click.",
    },
  ],
  features: [
    {
      title: "True Calendar Arithmetic",
      description:
        "Accurately handles leap years (Feb 29), varying month lengths (28 to 31 days), and month-end clamping without timezone drift.",
      icon: CalendarDays,
    },
    {
      title: "3 Calculation Modes",
      description:
        "Compare two dates, add duration (days, weeks, months, years), or subtract duration to pinpoint past or future calendar dates.",
      icon: Plus,
    },
    {
      title: "Inclusive Days Option",
      description:
        "Easily toggle whether to include or exclude the end date when calculating total days for legal, rental, or project timelines.",
      icon: CheckCircle2,
    },
    {
      title: "Browser-Based Processing",
      description:
        "Computations execute entirely within your browser memory. No calendar events, dates, or personal data are ever uploaded.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "How is the calendar difference between two dates calculated?",
      answer:
        "The calculator computes full calendar years, remaining whole calendar months based on each specific month's length, and remaining days. Total days are determined by exact calendar day counting rather than rough 365-day approximations.",
    },
    {
      question: "What is the difference between including and excluding the end date?",
      answer:
        "By default, standard calendar intervals exclude the end date (e.g. from Monday to Tuesday is 1 day). If you check 'Include end date', both the start day and the end day are counted (Monday to Tuesday counts as 2 days), which is common in hotel stays, car rentals, and contract periods.",
    },
    {
      question: "How does adding a month to January 31 work?",
      answer:
        "The calculator employs standard month-end clamping. Adding 1 month to January 31 yields the last valid day of February (February 28 in non-leap years or February 29 in leap years), rather than overflowing into March.",
    },
    {
      question: "Can I enter dates across different centuries or leap years?",
      answer:
        "Yes! The calculator supports any Gregorian calendar date from year 1000 to 9999, fully respecting standard 4-year and 400-year leap-year rules.",
    },
    {
      question: "Why are hours and minutes marked as estimates?",
      answer:
        "Because calendar date inputs do not specify a time of day, hours and minutes are estimated assuming full 24-hour days starting from midnight.",
    },
    { question: "Which option gives the nights between check-in and checkout?", answer: "For nights, compare the elapsed calendar dates without counting the checkout day as a separate night." },
    { question: "Does the calculator remove weekends or local holidays?", answer: "Do not read a calendar-day total as a count of working days. Apply the relevant workday and holiday calendar separately." },
    { question: "Which dates should I enter for a deadline that includes the last day?", answer: "Enter the dates shown in the instructions and use the inclusive option if they say both endpoints count." },
    { question: "Why do one month and 30 days give different results?", answer: "Calendar months vary in length. Use the month-based result for calendar anniversaries and days for a fixed-day interval." },
    { question: "How do I calculate a date a set number of days from now?", answer: "Use the date adjustment controls and check whether the instructions refer to calendar days or business days." },
  ],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getInitialToday(): string {
  return formatDateString(getTodayDateParts());
}

// ---------------------------------------------------------------------------
// Inner Component
// ---------------------------------------------------------------------------

function DateDifferenceContent() {
  const [mode, setMode] = useState<DateCalculatorMode>("difference");

  // Mode 1: Difference states
  const [startDate, setStartDate] = useState<string>("2025-01-01");
  const [endDate, setEndDate] = useState<string>(getInitialToday);
  const [includeEndDate, setIncludeEndDate] = useState<boolean>(false);

  // Mode 2 & 3: Add / Subtract states
  const [baseDate, setBaseDate] = useState<string>(getInitialToday);
  const [years, setYears] = useState<string>("");
  const [months, setMonths] = useState<string>("");
  const [weeks, setWeeks] = useState<string>("");
  const [days, setDays] = useState<string>("30");

  // Copy status
  const [copiedResult, setCopiedResult] = useState<boolean>(false);
  const [copiedBreakdown, setCopiedBreakdown] = useState<boolean>(false);

  // Calendar Shortcuts based on today
  const shortcuts = useMemo(() => {
    return getCalendarShortcuts();
  }, []);

  // ---------------------------------------------------------------------------
  // Calculations
  // ---------------------------------------------------------------------------
  const differenceResultObservation = useMemo(() => measureToolResult(() => {
    return calculateDateDifference({
      startDateStr: startDate,
      endDateStr: endDate,
      includeEndDate,
    });
  }), [startDate, endDate, includeEndDate]);
  const differenceResult: DateDifferenceResult = differenceResultObservation.value;
  useToolResult("calculate", differenceResultObservation, mode === "difference" ? (differenceResult.isValid ? "complete" : "invalid_input") : false);

  const operationResultObservation = useMemo(() => measureToolResult(() => {
    return performDateOperation({
      startDateStr: baseDate,
      operation: mode === "subtract" ? "subtract" : "add",
      years: parseFloat(years) || 0,
      months: parseFloat(months) || 0,
      weeks: parseFloat(weeks) || 0,
      days: parseFloat(days) || 0,
    });
  }), [mode, baseDate, years, months, weeks, days]);
  const operationResult: DateOperationResult = operationResultObservation.value;
  useToolResult("calculate", operationResultObservation, mode !== "difference" ? (operationResult.isValid ? "complete" : "invalid_input") : false);

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  const handleSwapDates = useCallback(() => {
    setStartDate(endDate);
    setEndDate(startDate);
  }, [startDate, endDate]);

  const handleReset = useCallback(() => {
    if (mode === "difference") {
      setStartDate(formatDateString(getTodayDateParts()));
      setEndDate(formatDateString(getTodayDateParts()));
      setIncludeEndDate(false);
    } else {
      setBaseDate(formatDateString(getTodayDateParts()));
      setYears("");
      setMonths("");
      setWeeks("");
      setDays("");
    }
  }, [mode]);

  const copyResultToClipboard = useCallback(async () => {
    const textToCopy =
      mode === "difference"
        ? differenceResult.formattedDifference
        : operationResult.formattedResultingDate;
    if (!textToCopy) return;

    try {
      await copyToolText(textToCopy);
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [mode, differenceResult, operationResult]);

  const copyDetailedBreakdown = useCallback(async () => {
    try {
      let report = "";
      if (mode === "difference") {
        if (!differenceResult.isValid) return;
        report = [
          "--- Date Difference Calculation Report ---",
          `Start Date: ${differenceResult.formattedStartDate} (${differenceResult.startDayOfWeek})`,
          `End Date: ${differenceResult.formattedEndDate} (${differenceResult.endDayOfWeek})`,
          `Exact Difference: ${differenceResult.formattedDifference}`,
          "",
          `Total Days: ${differenceResult.totalDays.toLocaleString()} days${includeEndDate ? " (inclusive of end date)" : ""}`,
          `Total Weeks: ${differenceResult.totalWeeks.toLocaleString()} weeks, ${differenceResult.remainingDays} days`,
          `Total Months: ~${differenceResult.totalMonths} months`,
          `Estimated Hours: ${differenceResult.estimatedHours.toLocaleString()} hours`,
          `Estimated Minutes: ${differenceResult.estimatedMinutes.toLocaleString()} minutes`,
          "",
          `Explanation: ${differenceResult.explanation}`,
        ].join("\n");
      } else {
        if (!operationResult.isValid) return;
        report = [
          `--- Date ${mode === "add" ? "Addition" : "Subtraction"} Report ---`,
          `Original Date: ${operationResult.formattedOriginalDate}`,
          `Operation: ${mode === "add" ? "Add" : "Subtract"} ${operationResult.explanation}`,
          `Resulting Date: ${operationResult.formattedResultingDate} (${operationResult.resultingDayOfWeek})`,
          `ISO Date: ${operationResult.dateString}`,
        ].join("\n");
      }

      await copyToolText(report);
      setCopiedBreakdown(true);
      setTimeout(() => setCopiedBreakdown(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [mode, differenceResult, operationResult, includeEndDate]);

  // ---------------------------------------------------------------------------
  // Sidebar Content
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Shortcuts & Reference">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Calendar Shortcuts */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Calendar Shortcuts</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {shortcuts.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  if (mode === "difference") {
                    setEndDate(sc.date);
                  } else {
                    setBaseDate(sc.date);
                  }
                }}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-card p-2 text-left transition-all hover:border-primary/50 hover:bg-muted/40"
              >
                <span className="font-medium text-foreground">{sc.label}</span>
                <span className="font-mono text-[10px] text-muted-foreground">{sc.date}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Calendar Rules Reference */}
        <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            Calendar Rules
          </span>
          <div className="space-y-1.5 text-[11px] text-muted-foreground">
            <div>
              <strong className="text-foreground">Month-End Clamping:</strong> Adding 1 month to Jan 31 clamps to Feb 28 (or Feb 29 in leap years), preventing overflow into March.
            </div>
            <div>
              <strong className="text-foreground">Leap Years:</strong> A year divisible by 4 is a leap year, except century years unless divisible by 400 (e.g. 2000 is a leap year, 1900 is not).
            </div>
            <div>
              <strong className="text-foreground">Inclusive Counting:</strong> Counting from Day 1 to Day 1 counts as 1 full calendar day when end date is included.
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
      {/* ── Mode Segmented Control ───────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-2 shadow-xs">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setMode("difference")}
            className={`flex items-center justify-center gap-2 rounded-xl p-2.5 text-center text-xs font-medium transition-all ${
              mode === "difference"
                ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Date Difference</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("add")}
            className={`flex items-center justify-center gap-2 rounded-xl p-2.5 text-center text-xs font-medium transition-all ${
              mode === "add"
                ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>Add to Date</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("subtract")}
            className={`flex items-center justify-center gap-2 rounded-xl p-2.5 text-center text-xs font-medium transition-all ${
              mode === "subtract"
                ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Minus className="h-4 w-4" />
            <span>Subtract from Date</span>
          </button>
        </div>
      </div>

      {/* ── Inputs Card ───────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-primary/10 p-1.5 text-primary-text">
              <Calendar className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">
              {mode === "difference" && "Calculate Duration Between Two Dates"}
              {mode === "add" && "Add Duration to a Starting Date"}
              {mode === "subtract" && "Subtract Duration from a Starting Date"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {mode === "difference" && (
              <button
                type="button"
                onClick={handleSwapDates}
                title="Swap Start and End Dates"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ArrowRightLeft className="h-3 w-3" />
                <span className="hidden sm:inline">Swap Dates</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* ── Mode 1 Inputs: Date Difference ── */}
        {mode === "difference" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Start Date */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    Start Date
                  </label>
                  <button
                    type="button"
                    onClick={() => setStartDate(formatDateString(getTodayDateParts()))}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Today
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="date"
                    aria-label="Start date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {differenceResult.isValid ? `${differenceResult.startDayOfWeek}` : "Select starting calendar date"}
                </span>
              </div>

              {/* End Date */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    End Date
                  </label>
                  <button
                    type="button"
                    onClick={() => setEndDate(formatDateString(getTodayDateParts()))}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Today
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="date"
                    aria-label="End date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {differenceResult.isValid ? `${differenceResult.endDayOfWeek}` : "Select ending calendar date"}
                </span>
              </div>
            </div>

            {/* Include End Date Checkbox */}
            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeEndDate}
                  onChange={(e) => setIncludeEndDate(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <span className="text-xs font-medium text-foreground">
                  Include end date in calculation (+1 day)
                </span>
              </label>
              <p className="text-[11px] text-muted-foreground pl-6">
                Useful when counting total days worked, rental days, or billable calendar intervals.
              </p>
            </div>
          </div>
        )}

        {/* ── Mode 2 & 3 Inputs: Add / Subtract Duration ── */}
        {(mode === "add" || mode === "subtract") && (
          <div className="space-y-5">
            {/* Starting Date */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">
                  Starting Date
                </label>
                <button
                  type="button"
                  onClick={() => setBaseDate(formatDateString(getTodayDateParts()))}
                  className="text-[11px] font-semibold text-primary hover:underline"
                >
                  Today
                </button>
              </div>
              <input
                type="date"
                aria-label="Base date"
                value={baseDate}
                onChange={(e) => setBaseDate(e.target.value)}
                className="h-11 w-full max-w-sm rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* 4 Duration Inputs */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">
                Duration to {mode === "add" ? "Add" : "Subtract"}
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Years</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label="Years to adjust"
                    value={years}
                    onChange={(e) => setYears(e.target.value)}
                    placeholder="0"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Months</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label="Months to adjust"
                    value={months}
                    onChange={(e) => setMonths(e.target.value)}
                    placeholder="0"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Weeks</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label="Weeks to adjust"
                    value={weeks}
                    onChange={(e) => setWeeks(e.target.value)}
                    placeholder="0"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Days</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label="Days to adjust"
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    placeholder="0"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Quick Duration Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                { label: "+7 Days", d: "7", w: "", m: "", y: "" },
                { label: "+14 Days", d: "14", w: "", m: "", y: "" },
                { label: "+30 Days", d: "30", w: "", m: "", y: "" },
                { label: "+90 Days", d: "90", w: "", m: "", y: "" },
                { label: "+6 Months", d: "", w: "", m: "6", y: "" },
                { label: "+1 Year", d: "", w: "", m: "", y: "1" },
              ].map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setDays(p.d);
                    setWeeks(p.w);
                    setMonths(p.m);
                    setYears(p.y);
                  }}
                  className="rounded-lg border border-border/80 bg-muted/30 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Results Presentation ──────────────────────────────────────────── */}
      {mode === "difference" ? (
        differenceResult.isValid ? (
          <div className="space-y-5">
            {/* Primary Difference Highlights Card */}
            <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-xs space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Exact Calendar Difference
                  </span>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                      {differenceResult.formattedDifference}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground font-mono">
                    Total: {differenceResult.totalDays.toLocaleString()} days ({differenceResult.totalWeeks.toLocaleString()} weeks, {differenceResult.remainingDays} days)
                  </p>
                </div>

                {/* Actions */}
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
                        <span>Copy Difference</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={copyDetailedBreakdown}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                  >
                    {copiedBreakdown ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-primary" />
                        <span className="text-primary">Copied!</span>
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

              {/* Reverse Range Warning */}
              {differenceResult.isReversed && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                  <span>
                    Note: The end date is earlier than the start date. The difference represents the elapsed interval between them.
                  </span>
                </div>
              )}

              {/* 3 Metric Cards: Years, Months, Days */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="flex flex-col items-center justify-center rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                  <span className="text-2xl sm:text-4xl font-extrabold tracking-tight text-primary">
                    {differenceResult.years}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-muted-foreground uppercase">
                    Years
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                  <span className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                    {differenceResult.months}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-muted-foreground uppercase">
                    Months
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl bg-card border border-border/80 p-3.5 text-center shadow-2xs">
                  <span className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                    {differenceResult.days}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-muted-foreground uppercase">
                    Days
                  </span>
                </div>
              </div>
            </div>

            {/* Additional Aggregate Statistics Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">Total Days</span>
                <span className="text-lg font-bold text-foreground">
                  {differenceResult.totalDays.toLocaleString()}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {includeEndDate ? "End date included" : "End date excluded"}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">Total Weeks</span>
                <span className="text-lg font-bold text-foreground">
                  {differenceResult.totalWeeks.toLocaleString()}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  + {differenceResult.remainingDays} days
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">Estimated Hours</span>
                <span className="text-lg font-bold text-foreground">
                  {differenceResult.estimatedHours.toLocaleString()}
                </span>
                <span className="text-[10px] text-muted-foreground">Full 24-hr days</span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">Estimated Minutes</span>
                <span className="text-lg font-bold text-foreground">
                  {differenceResult.estimatedMinutes.toLocaleString()}
                </span>
                <span className="text-[10px] text-muted-foreground">60 min / hr</span>
              </div>
            </div>

            {/* Explanation Note */}
            <div className="rounded-xl border border-border/80 bg-muted/20 p-4 text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-primary" />
                Interval Breakdown
              </span>
              <p>{differenceResult.explanation}</p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <h2 className="text-sm font-semibold">Calculation Notice</h2>
            </div>
            <p className="text-xs text-destructive/90 leading-relaxed">
              {differenceResult.error || "Please enter valid calendar dates to calculate difference."}
            </p>
          </div>
        )
      ) : (
        /* ── Mode 2 & 3: Add / Subtract Result ── */
        operationResult.isValid ? (
          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-xs space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Resulting Target Date
                  </span>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                      {operationResult.formattedResultingDate}
                    </span>
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary-text">
                      {operationResult.resultingDayOfWeek}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground font-mono">
                    ISO Date: {operationResult.dateString}
                  </p>
                </div>

                {/* Actions */}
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
                        <span>Copy Date</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={copyDetailedBreakdown}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                  >
                    {copiedBreakdown ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-primary" />
                        <span className="text-primary">Copied!</span>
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

              {/* Transformation Visual Row */}
              <div className="flex flex-col gap-2 rounded-xl bg-card border border-border/80 p-4 sm:flex-row sm:items-center sm:justify-between text-xs font-mono">
                <div>
                  <span className="text-muted-foreground block text-[10px] font-sans">Starting Date:</span>
                  <span className="font-semibold text-foreground">{operationResult.formattedOriginalDate}</span>
                </div>
                <div className="flex items-center gap-1.5 font-sans font-bold text-primary">
                  <span>{mode === "add" ? "+ Add" : "- Subtract"} Duration</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] font-sans">Target Date:</span>
                  <span className="font-semibold text-foreground">{operationResult.formattedResultingDate} ({operationResult.resultingDayOfWeek})</span>
                </div>
              </div>
            </div>

            {/* Explanation Note */}
            <div className="rounded-xl border border-border/80 bg-muted/20 p-4 text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-primary" />
                Calculation Explanation
              </span>
              <p>{operationResult.explanation}</p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <h2 className="text-sm font-semibold">Calculation Notice</h2>
            </div>
            <p className="text-xs text-destructive/90 leading-relaxed">
              {operationResult.error || "Please enter valid starting date and duration."}
            </p>
          </div>
        )
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={dateDifferenceMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}

// ---------------------------------------------------------------------------
// Exported Page Component
// ---------------------------------------------------------------------------

export default function DateDifferenceCalculatorPage() {
  return (
    <BrowserDateCalculator tool={dateDifferenceMetadata}>
      <DateDifferenceContent />
    </BrowserDateCalculator>
  );
}
