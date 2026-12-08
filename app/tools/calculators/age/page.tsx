"use client";

import { BrowserDateCalculator } from "../browser-date-calculator";
import React, { useState, useMemo, useCallback } from "react";
import {
  Cake,
  Calendar,
  CalendarDays,
  Clock,
  Gift,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  CalendarCheck,
  Hourglass,
  Info,
  PartyPopper,
  AlertCircle,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  calculateAge,
  calculateDateDifference,
  formatDateString,
  getTodayDateParts,
  getDayOfWeek,
  parseDateString,
  type AgeResult,
  type DateDifferenceResult,
} from "@/src/components/tools/processors/calculators/age";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const ageCalculatorMetadata: ToolMetadata = {
  id: "age",
  name: "Age Calculator",
  description:
    "Calculate your exact age in years, months, and days from your birth date. Discover your next birthday countdown, total days lived, and estimated hours and minutes.",
  category: "Calculators",
  categoryHref: "/tools?category=Calculators",
  icon: Cake,
  badge: "Free",
  privacyNote:
    "Your dates are calculated locally in your browser. No personal information is uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Enter your date of birth",
      description:
        "Select your year, month, and day of birth using the calendar picker or enter it in YYYY-MM-DD format.",
    },
    {
      step: 2,
      title: "Set calculation reference date",
      description:
        "The calculator defaults to today's date. You can change this to see your age at any historical or future milestone.",
    },
    {
      step: 3,
      title: "Explore exact age & statistics",
      description:
        "View your exact calendar age in years, months, and days, next birthday countdown, and total lifetime metrics.",
    },
  ],
  features: [
    {
      title: "True Calendar Arithmetic",
      description:
        "Accurately accounts for leap years, varying month lengths (28, 29, 30, 31 days), and month-end dates instead of rough 365-day approximations.",
      icon: CalendarCheck,
    },
    {
      title: "Next Birthday Countdown",
      description:
        "Displays the exact days remaining until your next birthday, the day of the week it falls on, and celebrates birthdays happening today.",
      icon: Gift,
    },
    {
      title: "Comprehensive Life Metrics",
      description:
        "View total completed months, weeks, days, and estimated hours, minutes, and seconds lived.",
      icon: Hourglass,
    },
    {
      title: "Browser-Based Processing",
      description:
        "All date operations are computed locally in your browser. No birth dates or personal data are ever uploaded or saved.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "How is exact age calculated with months and days?",
      answer:
        "The calculator performs precise calendar arithmetic. It determines completed calendar years, then remaining full calendar months taking into account each specific month's length, and finally remaining days. This is far more accurate than dividing total milliseconds by 365.25.",
    },
    {
      question: "How are February 29 leap year birthdays handled?",
      answer:
        "For leap-year babies born on February 29, birthdays fall on February 29 in leap years. In non-leap years, the calculator follows the standard convention of celebrating the birthday on February 28, keeping the countdown accurate.",
    },
    {
      question: "Can I calculate my age on a past or future date?",
      answer:
        "Yes! Change the 'Calculate age as of' field to any past date (after your birth date) or future date. This is great for finding how old you were when a historical event took place or how old you will be at retirement.",
    },
    {
      question: "Why are hours, minutes, and seconds marked as estimates?",
      answer:
        "Unless an exact time of birth (e.g. 14:35 UTC) is known, time estimates assume a midnight baseline. Timezone differences and Daylight Saving Time adjustments can shift exact hours slightly.",
    },
    {
      question: "Is my birth date saved or tracked?",
      answer:
        "No. All computations occur entirely inside your browser's JavaScript engine. iUseDaily never transmits, stores, or logs your birth date.",
    },
  ],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getInitialToday(): string {
  return formatDateString(getTodayDateParts());
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

function AgeCalculatorContent() {
  // Input states
  const [dob, setDob] = useState<string>("2000-01-15");
  const [asOfDate, setAsOfDate] = useState<string>(getInitialToday);

  // Expandable secondary feature: Date difference
  const [showDateDifference, setShowDateDifference] = useState<boolean>(false);
  const [diffDate1, setDiffDate1] = useState<string>("2020-01-01");
  const [diffDate2, setDiffDate2] = useState<string>(getInitialToday);

  // Copy status indicators
  const [copiedAge, setCopiedAge] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [copiedDiff, setCopiedDiff] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // Calculations
  // ---------------------------------------------------------------------------
  const ageResult: AgeResult = useMemo(() => {
    return calculateAge(dob, asOfDate);
  }, [dob, asOfDate]);

  const diffResult: DateDifferenceResult = useMemo(() => {
    return calculateDateDifference(diffDate1, diffDate2);
  }, [diffDate1, diffDate2]);

  // Day of week born
  const dayBorn = useMemo(() => {
    const parts = parseDateString(dob);
    return parts ? getDayOfWeek(parts) : null;
  }, [dob]);

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  const handleReset = useCallback(() => {
    setDob("");
    setAsOfDate(formatDateString(getTodayDateParts()));
  }, []);

  const handleSetToday = useCallback(() => {
    setAsOfDate(formatDateString(getTodayDateParts()));
  }, []);

  const copyAgeToClipboard = useCallback(async () => {
    if (!ageResult.isValid) return;
    try {
      await navigator.clipboard.writeText(
        `Age: ${ageResult.years} years, ${ageResult.months} months, ${ageResult.days} days (${ageResult.totalDays.toLocaleString()} days total)`
      );
      setCopiedAge(true);
      setTimeout(() => setCopiedAge(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [ageResult]);

  const copyDetailedSummary = useCallback(async () => {
    if (!ageResult.isValid) return;
    try {
      const summaryText = [
        "--- Age Calculator Summary ---",
        `Date of Birth: ${dob}`,
        `Calculated As of: ${asOfDate}`,
        `Exact Age: ${ageResult.formattedAge}`,
        "",
        "--- Life Statistics ---",
        `Completed Years: ${ageResult.totalCompletedYears.toLocaleString()}`,
        `Completed Months: ${ageResult.totalCompletedMonths.toLocaleString()}`,
        `Total Weeks: ${ageResult.totalWeeks.toLocaleString()} weeks, ${ageResult.remainingDaysInWeek} days`,
        `Total Days: ${ageResult.totalDays.toLocaleString()} days`,
        `Estimated Hours: ${ageResult.estimatedHours.toLocaleString()} hours`,
        `Estimated Minutes: ${ageResult.estimatedMinutes.toLocaleString()} minutes`,
        `Estimated Seconds: ${ageResult.estimatedSeconds.toLocaleString()} seconds`,
        "",
        "--- Next Birthday ---",
        ageResult.isBirthdayToday
          ? "🎉 Today is your Birthday!"
          : `Next Birthday: ${ageResult.formattedNextBirthdayDate} (${ageResult.nextBirthdayDayOfWeek})`,
        ageResult.isBirthdayToday
          ? `Turned Age: ${ageResult.turningAge}`
          : `Days Remaining: ${ageResult.daysUntilNextBirthday} days (Turning ${ageResult.turningAge})`,
      ].join("\n");

      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [ageResult, dob, asOfDate]);

  const copyDateDifference = useCallback(async () => {
    if (!diffResult.isValid) return;
    try {
      await navigator.clipboard.writeText(
        `Date Difference: ${diffResult.formattedDifference} (${diffResult.totalDays.toLocaleString()} days)`
      );
      setCopiedDiff(true);
      setTimeout(() => setCopiedDiff(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [diffResult]);

  // ---------------------------------------------------------------------------
  // Sidebar Content
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Age Presets & Notes">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Quick Presets */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Sample Birth Dates</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {[
              { label: "Millennial (1995)", date: "1995-07-22" },
              { label: "Turn of Century (2000)", date: "2000-01-01" },
              { label: "Leap Year Baby (Feb 29)", date: "2000-02-29" },
              { label: "Gen Z (2005)", date: "2005-09-18" },
              { label: "18th Birthday (2008)", date: "2008-01-15" },
            ].map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setDob(preset.date)}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-card p-2.5 text-left transition-all hover:border-primary/50 hover:bg-muted/40"
              >
                <span className="font-medium text-foreground">{preset.label}</span>
                <span className="font-mono text-[10px] text-muted-foreground">{preset.date}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Born on Day of Week Card */}
        {dayBorn && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
              Day of the Week Born
            </span>
            <div className="text-base font-bold text-foreground">
              {dayBorn}
            </div>
            <p className="text-[11px] text-muted-foreground">
              You entered the world on a {dayBorn}.
            </p>
          </div>
        )}

        {/* Milestone Thresholds */}
        {ageResult.isValid && (
          <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Life Milestones
            </span>
            <div className="space-y-1.5 text-[11px] text-muted-foreground">
              <div className="flex justify-between">
                <span>10,000 Days:</span>
                <span className="font-medium text-foreground">
                  {ageResult.totalDays >= 10000 ? "Achieved 🎉" : `${(10000 - ageResult.totalDays).toLocaleString()} days to go`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>15,000 Days:</span>
                <span className="font-medium text-foreground">
                  {ageResult.totalDays >= 15000 ? "Achieved 🎉" : `${(15000 - ageResult.totalDays).toLocaleString()} days to go`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>1 Billion Seconds:</span>
                <span className="font-medium text-foreground">
                  {ageResult.estimatedSeconds >= 1000000000 ? "Achieved 🎉 (~31.7 yrs)" : "Upcoming at ~31.7 yrs"}
                </span>
              </div>
            </div>
          </div>
        )}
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
              <Cake className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">
              Calculate Your Exact Age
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Date of Birth Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Date of Birth</span>
              <span className="text-[11px] font-normal text-muted-foreground">Required</span>
            </label>
            <div className="relative">
              <input
                type="date"
                aria-label="Date of birth"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                max={asOfDate || undefined}
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Select your birth year, month, and day.
            </p>
          </div>

          {/* Reference Date Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">
                Calculate Age As Of
              </label>
              <button
                type="button"
                onClick={handleSetToday}
                className="text-[11px] font-semibold text-primary hover:underline"
              >
                Today
              </button>
            </div>
            <div className="relative">
              <input
                type="date"
                aria-label="Reference date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                min={dob || undefined}
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Defaults to today. Change to calculate age at any date.
            </p>
          </div>
        </div>
      </div>

      {/* ── Results Presentation ──────────────────────────────────────────── */}
      {ageResult.isValid ? (
        <div className="space-y-6">
          {/* Primary Age Result Card */}
          <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-xs space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Your Exact Age
                </span>
                <p className="mt-1 text-sm font-medium text-foreground/80">
                  You are <strong className="text-foreground">{ageResult.formattedAge}</strong>.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyAgeToClipboard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                >
                  {copiedAge ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Age</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={copyDetailedSummary}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span className="text-primary">Copied Summary!</span>
                    </>
                  ) : (
                    <>
                      <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Copy Summary</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Large 3-Part Age Stat Displays */}
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col items-center justify-center rounded-xl bg-card border border-border/80 p-4 text-center shadow-2xs">
                <span className="text-3xl sm:text-5xl font-extrabold tracking-tight text-primary">
                  {ageResult.years}
                </span>
                <span className="mt-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Years
                </span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl bg-card border border-border/80 p-4 text-center shadow-2xs">
                <span className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                  {ageResult.months}
                </span>
                <span className="mt-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Months
                </span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl bg-card border border-border/80 p-4 text-center shadow-2xs">
                <span className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                  {ageResult.days}
                </span>
                <span className="mt-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Days
                </span>
              </div>
            </div>
          </div>

          {/* Next Birthday Banner / Countdown Card */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            {ageResult.isBirthdayToday ? (
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 dark:text-amber-400">
                  <PartyPopper className="h-6 w-6" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                    Happy Birthday! 🎉
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Today is your birthday! You officially turned{" "}
                    <strong className="text-foreground">{ageResult.turningAge}</strong> years old today!
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-text">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Next Birthday
                    </h3>
                    <p className="text-sm font-bold text-foreground">
                      {ageResult.formattedNextBirthdayDate} ({ageResult.nextBirthdayDayOfWeek})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Turning <strong className="text-foreground">{ageResult.turningAge}</strong> years old
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto rounded-xl bg-muted/50 px-3.5 py-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold text-foreground">
                    {ageResult.daysUntilNextBirthday}{" "}
                    {ageResult.daysUntilNextBirthday === 1 ? "day" : "days"} remaining
                  </span>
                </div>
              </div>
            )}

            {/* Leap Year Note */}
            {ageResult.leapYearBirthdayNote && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-muted/40 p-2.5 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary" />
                <span>{ageResult.leapYearBirthdayNote}</span>
              </div>
            )}
          </div>

          {/* Lifetime Statistics Grid */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Lifetime Age Statistics
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Completed Years
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalCompletedYears.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Completed Months
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalCompletedMonths.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Total Weeks
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalWeeks.toLocaleString()}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  + {ageResult.remainingDaysInWeek} {ageResult.remainingDaysInWeek === 1 ? "day" : "days"}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Total Days
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalDays.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Estimated Sub-Day Statistics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-0.5 rounded-xl border border-border/80 bg-muted/20 p-3">
                <span className="text-[10px] font-medium text-muted-foreground">
                  Estimated Hours
                </span>
                <span className="text-base font-semibold text-foreground">
                  {ageResult.estimatedHours.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl border border-border/80 bg-muted/20 p-3">
                <span className="text-[10px] font-medium text-muted-foreground">
                  Estimated Minutes
                </span>
                <span className="text-base font-semibold text-foreground">
                  {ageResult.estimatedMinutes.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl border border-border/80 bg-muted/20 p-3">
                <span className="text-[10px] font-medium text-muted-foreground">
                  Estimated Seconds
                </span>
                <span className="text-base font-semibold text-foreground">
                  {ageResult.estimatedSeconds.toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-0.5">
              <Info className="h-3 w-3 text-muted-foreground shrink-0" />
              Hours, minutes and seconds are estimates calculated from full calendar days.
            </p>
          </div>
        </div>
      ) : (
        /* Error Display */
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <h2 className="text-sm font-semibold">Calculation Notice</h2>
          </div>
          <p className="text-xs text-destructive/90 leading-relaxed">
            {ageResult.error || "Please enter valid dates to calculate your age."}
          </p>
        </div>
      )}

      {/* ── Expandable Date Difference Tool ─────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDateDifference((prev) => !prev)}
          className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-muted/30"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-foreground">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-semibold text-foreground">
                Date Difference Calculator
              </span>
              <p className="text-xs text-muted-foreground">
                Compare any two calendar dates to find exact difference in years, months, and days.
              </p>
            </div>
          </div>
          {showDateDifference ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {showDateDifference && (
          <div className="border-t border-border/80 p-5 sm:p-6 space-y-5 bg-muted/10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Start Date</label>
                <input
                  type="date"
                  aria-label="Start date"
                  value={diffDate1}
                  onChange={(e) => setDiffDate1(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">End Date</label>
                <input
                  type="date"
                  aria-label="End date"
                  value={diffDate2}
                  onChange={(e) => setDiffDate2(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {diffResult.isValid && (
              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Exact Difference
                  </span>
                  <button
                    type="button"
                    onClick={copyDateDifference}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    {copiedDiff ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Difference</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="text-xl font-bold text-foreground">
                  {diffResult.formattedDifference}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 sm:grid-cols-3">
                  <div>
                    <span className="block font-medium text-foreground">
                      {diffResult.totalDays.toLocaleString()}
                    </span>
                    <span>Total Days</span>
                  </div>
                  <div>
                    <span className="block font-medium text-foreground">
                      {diffResult.totalWeeks.toLocaleString()} weeks, {diffResult.remainingDays} days
                    </span>
                    <span>Weeks</span>
                  </div>
                  {diffResult.isReversed && (
                    <div className="col-span-2 sm:col-span-1 text-amber-700 dark:text-amber-400">
                      <span>(Start date was after end date; interval reversed)</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={ageCalculatorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}

export default function AgeCalculatorPage() {
  return (
    <BrowserDateCalculator tool={ageCalculatorMetadata}>
      <AgeCalculatorContent />
    </BrowserDateCalculator>
  );
}
                    <p className="text-sm font-bold text-foreground">
                      {ageResult.formattedNextBirthdayDate} ({ageResult.nextBirthdayDayOfWeek})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Turning <strong className="text-foreground">{ageResult.turningAge}</strong> years old
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto rounded-xl bg-muted/50 px-3.5 py-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold text-foreground">
                    {ageResult.daysUntilNextBirthday}{" "}
                    {ageResult.daysUntilNextBirthday === 1 ? "day" : "days"} remaining
                  </span>
                </div>
              </div>
            )}

            {/* Leap Year Note */}
            {ageResult.leapYearBirthdayNote && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-muted/40 p-2.5 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary" />
                <span>{ageResult.leapYearBirthdayNote}</span>
              </div>
            )}
          </div>

          {/* Lifetime Statistics Grid */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Lifetime Age Statistics
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Completed Years
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalCompletedYears.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Completed Months
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalCompletedMonths.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Total Weeks
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalWeeks.toLocaleString()}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  + {ageResult.remainingDaysInWeek} {ageResult.remainingDaysInWeek === 1 ? "day" : "days"}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Total Days
                </span>
                <span className="text-xl font-bold text-foreground">
                  {ageResult.totalDays.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Estimated Sub-Day Statistics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-0.5 rounded-xl border border-border/80 bg-muted/20 p-3">
                <span className="text-[10px] font-medium text-muted-foreground">
                  Estimated Hours
                </span>
                <span className="text-base font-semibold text-foreground">
                  {ageResult.estimatedHours.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl border border-border/80 bg-muted/20 p-3">
                <span className="text-[10px] font-medium text-muted-foreground">
                  Estimated Minutes
                </span>
                <span className="text-base font-semibold text-foreground">
                  {ageResult.estimatedMinutes.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl border border-border/80 bg-muted/20 p-3">
                <span className="text-[10px] font-medium text-muted-foreground">
                  Estimated Seconds
                </span>
                <span className="text-base font-semibold text-foreground">
                  {ageResult.estimatedSeconds.toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-0.5">
              <Info className="h-3 w-3 text-muted-foreground shrink-0" />
              Hours, minutes and seconds are estimates calculated from full calendar days.
            </p>
          </div>
        </div>
      ) : (
        /* Error Display */
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <h2 className="text-sm font-semibold">Calculation Notice</h2>
          </div>
          <p className="text-xs text-destructive/90 leading-relaxed">
            {ageResult.error || "Please enter valid dates to calculate your age."}
          </p>
        </div>
      )}

      {/* ── Expandable Date Difference Tool ─────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDateDifference((prev) => !prev)}
          className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-muted/30"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-foreground">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-semibold text-foreground">
                Date Difference Calculator
              </span>
              <p className="text-xs text-muted-foreground">
                Compare any two calendar dates to find exact difference in years, months, and days.
              </p>
            </div>
          </div>
          {showDateDifference ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {showDateDifference && (
          <div className="border-t border-border/80 p-5 sm:p-6 space-y-5 bg-muted/10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Start Date</label>
                <input
                  type="date"
                  aria-label="Start date"
                  value={diffDate1}
                  onChange={(e) => setDiffDate1(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">End Date</label>
                <input
                  type="date"
                  aria-label="End date"
                  value={diffDate2}
                  onChange={(e) => setDiffDate2(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {diffResult.isValid && (
              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Exact Difference
                  </span>
                  <button
                    type="button"
                    onClick={copyDateDifference}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    {copiedDiff ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Difference</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="text-xl font-bold text-foreground">
                  {diffResult.formattedDifference}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 sm:grid-cols-3">
                  <div>
                    <span className="block font-medium text-foreground">
                      {diffResult.totalDays.toLocaleString()}
                    </span>
                    <span>Total Days</span>
                  </div>
                  <div>
                    <span className="block font-medium text-foreground">
                      {diffResult.totalWeeks.toLocaleString()} weeks, {diffResult.remainingDays} days
                    </span>
                    <span>Weeks</span>
                  </div>
                  {diffResult.isReversed && (
                    <div className="col-span-2 sm:col-span-1 text-amber-700 dark:text-amber-400">
                      <span>(Start date was after end date; interval reversed)</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={ageCalculatorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}

export default function AgeCalculatorPage() {
  return (
    <BrowserDateCalculator tool={ageCalculatorMetadata}>
      <AgeCalculatorContent />
    </BrowserDateCalculator>
  );
}
