/**
 * Date Difference Calculator Engine
 *
 * Implements pure, typed calendar arithmetic for:
 * - Exact calendar differences between two dates (Years, Months, Days)
 * - Inclusive and exclusive total days counting
 * - Total weeks, months, estimated hours and minutes
 * - Reverse date range detection
 * - Date addition & subtraction with month-end day clamping
 * - Calendar shortcuts (today, yesterday, tomorrow, start/end of month, start/end of year)
 */

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export type DateCalculatorMode = "difference" | "add" | "subtract";

export interface DateDuration {
  years: number;
  months: number;
  weeks: number;
  days: number;
}

export interface DateDifferenceResult {
  isValid: boolean;
  error?: string;
  startDate?: DateParts;
  endDate?: DateParts;
  isReversed: boolean;
  isSameDay: boolean;
  includeEndDate: boolean;

  // Exact calendar difference
  years: number;
  months: number;
  days: number;
  formattedDifference: string;

  // Aggregate metrics
  totalDays: number;
  totalWeeks: number;
  remainingDays: number;
  totalMonths: number;
  estimatedHours: number;
  estimatedMinutes: number;

  // Date metadata
  formattedStartDate: string;
  formattedEndDate: string;
  startDayOfWeek: string;
  endDayOfWeek: string;
  explanation: string;
}

export interface DateOperationResult {
  isValid: boolean;
  error?: string;
  originalDate?: DateParts;
  resultingDate?: DateParts;
  operation: "add" | "subtract";
  duration: DateDuration;
  formattedOriginalDate: string;
  formattedResultingDate: string;
  resultingDayOfWeek: string;
  dateString: string;
  explanation: string;
}

// ---------------------------------------------------------------------------
// Calendar Helpers
// ---------------------------------------------------------------------------

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) return 0;
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1];
}

export function parseDateString(dateStr: string): DateParts | null {
  if (!dateStr || typeof dateStr !== "string") return null;

  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if (year < 1000 || year > 9999) return null;
  if (month < 1 || month > 12) return null;

  const maxDays = getDaysInMonth(year, month);
  if (day < 1 || day > maxDays) return null;

  return { year, month, day };
}

export function formatDateString(date: DateParts): string {
  const y = date.year.toString().padStart(4, "0");
  const m = date.month.toString().padStart(2, "0");
  const d = date.day.toString().padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatReadableDate(date: DateParts): string {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

export function getDayOfWeek(date: DateParts): string {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
  }).format(d);
}

export function compareDateParts(d1: DateParts, d2: DateParts): number {
  if (d1.year !== d2.year) return d1.year - d2.year;
  if (d1.month !== d2.month) return d1.month - d2.month;
  return d1.day - d2.day;
}

export function getCalendarDaysBetween(d1: DateParts, d2: DateParts): number {
  const t1 = Date.UTC(d1.year, d1.month - 1, d1.day);
  const t2 = Date.UTC(d2.year, d2.month - 1, d2.day);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((t2 - t1) / msPerDay);
}

