/**
 * Age Calculator Engine
 *
 * Provides typed, robust calendar arithmetic for:
 * - Exact age in years, months, and days (using calendar rules, month lengths, and leap years)
 * - Additional age statistics (total years, months, weeks, days, estimated hours, minutes, seconds)
 * - Next birthday countdown, target age, day of the week, and birthday-today detection
 * - Date difference calculations
 *
 * NOTE: All dates are parsed and computed using calendar (year, month, day) arithmetic
 * and UTC date timestamps to avoid timezone shifts and DST quirks.
 */

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface AgeResult {
  isValid: boolean;
  error?: string;
  dob?: DateParts;
  asOf?: DateParts;

  // Exact calendar age
  years: number;
  months: number;
  days: number;
  formattedAge: string;

  // Additional statistics
  totalCompletedYears: number;
  totalCompletedMonths: number;
  totalWeeks: number;
  remainingDaysInWeek: number;
  totalDays: number;
  estimatedHours: number;
  estimatedMinutes: number;
  estimatedSeconds: number;

  // Next birthday info
  isBirthdayToday: boolean;
  nextBirthdayDate?: DateParts;
  formattedNextBirthdayDate?: string;
  daysUntilNextBirthday: number;
  nextBirthdayDayOfWeek?: string;
  turningAge: number;
  isLeapYearBaby: boolean;
  leapYearBirthdayNote?: string;
}

