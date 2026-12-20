"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useEffect } from "react";
import {
  Clock,
  ArrowRightLeft,
  Calendar,
  Copy,
  Check,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Users,
  Briefcase,
  Moon,
  Sun,
  Globe2,
  CalendarDays,
  Search,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  POPULAR_LOCATIONS,
  getAllAvailableTimeZones,
  getDefaultTimeZone,
  convertTimeZone,
  compareMultipleTimeZones,
  type WallClockTime,
  type WorkingHoursConfig,
  DEFAULT_WORKING_HOURS,
} from "@/src/components/tools/processors/other/time-converter";

// -----------------------------------------------------------------------------
// Tool Metadata
// -----------------------------------------------------------------------------

const timeConverterMetadata: ToolMetadata = {
  id: "time-converter",
  name: "Time Converter",
  description:
    "Free online time zone converter and world clock. Easily convert dates and times between global cities, compare multiple time zones simultaneously, and coordinate international meetings with automatic daylight saving time handling.",
  category: "Other",
  categoryHref: "/tools?category=Other",
  icon: Clock,
  badge: "Free & Fast",
  privacyNote:
    "Time-zone conversions happen locally in your browser. Your selected dates and times are not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Select source & destination locations",
      description:
        "Choose your starting city or IANA time zone and the target location you want to convert to.",
    },
    {
      step: 2,
      title: "Set date and time",
      description:
        "Input your wall-clock date and time or click 'Current Time' to sync with your current local clock.",
    },
    {
      step: 3,
      title: "Review & coordinate meetings",
      description:
        "View the converted time, day differences, and check business working hours across multiple international locations.",
    },
  ],
  features: [
    {
      title: "Accurate Daylight Saving Time",
      description:
        "Utilizes native IANA time zone database records to automatically account for seasonal DST clock changes and transition gaps.",
      icon: Clock,
    },
    {
      title: "Multi-Zone Comparison",
      description:
        "Compare an exact instant across up to 8 global locations simultaneously with real-time day rollover indicators.",
      icon: Globe2,
    },
    {
      title: "International Meeting Planner",
      description:
        "Flags late-night, early-morning, and weekend times against custom business hours to find the optimal call window.",
      icon: Briefcase,
    },
    {
      title: "Browser-Based Processing",
      description:
        "All timezone calculations run directly in your browser. No dates, schedules, or locations are ever sent to servers.",
      icon: CheckCircle2,
    },
  ],
  faqs: [
    {
      question: "How does iUseDaily calculate time zone conversions?",
      answer:
        "We convert the wall-clock date and time in your selected source zone into a real UTC instant using the browser's Internationalization API (Intl.DateTimeFormat), and then project that instant into target time zones. This avoids any inaccuracy from local browser timezone offsets.",
    },
    {
      question: "Are daylight saving time (DST) changes handled automatically?",
      answer:
        "Yes! Because we use standard IANA time zone identifiers (e.g. Europe/London, America/New_York), seasonal clock shifts such as British Summer Time (BST) or Eastern Daylight Time (EDT) are calculated dynamically for the specific date entered.",
    },
    {
      question: "What happens during a DST transition gap or fall-back?",
      answer:
        "If you select a time that does not exist because clocks jump forward (e.g. 2:30 AM in New York on spring-forward Sunday), the converter clearly displays an alert and adjusts to the next valid time. Repeated hours during fall-back are also explicitly noted.",
    },
    {
      question: "Can I compare multiple team members' time zones?",
      answer:
        "Yes! Switch to the 'Compare' tab or 'Meeting Planner' tab to add up to 8 global locations and see everyone's corresponding local time and business hours compatibility side-by-side.",
    },
    { question: "How do I schedule a meeting next month?", answer: "Use the actual meeting date so the result reflects seasonal clock changes in each city." },
    { question: "Why does a city show a different calendar date?", answer: "The time offset can move the local result across midnight. Copy both the local time and the date." },
    { question: "Can I use a city rather than a three-letter abbreviation?", answer: "Use a named location when available. Abbreviations such as IST can refer to several time zones." },
    { question: "Why do two cities sometimes have the same offset and sometimes not?", answer: "Their daylight saving rules can differ. Repeat the conversion for the date you will meet." },
    { question: "How should I share a conversion with someone else?", answer: "Include the date, local time and location or time zone. A time without its zone can be misread." },
    { question: "Is converting a timestamp the same as planning a local meeting?", answer: "A Unix timestamp represents a particular instant. For a meeting, choose the intended local date, time and source zone before converting." },
  ],
};