export function getTodayDateParts(): DateParts {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

// ---------------------------------------------------------------------------
// Calendar Shortcuts
// ---------------------------------------------------------------------------

export interface CalendarShortcut {
  id: string;
  label: string;
  date: string;
}

export function getCalendarShortcuts(referenceDate?: DateParts): CalendarShortcut[] {
  const ref = referenceDate || getTodayDateParts();
  const refUtc = Date.UTC(ref.year, ref.month - 1, ref.day);
  const msPerDay = 86400000;

  const yesterdayDate = new Date(refUtc - msPerDay);
  const tomorrowDate = new Date(refUtc + msPerDay);

  const yesterday: DateParts = {
    year: yesterdayDate.getUTCFullYear(),
    month: yesterdayDate.getUTCMonth() + 1,
    day: yesterdayDate.getUTCDate(),
  };

  const tomorrow: DateParts = {
    year: tomorrowDate.getUTCFullYear(),
    month: tomorrowDate.getUTCMonth() + 1,
    day: tomorrowDate.getUTCDate(),
  };

  const startOfMonth: DateParts = { year: ref.year, month: ref.month, day: 1 };
  const endOfMonth: DateParts = {
    year: ref.year,
    month: ref.month,
    day: getDaysInMonth(ref.year, ref.month),
  };

  const startOfYear: DateParts = { year: ref.year, month: 1, day: 1 };
  const endOfYear: DateParts = { year: ref.year, month: 12, day: 31 };

  return [
    { id: "today", label: "Today", date: formatDateString(ref) },
    { id: "yesterday", label: "Yesterday", date: formatDateString(yesterday) },
    { id: "tomorrow", label: "Tomorrow", date: formatDateString(tomorrow) },
    { id: "start-month", label: "Start of Month", date: formatDateString(startOfMonth) },
    { id: "end-month", label: "End of Month", date: formatDateString(endOfMonth) },
    { id: "start-year", label: "Start of Year", date: formatDateString(startOfYear) },
    { id: "end-year", label: "End of Year", date: formatDateString(endOfYear) },
  ];
}

// ---------------------------------------------------------------------------
// Mode 1: Calculate Difference Between Two Dates
// ---------------------------------------------------------------------------

export interface CalculateDateDifferenceOptions {
  startDateStr: string;
  endDateStr: string;
  includeEndDate?: boolean;
}

export function calculateDateDifference(
  options: CalculateDateDifferenceOptions
): DateDifferenceResult {
  const { startDateStr, endDateStr, includeEndDate = false } = options;

  const d1 = parseDateString(startDateStr);
  const d2 = parseDateString(endDateStr);

  const errorResult = (msg: string): DateDifferenceResult => ({
    isValid: false,
    error: msg,
    isReversed: false,
    isSameDay: false,
    includeEndDate,
    years: 0,
    months: 0,
    days: 0,
    formattedDifference: "",
    totalDays: 0,
    totalWeeks: 0,
    remainingDays: 0,
    totalMonths: 0,
    estimatedHours: 0,
    estimatedMinutes: 0,
    formattedStartDate: "",
    formattedEndDate: "",
    startDayOfWeek: "",
    endDayOfWeek: "",
    explanation: msg,
  });

  if (!d1 || !d2) {
    return errorResult("Please enter valid dates for both start and end date (YYYY-MM-DD).");
  }

  const cmp = compareDateParts(d1, d2);
  const isSameDay = cmp === 0;
  const isReversed = cmp > 0;

  let start = d1;
  let end = d2;
  if (isReversed) {
    start = d2;
    end = d1;
  }

  // Exact calendar decomposition: Years, Months, Days
  let years = end.year - start.year;
  let months = end.month - start.month;
  let days = end.day - start.day;

  if (days < 0) {
    let prevMonth = end.month - 1;
    let prevYear = end.year;
    if (prevMonth < 1) {
      prevMonth = 12;
      prevYear -= 1;
    }
    const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth);
    days += daysInPrevMonth;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "Year" : "Years"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "Month" : "Months"}`);
  if (days > 0 || parts.length === 0) parts.push(`${days} ${days === 1 ? "Day" : "Days"}`);

  let formattedDifference = "";
  if (parts.length === 3) {
    formattedDifference = `${parts[0]}, ${parts[1]}, ${parts[2]}`;
  } else if (parts.length === 2) {
    formattedDifference = `${parts[0]}, ${parts[1]}`;
  } else {
    formattedDifference = parts[0];
  }

  const rawCalendarDays = getCalendarDaysBetween(start, end);
  const totalDays = includeEndDate ? rawCalendarDays + 1 : rawCalendarDays;
  const totalWeeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;
  const totalMonths = years * 12 + months;
  const estimatedHours = totalDays * 24;
  const estimatedMinutes = estimatedHours * 60;

  const formattedStart = formatReadableDate(d1);
  const formattedEnd = formatReadableDate(d2);
  const startDayOfWeek = getDayOfWeek(d1);
  const endDayOfWeek = getDayOfWeek(d2);

  let explanation = "";
  if (isSameDay) {
    explanation = includeEndDate
      ? `Both dates are the same day (${formattedStart}). Including the end date counts as 1 day.`
      : `Both dates are the same day (${formattedStart}). The duration is 0 days.`;
  } else if (isReversed) {
    explanation = `The end date (${formattedEnd}) is earlier than the start date (${formattedStart}). The time interval between them is ${formattedDifference} (${totalDays} total days).`;
  } else {
    explanation = `From ${formattedStart} (${startDayOfWeek}) to ${formattedEnd} (${endDayOfWeek}) is ${formattedDifference} (${totalDays.toLocaleString()} total days${includeEndDate ? ", including end date" : ""}).`;
  }

  return {
    isValid: true,
    startDate: d1,
    endDate: d2,
    isReversed,
    isSameDay,
    includeEndDate,
    years,
    months,
    days,
    formattedDifference,
    totalDays,
    totalWeeks,
    remainingDays,
    totalMonths,
    estimatedHours,
    estimatedMinutes,
    formattedStartDate: formattedStart,
    formattedEndDate: formattedEnd,
    startDayOfWeek,
    endDayOfWeek,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Mode 2 & 3: Add and Subtract Date Duration
// ---------------------------------------------------------------------------

export interface DateOperationOptions {
  startDateStr: string;
  operation: "add" | "subtract";
  years?: number;
  months?: number;
  weeks?: number;
  days?: number;
}

export function performDateOperation(
  options: DateOperationOptions
): DateOperationResult {
  const {
    startDateStr,
    operation,
    years = 0,
    months = 0,
    weeks = 0,
    days = 0,
  } = options;

  const start = parseDateString(startDateStr);

  const duration: DateDuration = {
    years: Math.max(0, Math.floor(years)),
    months: Math.max(0, Math.floor(months)),
    weeks: Math.max(0, Math.floor(weeks)),
    days: Math.max(0, Math.floor(days)),
  };

  const errorResult = (msg: string): DateOperationResult => ({
    isValid: false,
    error: msg,
    operation,
    duration,
    formattedOriginalDate: "",
    formattedResultingDate: "",
    resultingDayOfWeek: "",
    dateString: "",
    explanation: msg,
  });

  if (!start) {
    return errorResult("Please enter a valid starting date (YYYY-MM-DD).");
  }

  const sign = operation === "add" ? 1 : -1;

  // 1. Year and Month adjustment
  let newYear = start.year + sign * duration.years;
  const totalMonths = (start.month - 1) + sign * duration.months;
  newYear += Math.floor(totalMonths / 12);
  const newMonth = ((totalMonths % 12) + 12) % 12 + 1;

  // 2. Month-end clamping policy:
  // e.g. Jan 31 + 1 month => Feb 28 (or Feb 29 in leap year), NOT overflowing into March!
  const maxDayInNewMonth = getDaysInMonth(newYear, newMonth);
  const newDay = Math.min(start.day, maxDayInNewMonth);

  // 3. Add or subtract days and weeks via exact UTC timestamp
  const totalExtraDays = (duration.days + duration.weeks * 7) * sign;
  const initialUtc = Date.UTC(newYear, newMonth - 1, newDay);
  const msPerDay = 86400000;
  const finalUtc = initialUtc + totalExtraDays * msPerDay;

  const finalDateObj = new Date(finalUtc);
  const resultingDate: DateParts = {
    year: finalDateObj.getUTCFullYear(),
    month: finalDateObj.getUTCMonth() + 1,
    day: finalDateObj.getUTCDate(),
  };

  const formattedOriginal = formatReadableDate(start);
  const formattedResult = formatReadableDate(resultingDate);
  const resultingDayOfWeek = getDayOfWeek(resultingDate);
  const dateString = formatDateString(resultingDate);

  const durationParts: string[] = [];
  if (duration.years > 0) durationParts.push(`${duration.years} ${duration.years === 1 ? "year" : "years"}`);
  if (duration.months > 0) durationParts.push(`${duration.months} ${duration.months === 1 ? "month" : "months"}`);
  if (duration.weeks > 0) durationParts.push(`${duration.weeks} ${duration.weeks === 1 ? "week" : "weeks"}`);
  if (duration.days > 0) durationParts.push(`${duration.days} ${duration.days === 1 ? "day" : "days"}`);

  const durationStr = durationParts.length > 0 ? durationParts.join(", ") : "0 days";

  const explanation =
    operation === "add"
      ? `Adding ${durationStr} to ${formattedOriginal} results in ${formattedResult} (${resultingDayOfWeek}).`
      : `Subtracting ${durationStr} from ${formattedOriginal} results in ${formattedResult} (${resultingDayOfWeek}).`;

  return {
    isValid: true,
    originalDate: start,
    resultingDate,
    operation,
    duration,
    formattedOriginalDate: formattedOriginal,
    formattedResultingDate: formattedResult,
    resultingDayOfWeek,
    dateString,
    explanation,
  };
}