export interface DateDifferenceResult {
  isValid: boolean;
  error?: string;
  startDate?: DateParts;
  endDate?: DateParts;
  isReversed: boolean;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  remainingDays: number;
  formattedDifference: string;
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

/**
 * Parses YYYY-MM-DD string into integer calendar components without timezone shift.
 */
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

/**
 * Formats DateParts back to YYYY-MM-DD
 */
export function formatDateString(date: DateParts): string {
  const y = date.year.toString().padStart(4, "0");
  const m = date.month.toString().padStart(2, "0");
  const d = date.day.toString().padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Formats DateParts into human-readable locale string (e.g. "October 15, 1995")
 */
export function formatReadableDate(date: DateParts): string {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

/**
 * Returns the day of the week for a given DateParts (e.g. "Monday")
 */
export function getDayOfWeek(date: DateParts): string {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
  }).format(d);
}

/**
 * Compares two DateParts.
 * Returns -1 if d1 < d2, 0 if d1 == d2, 1 if d1 > d2
 */
export function compareDates(d1: DateParts, d2: DateParts): number {
  if (d1.year !== d2.year) return d1.year - d2.year;
  if (d1.month !== d2.month) return d1.month - d2.month;
  return d1.day - d2.day;
}

/**
 * Total calendar days between two dates using UTC timestamps.
 */
export function getCalendarDaysBetween(d1: DateParts, d2: DateParts): number {
  const t1 = Date.UTC(d1.year, d1.month - 1, d1.day);
  const t2 = Date.UTC(d2.year, d2.month - 1, d2.day);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((t2 - t1) / msPerDay);
}

/**
 * Gets today's local date as DateParts
 */
export function getTodayDateParts(): DateParts {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

// ---------------------------------------------------------------------------
// Exact Calendar Age Calculation
// ---------------------------------------------------------------------------

export function calculateAge(
  dobStr: string,
  asOfStr?: string
): AgeResult {
  const dob = parseDateString(dobStr);
  const asOf = asOfStr ? parseDateString(asOfStr) : getTodayDateParts();

  if (!dob) {
    return {
      isValid: false,
      error: "Please enter a valid Date of Birth (YYYY-MM-DD).",
      years: 0,
      months: 0,
      days: 0,
      formattedAge: "",
      totalCompletedYears: 0,
      totalCompletedMonths: 0,
      totalWeeks: 0,
      remainingDaysInWeek: 0,
      totalDays: 0,
      estimatedHours: 0,
      estimatedMinutes: 0,
      estimatedSeconds: 0,
      isBirthdayToday: false,
      daysUntilNextBirthday: 0,
      turningAge: 0,
      isLeapYearBaby: false,
    };
  }

  if (!asOf) {
    return {
      isValid: false,
      error: "Please enter a valid reference 'As of' date (YYYY-MM-DD).",
      years: 0,
      months: 0,
      days: 0,
      formattedAge: "",
      totalCompletedYears: 0,
      totalCompletedMonths: 0,
      totalWeeks: 0,
      remainingDaysInWeek: 0,
      totalDays: 0,
      estimatedHours: 0,
      estimatedMinutes: 0,
      estimatedSeconds: 0,
      isBirthdayToday: false,
      daysUntilNextBirthday: 0,
      turningAge: 0,
      isLeapYearBaby: false,
    };
  }

  // Check if reference date is earlier than DOB
  if (compareDates(asOf, dob) < 0) {
    return {
      isValid: false,
      error: "The reference date cannot be earlier than the date of birth.",
      dob,
      asOf,
      years: 0,
      months: 0,
      days: 0,
      formattedAge: "",
      totalCompletedYears: 0,
      totalCompletedMonths: 0,
      totalWeeks: 0,
      remainingDaysInWeek: 0,
      totalDays: 0,
      estimatedHours: 0,
      estimatedMinutes: 0,
      estimatedSeconds: 0,
      isBirthdayToday: false,
      daysUntilNextBirthday: 0,
      turningAge: 0,
      isLeapYearBaby: false,
    };
  }

  // 1. Calculate Exact Calendar Years, Months, Days
  let years = asOf.year - dob.year;
  let months = asOf.month - dob.month;
  let days = asOf.day - dob.day;

  if (days < 0) {
    // Borrow days from the previous month of asOf
    let prevMonth = asOf.month - 1;
    let prevYear = asOf.year;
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

  // Format exact age string
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "month" : "months"}`);
  if (days > 0 || parts.length === 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);

  let formattedAge = "";
  if (parts.length === 3) {
    formattedAge = `${parts[0]}, ${parts[1]} and ${parts[2]} old`;
  } else if (parts.length === 2) {
    formattedAge = `${parts[0]} and ${parts[1]} old`;
  } else {
    formattedAge = `${parts[0]} old`;
  }

  // 2. Additional Aggregate Statistics
  const totalDays = getCalendarDaysBetween(dob, asOf);
  const totalCompletedYears = years;
  const totalCompletedMonths = years * 12 + months;
  const totalWeeks = Math.floor(totalDays / 7);
  const remainingDaysInWeek = totalDays % 7;
  const estimatedHours = totalDays * 24;
  const estimatedMinutes = estimatedHours * 60;
  const estimatedSeconds = estimatedMinutes * 60;

  // 3. Next Birthday Calculation
  const isLeapYearBaby = dob.month === 2 && dob.day === 29;
  let leapYearBirthdayNote: string | undefined;

  // Helper to determine the birthday DateParts in a given target year
  const getBirthdayInYear = (targetYear: number): { date: DateParts; isAdjusted: boolean } => {
    if (isLeapYearBaby) {
      if (isLeapYear(targetYear)) {
        return { date: { year: targetYear, month: 2, day: 29 }, isAdjusted: false };
      } else {
        // Non-leap year convention: Feb 28
        return { date: { year: targetYear, month: 2, day: 28 }, isAdjusted: true };
      }
    }
    return { date: { year: targetYear, month: dob.month, day: dob.day }, isAdjusted: false };
  };

  const birthdayThisYearInfo = getBirthdayInYear(asOf.year);
  const birthdayThisYear = birthdayThisYearInfo.date;

  let isBirthdayToday = false;
  let nextBirthdayDate: DateParts;
  let daysUntilNextBirthday = 0;
  let turningAge = 0;

  const cmp = compareDates(birthdayThisYear, asOf);

  if (cmp === 0) {
    // Birthday is TODAY!
    isBirthdayToday = true;
    nextBirthdayDate = birthdayThisYear;
    daysUntilNextBirthday = 0;
    turningAge = years; // already turned this age today
    if (isLeapYearBaby && birthdayThisYearInfo.isAdjusted) {
      leapYearBirthdayNote =
        "Note: Because this year is not a leap year, your Feb 29 birthday is celebrated on Feb 28.";
    }
  } else if (cmp > 0) {
    // Birthday is upcoming later this year
    isBirthdayToday = false;
    nextBirthdayDate = birthdayThisYear;
    daysUntilNextBirthday = getCalendarDaysBetween(asOf, nextBirthdayDate);
    turningAge = asOf.year - dob.year;
    if (isLeapYearBaby && birthdayThisYearInfo.isAdjusted) {
      leapYearBirthdayNote =
        "Note: Because this year is not a leap year, your Feb 29 birthday falls on Feb 28.";
    }
  } else {
    // Birthday already passed this year; next birthday is next year
    isBirthdayToday = false;
    const birthdayNextYearInfo = getBirthdayInYear(asOf.year + 1);
    nextBirthdayDate = birthdayNextYearInfo.date;
    daysUntilNextBirthday = getCalendarDaysBetween(asOf, nextBirthdayDate);
    turningAge = asOf.year + 1 - dob.year;
    if (isLeapYearBaby && birthdayNextYearInfo.isAdjusted) {
      leapYearBirthdayNote =
        "Note: Because next year is not a leap year, your Feb 29 birthday falls on Feb 28.";
    }
  }

  return {
    isValid: true,
    dob,
    asOf,
    years,
    months,
    days,
    formattedAge,
    totalCompletedYears,
    totalCompletedMonths,
    totalWeeks,
    remainingDaysInWeek,
    totalDays,
    estimatedHours,
    estimatedMinutes,
    estimatedSeconds,
    isBirthdayToday,
    nextBirthdayDate,
    formattedNextBirthdayDate: formatReadableDate(nextBirthdayDate),
    daysUntilNextBirthday,
    nextBirthdayDayOfWeek: getDayOfWeek(nextBirthdayDate),
    turningAge,
    isLeapYearBaby,
    leapYearBirthdayNote,
  };
}

// ---------------------------------------------------------------------------
// Date Difference Calculation
// ---------------------------------------------------------------------------

export function calculateDateDifference(
  startDateStr: string,
  endDateStr: string
): DateDifferenceResult {
  const d1 = parseDateString(startDateStr);
  const d2 = parseDateString(endDateStr);

  if (!d1 || !d2) {
    return {
      isValid: false,
      error: "Please enter valid dates for both Date 1 and Date 2.",
      isReversed: false,
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      totalWeeks: 0,
      remainingDays: 0,
      formattedDifference: "",
    };
  }

  let start = d1;
  let end = d2;
  const isReversed = compareDates(d1, d2) > 0;
  if (isReversed) {
    start = d2;
    end = d1;
  }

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
  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "month" : "months"}`);
  if (days > 0 || parts.length === 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);

  let formattedDifference = "";
  if (parts.length === 3) {
    formattedDifference = `${parts[0]}, ${parts[1]} and ${parts[2]}`;
  } else if (parts.length === 2) {
    formattedDifference = `${parts[0]} and ${parts[1]}`;
  } else {
    formattedDifference = parts[0];
  }

  const totalDays = getCalendarDaysBetween(start, end);
  const totalWeeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;

  return {
    isValid: true,
    startDate: d1,
    endDate: d2,
    isReversed,
    years,
    months,
    days,
    totalDays,
    totalWeeks,
    remainingDays,
    formattedDifference,
  };
}