type Mode = "convert" | "compare" | "meeting";

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export default function TimeConverterPage() {
  // Mode Selection
  const [activeMode, setActiveMode] = useState<Mode>("convert");

  // Timezone Catalog
  const allTimeZones = useMemo(() => getAllAvailableTimeZones(), []);

  // Locations State
  const [sourceZone, setSourceZone] = useState<string>("Asia/Kolkata");
  const [targetZone, setTargetZone] = useState<string>("Europe/London");
  const [comparedZones, setComparedZones] = useState<string[]>([
    "Europe/London",
    "America/New_York",
    "Asia/Tokyo",
    "Australia/Sydney",
  ]);

  // Date and Time State (default to a valid ISO format)
  const [dateInput, setDateInput] = useState<string>("2026-07-01");
  const [timeInput, setTimeInput] = useState<string>("12:00");
  const [is24Hour, setIs24Hour] = useState<boolean>(false);

  // Search Filters for Selectors
  const [targetSearch, setTargetSearch] = useState<string>("");
  const [addZoneSearch, setAddZoneSearch] = useState<string>("");
  const [isAddingZone, setIsAddingZone] = useState<boolean>(false);

  // Working Hours for Meeting Planner
  const [workingHours, setWorkingHours] = useState<WorkingHoursConfig>(DEFAULT_WORKING_HOURS);

  // Copy Feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Sync with user's local timezone & local date/time on client mount
  useEffect(() => {
    const timer = setTimeout(() => {
      const localTz = getDefaultTimeZone();
      if (localTz) {
        setSourceZone(localTz);
      }
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      const hours = String(now.getHours()).padStart(2, "0");
      const mins = String(now.getMinutes()).padStart(2, "0");
      setDateInput(`${year}-${month}-${day}`);
      setTimeInput(`${hours}:${mins}`);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Parse WallClockTime
  const sourceWallClock: WallClockTime = useMemo(() => {
    const [y, m, d] = dateInput.split("-").map((v) => parseInt(v, 10));
    const [h, min] = timeInput.split(":").map((v) => parseInt(v, 10));
    return {
      year: isNaN(y) ? 2026 : y,
      month: isNaN(m) ? 1 : m,
      day: isNaN(d) ? 1 : d,
      hour: isNaN(h) ? 12 : h,
      minute: isNaN(min) ? 0 : min,
    };
  }, [dateInput, timeInput]);

  // Conversions Output for Convert Mode
  const conversionResultObservation = useMemo(() => measureToolResult(() => {
    return convertTimeZone(sourceWallClock, sourceZone, targetZone, workingHours);
  }), [sourceWallClock, sourceZone, targetZone, workingHours]);
  const conversionResult = conversionResultObservation.value;
  useToolResult("convert", conversionResultObservation, activeMode === "convert" ? (conversionResult.target ? "complete" : "invalid_input") : false);

  // Multi-zone Comparison Output for Compare & Meeting Modes
  const multiComparisonResultObservation = useMemo(() => measureToolResult(() => {
    const combinedZones = Array.from(new Set([sourceZone, ...comparedZones]));
    return compareMultipleTimeZones(sourceWallClock, sourceZone, combinedZones, workingHours);
  }), [sourceWallClock, sourceZone, comparedZones, workingHours]);
  const multiComparisonResult = multiComparisonResultObservation.value;
  useToolResult("compare", multiComparisonResultObservation, activeMode !== "convert" ? (multiComparisonResult.comparisonResults?.length ? "complete" : "invalid_input") : false);

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------

  const handleSwapZones = () => {
    const temp = sourceZone;
    setSourceZone(targetZone);
    setTargetZone(temp);
  };

  const handleSetCurrentTime = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const mins = String(now.getMinutes()).padStart(2, "0");
    setDateInput(`${year}-${month}-${day}`);
    setTimeInput(`${hours}:${mins}`);
  };

  const handleAddComparedZone = (iana: string) => {
    if (comparedZones.includes(iana) || comparedZones.length >= 7) {
      setIsAddingZone(false);
      return;
    }
    setComparedZones([...comparedZones, iana]);
    setIsAddingZone(false);
    setAddZoneSearch("");
  };

  const handleRemoveComparedZone = (iana: string) => {
    setComparedZones(comparedZones.filter((z) => z !== iana));
  };

  const handleReset = () => {
    const localTz = getDefaultTimeZone() || "Asia/Kolkata";
    setSourceZone(localTz);
    setTargetZone("Europe/London");
    setComparedZones(["Europe/London", "America/New_York", "Asia/Tokyo", "Australia/Sydney"]);
    setWorkingHours(DEFAULT_WORKING_HOURS);
    handleSetCurrentTime();
  };

  // ---------------------------------------------------------------------------
  // Clipboard Handlers
  // ---------------------------------------------------------------------------

  const handleCopyText = async (text: string, key: string) => {
    try {
      await copyToolText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard write rejection
    }
  };

  const handleCopyConvertResult = () => {
    if (!conversionResult.target) return;
    const text = `${conversionResult.source.city} (${conversionResult.source.formattedTime12}, ${conversionResult.source.formattedDate}) = ${conversionResult.target.city} (${conversionResult.target.formattedTime12}, ${conversionResult.target.formattedDate})`;
    handleCopyText(text, "convert");
  };

  const handleCopyComparisonResult = () => {
    if (!multiComparisonResult.comparisonResults) return;
    const lines = multiComparisonResult.comparisonResults.map(
      (r) =>
        `${r.city} (${r.utcOffsetString}): ${r.formattedTime12} on ${r.formattedDate} (${r.dayDifference >= 0 ? "+" + r.dayDifference : r.dayDifference}d)`
    );
    const text = `Time Comparison from ${multiComparisonResult.source.city} (${multiComparisonResult.source.formattedTime12}):\n` + lines.join("\n");
    handleCopyText(text, "compare");
  };

  const handleCopyMeetingSummary = () => {
    if (!multiComparisonResult.comparisonResults) return;
    const lines = multiComparisonResult.comparisonResults.map(
      (r) =>
        `• ${r.city}: ${r.formattedTime12} (${r.dayOfWeek}, ${r.formattedShortDate}) [${r.suitabilityReason}]`
    );
    const text = `Proposed Meeting Schedule:\n` + lines.join("\n");
    handleCopyText(text, "meeting");
  };

  // Filtered Timezones
  const filteredTargetZones = useMemo(() => {
    if (!targetSearch.trim()) return POPULAR_LOCATIONS;
    const q = targetSearch.toLowerCase();
    return allTimeZones.filter((tz) => tz.searchKey.includes(q)).slice(0, 10);
  }, [targetSearch, allTimeZones]);

  const filteredAddZones = useMemo(() => {
    if (!addZoneSearch.trim()) return POPULAR_LOCATIONS.filter((loc) => !comparedZones.includes(loc.iana));
    const q = addZoneSearch.toLowerCase();
    return allTimeZones
      .filter((tz) => !comparedZones.includes(tz.iana) && tz.searchKey.includes(q))
      .slice(0, 10);
  }, [addZoneSearch, allTimeZones, comparedZones]);

  // ---------------------------------------------------------------------------
  // Sidebar Content: Popular Hubs & Working Hours Setup
  // ---------------------------------------------------------------------------

  const sidebarContent = (
    <ToolSidebar title="Locations & Settings">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Quick Popular Locations */}
        <div className="space-y-3">
          <label className="font-semibold text-foreground flex items-center justify-between">
            <span>Popular Global Hubs</span>
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Quick pick</span>
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {POPULAR_LOCATIONS.slice(0, 8).map((loc) => (
              <button
                key={loc.iana}
                type="button"
                onClick={() => {
                  if (activeMode === "convert") {
                    setTargetZone(loc.iana);
                  } else {
                    handleAddComparedZone(loc.iana);
                  }
                }}
                className={`rounded-xl border p-2 text-left transition-all ${
                  targetZone === loc.iana
                    ? "border-primary bg-primary/5 text-primary-text dark:bg-primary/10"
                    : "border-border bg-card text-foreground hover:bg-muted/60"
                }`}
              >
                <span className="font-semibold block truncate text-[11px]">{loc.city}</span>
                <span className="text-[10px] text-muted-foreground block truncate">
                  {loc.country}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Working Hours Setup for Meeting Planner */}
        <div className="space-y-3 rounded-xl border border-border/80 bg-muted/30 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Briefcase className="h-4 w-4 text-primary" />
            <span>Standard Working Hours</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Configure default business hours to highlight suitable meeting windows.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="space-y-1">
              <label className="text-[10px] text-muted-foreground">Start Time</label>
              <select
                aria-label="Working hours start"
                value={workingHours.startHour}
                onChange={(e) =>
                  setWorkingHours({ ...workingHours, startHour: parseInt(e.target.value, 10) })
                }
                className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs font-semibold text-foreground"
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <option key={i} value={i}>
                    {String(i).padStart(2, "0")}:00 ({i === 0 ? "12 AM" : i < 12 ? `${i} AM` : i === 12 ? "12 PM" : `${i - 12} PM`})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-muted-foreground">End Time</label>
              <select
                aria-label="Working hours end"
                value={workingHours.endHour}
                onChange={(e) =>
                  setWorkingHours({ ...workingHours, endHour: parseInt(e.target.value, 10) })
                }
                className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs font-semibold text-foreground"
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <option key={i} value={i}>
                    {String(i).padStart(2, "0")}:00 ({i === 0 ? "12 AM" : i < 12 ? `${i} AM` : i === 12 ? "12 PM" : `${i - 12} PM`})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Reset */}
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Converter to Default</span>
        </button>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content
  // ---------------------------------------------------------------------------

  const workspaceContent = (
    <div className="space-y-6">
      {/* ── Mode Navigation Tabs ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
        <div className="flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setActiveMode("convert")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              activeMode === "convert"
                ? "bg-card text-primary shadow-xs dark:bg-card"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            <span>Convert (1-to-1)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode("compare")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              activeMode === "compare"
                ? "bg-card text-primary shadow-xs dark:bg-card"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Multi-Zone Compare</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode("meeting")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              activeMode === "meeting"
                ? "bg-card text-primary shadow-xs dark:bg-card"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Meeting Planner</span>
          </button>
        </div>

        {/* 12h / 24h toggle & Current Time Button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIs24Hour(!is24Hour)}
            className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {is24Hour ? "24-Hour" : "12-Hour (AM/PM)"}
          </button>

          <button
            type="button"
            onClick={handleSetCurrentTime}
            className="flex items-center gap-1 rounded-lg bg-primary/10 border border-primary/20 px-2.5 py-1 text-xs font-semibold text-primary-text hover:bg-primary/20 transition-colors"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Current Time</span>
          </button>
        </div>
      </div>

      {/* ── Shared Date & Time Input Bar ── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Source Wall-Clock Date & Time
            </span>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            In: <strong className="text-foreground">{conversionResult.source.city}</strong> ({conversionResult.source.utcOffsetString})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Source Location Selector */}
          <div className="sm:col-span-5 space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Source Location / Time Zone</span>
            </label>
            <select
              aria-label="Source time zone"
              value={sourceZone}
              onChange={(e) => setSourceZone(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
            >
              {allTimeZones.slice(0, 100).map((tz) => (
                <option key={tz.iana} value={tz.iana}>
                  {tz.city} ({tz.country}) — {tz.iana}
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div className="sm:col-span-4 space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Date</span>
            </label>
            <input
              type="date"
              aria-label="Source date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-mono font-medium text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {/* Time Picker */}
          <div className="sm:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Time</span>
            </label>
            <input
              type="time"
              aria-label="Source time"
              value={timeInput}
              onChange={(e) => setTimeInput(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-mono font-bold text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* ── Transition / DST Notice Alert ── */}
      {conversionResult.transitionNotice && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">Daylight Saving Time Adjustment</p>
            <p className="mt-0.5">{conversionResult.transitionNotice}</p>
          </div>
        </div>
      )}

      {/* ── MODE 1: Convert (1-to-1) ── */}
      {activeMode === "convert" && conversionResult.target && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Destination Selector Card (7 cols) */}
          <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Destination Location
              </span>
              <button
                type="button"
                onClick={handleSwapZones}
                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                <span>Swap Locations</span>
              </button>
            </div>

            {/* Quick search input */}
            <div className="space-y-1.5">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filter destination city, country, or timezone..."
                  value={targetSearch}
                  onChange={(e) => setTargetSearch(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-xs text-foreground focus:border-primary focus:outline-none placeholder:text-muted-foreground/60"
                />
              </div>
            </div>

            {/* Target Select Dropdown */}
            <div className="space-y-2">
              <select
                aria-label="Destination time zone"
                value={targetZone}
                onChange={(e) => setTargetZone(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
              >
                {filteredTargetZones.map((tz) => (
                  <option key={tz.iana} value={tz.iana}>
                    {tz.city} ({tz.country}) — {tz.iana}
                  </option>
                ))}
              </select>
            </div>

            {/* Popular quick-select chips */}
            <div className="space-y-1.5 pt-2">
              <span className="text-[11px] text-muted-foreground">Quick select destination:</span>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_LOCATIONS.map((loc) => (
                  <button
                    key={loc.iana}
                    type="button"
                    onClick={() => setTargetZone(loc.iana)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      targetZone === loc.iana
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {loc.city.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Prominent Converted Result Card (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Converted Result
              </span>
              <div className="flex items-center gap-1.5">
                {conversionResult.target.dayDifference !== 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      conversionResult.target.dayDifference > 0
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
                    }`}
                  >
                    {conversionResult.target.dayDifference > 0
                      ? `+${conversionResult.target.dayDifference} Day`
                      : `${conversionResult.target.dayDifference} Day`}
                  </span>
                )}
                {conversionResult.target.isSameDay && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    Same Day
                  </span>
                )}
              </div>
            </div>

            {/* Large Converted Time & Date */}
            <div className="rounded-2xl border border-border/80 bg-muted/20 p-5 space-y-2 text-center">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                {conversionResult.target.city}, {conversionResult.target.country}
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-mono text-foreground">
                {is24Hour ? conversionResult.target.formattedTime24 : conversionResult.target.formattedTime12}
              </h2>
              <p className="text-sm font-medium text-foreground/80">
                {conversionResult.target.formattedDate}
              </p>
              <div className="flex items-center justify-center gap-2 pt-2 text-xs font-mono text-muted-foreground">
                <span>{conversionResult.target.timeZoneAbbr}</span>
                <span>•</span>
                <span>{conversionResult.target.utcOffsetString}</span>
              </div>
            </div>

            {/* Time Difference Summary */}
            <div className="rounded-xl border border-border/60 bg-muted/30 p-3 space-y-1 text-xs">
              <p className="font-semibold text-foreground">
                {conversionResult.target.city} is{" "}
                <span className="text-primary">
                  {Math.abs(conversionResult.target.hoursDifference)} hour
                  {Math.abs(conversionResult.target.hoursDifference) === 1 ? "" : "s"}{" "}
                  {conversionResult.target.hoursDifference >= 0 ? "ahead of" : "behind"}
                </span>{" "}
                {conversionResult.source.city}.
              </p>
              <p className="text-[11px] text-muted-foreground">
                When it is {conversionResult.source.formattedTime12} in {conversionResult.source.city}, it is{" "}
                {conversionResult.target.formattedTime12} in {conversionResult.target.city}.
              </p>
            </div>

            {/* Copy Result Button */}
            <button
              type="button"
              onClick={handleCopyConvertResult}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
            >
              {copiedKey === "convert" ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Copied Converted Time!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Converted Time</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── MODE 2: Compare Multiple Timezones ── */}
      {activeMode === "compare" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Multi-City Comparison</h3>
              <p className="text-xs text-muted-foreground">
                Comparing the same exact instant from {conversionResult.source.city} across {multiComparisonResult.comparisonResults?.length || 0} locations.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyComparisonResult}
                className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-xs"
              >
                {copiedKey === "compare" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-primary" />
                    <span>Copied All!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy All Results</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsAddingZone(!isAddingZone)}
                disabled={comparedZones.length >= 7}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Location ({comparedZones.length + 1}/8)</span>
              </button>
            </div>
          </div>

          {/* Add Location Search Dropdown Panel */}
          {isAddingZone && (
            <div className="rounded-2xl border border-primary/40 bg-card p-4 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Select Location to Compare</span>
                <button
                  type="button"
                  onClick={() => setIsAddingZone(false)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
              <input
                type="text"
                placeholder="Search world cities, countries, or regions..."
                value={addZoneSearch}
                onChange={(e) => setAddZoneSearch(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 max-h-48 overflow-y-auto">
                {filteredAddZones.map((tz) => (
                  <button
                    key={tz.iana}
                    type="button"
                    onClick={() => handleAddComparedZone(tz.iana)}
                    className="flex flex-col items-start rounded-xl border border-border p-2 text-left hover:bg-muted/60 transition-colors"
                  >
                    <span className="font-semibold text-xs truncate w-full">{tz.city}</span>
                    <span className="text-[10px] text-muted-foreground truncate w-full">
                      {tz.country}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Location Comparison Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {multiComparisonResult.comparisonResults?.map((res) => {
              const isBaseLocation = res.timeZone === sourceZone;
              return (
                <div
                  key={res.timeZone}
                  className={`rounded-2xl border p-4 space-y-3 shadow-xs transition-all relative ${
                    isBaseLocation
                      ? "border-primary bg-primary/5 dark:bg-primary/10"
                      : "border-border bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-foreground block truncate">
                        {res.city}
                      </span>
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {res.country}
                      </span>
                    </div>
                    {isBaseLocation ? (
                      <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary-text">
                        Source
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRemoveComparedZone(res.timeZone)}
                        title="Remove location"
                        className="text-muted-foreground hover:text-rose-500 transition-colors p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Time & Day difference */}
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-xl font-extrabold text-foreground">
                        {is24Hour ? res.formattedTime24 : res.formattedTime12}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          res.dayDifference === 0
                            ? "bg-muted text-muted-foreground"
                            : res.dayDifference > 0
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
                        }`}
                      >
                        {res.dayDifference === 0
                          ? "Same day"
                          : res.dayDifference > 0
                          ? `+${res.dayDifference}d`
                          : `${res.dayDifference}d`}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{res.formattedDate}</p>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[11px] font-mono text-muted-foreground">
                    <span>{res.timeZoneAbbr}</span>
                    <span>{res.utcOffsetString}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── MODE 3: International Meeting Planner ── */}
      {activeMode === "meeting" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">International Meeting Schedule</h3>
              <p className="text-xs text-muted-foreground">
                Evaluates business working hours ({String(workingHours.startHour).padStart(2, "0")}:00 – {String(workingHours.endHour).padStart(2, "0")}:00) across all attendee locations.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyMeetingSummary}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
            >
              {copiedKey === "meeting" ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied Invite Schedule!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Meeting Schedule</span>
                </>
              )}
            </button>
          </div>

          {/* Participant Timetable */}
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="divide-y divide-border/60">
              {multiComparisonResult.comparisonResults?.map((res) => {
                const isSuitable = res.workSuitability === "suitable";
                const isWarning = res.workSuitability === "warning";

                return (
                  <div
                    key={res.timeZone}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isSuitable
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                            : isWarning
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400"
                        }`}
                      >
                        {isSuitable ? (
                          <Sun className="h-5 w-5" />
                        ) : isWarning ? (
                          <Clock className="h-5 w-5" />
                        ) : (
                          <Moon className="h-5 w-5" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground">{res.city}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            ({res.timeZoneAbbr}, {res.utcOffsetString})
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {res.dayOfWeek}, {res.formattedDate}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="text-right">
                        <span className="font-mono text-base font-bold text-foreground block">
                          {is24Hour ? res.formattedTime24 : res.formattedTime12}
                        </span>
                        <span className="text-[11px] text-muted-foreground block">
                          {res.dayDifference === 0
                            ? "Same day"
                            : res.dayDifference > 0
                            ? `+${res.dayDifference} Day (Tomorrow)`
                            : `${res.dayDifference} Day (Yesterday)`}
                        </span>
                      </div>

                      {/* Suitability Badge */}
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold shrink-0 ${
                          isSuitable
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : isWarning
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                        }`}
                      >
                        {res.suitabilityReason}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={timeConverterMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
