/**
 * Time Converter Processor Module
 *
 * Implements wall-clock time conversion across IANA time zones using
 * Intl.DateTimeFormat, DST transition detection, offset calculation,
 * and meeting planner working hours evaluation.
 */

export interface TimeZoneOption {
  iana: string;
  city: string;
  country: string;
  region: string;
  searchKey: string;
}

export interface WallClockTime {
  year: number;
  month: number; // 1 - 12
  day: number;
  hour: number; // 0 - 23
  minute: number; // 0 - 59
}

export type WorkSuitability = "suitable" | "warning" | "unsuitable";

export interface ConvertedTimeResult {
  timeZone: string;
  city: string;
  country: string;
  wallClock: WallClockTime;
  formattedDate: string; // e.g. "Tuesday, Jun 30, 2026"
  formattedShortDate: string; // e.g. "2026-06-30"
  formattedTime12: string; // e.g. "04:30 PM"
  formattedTime24: string; // e.g. "16:30"
  dayOfWeek: string; // e.g. "Tuesday"
  timeZoneAbbr: string; // e.g. "EDT" or "GMT+1"
  utcOffsetString: string; // e.g. "UTC-04:00"
  offsetMinutes: number; // e.g. -240
  dayDifference: number; // -1, 0, +1
  hoursDifference: number; // relative to source (e.g. -9.5)
  isNextDay: boolean;
  isPrevDay: boolean;
  isSameDay: boolean;
  isWeekend: boolean;
  // Meeting planner specifics:
  isWorkingHours: boolean;
  workSuitability: WorkSuitability;
  suitabilityReason: string;
}

export interface ConversionOutput {
  source: ConvertedTimeResult;
  target?: ConvertedTimeResult;
  comparisonResults?: ConvertedTimeResult[];
  isDstGap?: boolean;
  isDstAmbiguous?: boolean;
  transitionNotice?: string;
  utcDate: Date;
}

// -----------------------------------------------------------------------------
// Popular & Standard Timezones
// -----------------------------------------------------------------------------

export const POPULAR_LOCATIONS: TimeZoneOption[] = [
  {
    iana: "Asia/Kolkata",
    city: "Kolkata / New Delhi",
    country: "India",
    region: "Asia",
    searchKey: "india kolkata new delhi mumbai bangalore ist 5:30",
  },
  {
    iana: "Europe/London",
    city: "London",
    country: "United Kingdom",
    region: "Europe",
    searchKey: "united kingdom uk london gmt bst england",
  },
  {
    iana: "America/New_York",
    city: "New York",
    country: "United States",
    region: "Americas",
    searchKey: "united states usa new york nyc est edt eastern",
  },
  {
    iana: "America/Los_Angeles",
    city: "Los Angeles",
    country: "United States",
    region: "Americas",
    searchKey: "united states usa los angeles la pst pdt pacific california sf",
  },
  {
    iana: "Asia/Dubai",
    city: "Dubai",
    country: "United Arab Emirates",
    region: "Middle East",
    searchKey: "united arab emirates uae dubai abu dhabi gst 4:00",
  },
  {
    iana: "Asia/Singapore",
    city: "Singapore",
    country: "Singapore",
    region: "Asia",
    searchKey: "singapore sg sgt 8:00",
  },
  {
    iana: "Asia/Tokyo",
    city: "Tokyo",
    country: "Japan",
    region: "Asia",
    searchKey: "japan tokyo jst 9:00",
  },
  {
    iana: "Australia/Sydney",
    city: "Sydney",
    country: "Australia",
    region: "Oceania",
    searchKey: "australia sydney aest aedt nsw melbourne",
  },
  {
    iana: "Europe/Berlin",
    city: "Berlin",
    country: "Germany",
    region: "Europe",
    searchKey: "germany berlin frankfurt cet cest 1:00 2:00",
  },
  {
    iana: "America/Toronto",
    city: "Toronto",
    country: "Canada",
    region: "Americas",
    searchKey: "canada toronto ontario est edt 4:00 5:00",
  },
  {
    iana: "Europe/Paris",
    city: "Paris",
    country: "France",
    region: "Europe",
    searchKey: "france paris cet cest",
  },
  {
    iana: "America/Chicago",
    city: "Chicago",
    country: "United States",
    region: "Americas",
    searchKey: "united states usa chicago cst cdt central texas dallas",
  },
  {
    iana: "Asia/Hong_Kong",
    city: "Hong Kong",
    country: "Hong Kong",
    region: "Asia",
    searchKey: "hong kong hkt 8:00",
  },
  {
    iana: "Pacific/Auckland",
    city: "Auckland",
    country: "New Zealand",
    region: "Oceania",
    searchKey: "new zealand auckland nzst nzdt wellington",
  },
  {
    iana: "UTC",
    city: "UTC (Coordinated Universal Time)",
    country: "Universal",
    region: "Global",
    searchKey: "utc gmt coordinated universal time 0:00 zulu",
  },
];

// -----------------------------------------------------------------------------
// Timezone Discovery & Formatting Helpers
// -----------------------------------------------------------------------------

/**
 * Returns the default timezone of the user's environment.
 */
export function getDefaultTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Derives friendly city and country name from IANA timezone string.
 */
export function parseIanaDetails(iana: string): { city: string; country: string; region: string } {
  // Check popular locations list first
  const popular = POPULAR_LOCATIONS.find((loc) => loc.iana === iana);
  if (popular) {
    return { city: popular.city, country: popular.country, region: popular.region };
  }

  if (iana === "UTC") {
    return { city: "UTC", country: "Coordinated Universal Time", region: "Global" };
  }

  const parts = iana.split("/");
  const region = parts[0] ? parts[0].replace(/_/g, " ") : "Global";
  const rawCity = parts.length > 1 ? parts[parts.length - 1] : iana;
  const city = rawCity.replace(/_/g, " ");

  return {
    city,
    country: region,
    region,
  };
}

/**
 * Retrieves all supported IANA timezones available in the current runtime.
 */
export function getAllAvailableTimeZones(): TimeZoneOption[] {
  const map = new Map<string, TimeZoneOption>();

  // Add popular locations first to guarantee rich metadata
  for (const loc of POPULAR_LOCATIONS) {
    map.set(loc.iana, loc);
  }

  if (
    typeof Intl !== "undefined" &&
    typeof (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf ===
      "function"
  ) {
    try {
      const supported = (Intl as unknown as { supportedValuesOf: (key: string) => string[] }).supportedValuesOf(
        "timeZone"
      );
      for (const iana of supported) {
        if (!map.has(iana)) {
          const { city, country, region } = parseIanaDetails(iana);
          map.set(iana, {
            iana,
            city,
            country,
            region,
            searchKey: `${iana} ${city} ${country} ${region}`.toLowerCase(),
          });
        }
      }
    } catch {
      // Fallback already populated with popular locations
    }
  }

  return Array.from(map.values());
}

// -----------------------------------------------------------------------------
// Wall-Clock to UTC Instant Conversion
// -----------------------------------------------------------------------------

interface DateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/**
 * Formats a Date in a given timezone and returns numeric year, month, day, hour, minute.
 */
function getPartsInZone(date: Date, timeZone: string): DateTimeParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const partMap: Record<string, string> = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }

  let hour = parseInt(partMap.hour || "0", 10);
  if (hour === 24) hour = 0; // Midnight rollover format edge

  return {
    year: parseInt(partMap.year || "1970", 10),
    month: parseInt(partMap.month || "1", 10),
    day: parseInt(partMap.day || "1", 10),
    hour,
    minute: parseInt(partMap.minute || "0", 10),
    second: parseInt(partMap.second || "0", 10),
  };
}

export interface WallClockResolution {
  utcDate: Date;
  isDstGap: boolean;
  isDstAmbiguous: boolean;
  notice?: string;
}

/**
 * Converts wall-clock year, month, day, hour, minute in a specific IANA timeZone to a UTC Date.
 * Handles DST gaps (spring-forward skipped hour) and DST overlaps (fall-back repeated hour).
 */
export function wallClockToUtcInstant(
  wallClock: WallClockTime,
  timeZone: string
): WallClockResolution {
  const { year, month, day, hour, minute } = wallClock;
  const targetUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);

  // 1. Initial probe: assume UTC, check the zone's offset at that instant
  const probeParts = getPartsInZone(new Date(targetUtcMs), timeZone);
  const probeWallMs = Date.UTC(
    probeParts.year,
    probeParts.month - 1,
    probeParts.day,
    probeParts.hour,
    probeParts.minute,
    0,
    0
  );
  const offset1 = probeWallMs - targetUtcMs;

  // 2. Candidate instant #1
  const candidate1Ms = targetUtcMs - offset1;
  const c1Parts = getPartsInZone(new Date(candidate1Ms), timeZone);
  const c1WallMs = Date.UTC(
    c1Parts.year,
    c1Parts.month - 1,
    c1Parts.day,
    c1Parts.hour,
    c1Parts.minute,
    0,
    0
  );

  // If candidate #1 produces the exact wall clock time:
  if (c1WallMs === targetUtcMs) {
    // Check if ambiguous (e.g. fall-back overlap repeated hour)
    const earlierProbeMs = candidate1Ms - 3600000;
    const earlierParts = getPartsInZone(new Date(earlierProbeMs), timeZone);
    const earlierWallMs = Date.UTC(
      earlierParts.year,
      earlierParts.month - 1,
      earlierParts.day,
      earlierParts.hour,
      earlierParts.minute,
      0,
      0
    );
    const earlierOffset = earlierWallMs - earlierProbeMs;
    const isAmbiguous = earlierOffset !== offset1;

    return {
      utcDate: new Date(candidate1Ms),
      isDstGap: false,
      isDstAmbiguous: isAmbiguous,
      notice: isAmbiguous
        ? `Note: ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} is repeated in ${timeZone} due to Daylight Saving Time fall-back. The Daylight Saving Time offset is selected.`
        : undefined,
    };
  }

  // 3. Candidate #2: refine with the offset observed at candidate #1
  const offset2 = c1WallMs - candidate1Ms;
  const candidate2Ms = targetUtcMs - offset2;
  const c2Parts = getPartsInZone(new Date(candidate2Ms), timeZone);
  const c2WallMs = Date.UTC(
    c2Parts.year,
    c2Parts.month - 1,
    c2Parts.day,
    c2Parts.hour,
    c2Parts.minute,
    0,
    0
  );

  if (c2WallMs === targetUtcMs) {
    return {
      utcDate: new Date(candidate2Ms),
      isDstGap: false,
      isDstAmbiguous: true,
      notice: `Note: ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} is repeated in ${timeZone} due to Daylight Saving Time fall-back. Standard Time offset is applied.`,
    };
  }

  // If neither exact candidate matches, this wall-clock time falls inside a DST gap (skipped spring-forward hour)
  return {
    utcDate: new Date(candidate2Ms),
    isDstGap: true,
    isDstAmbiguous: false,
    notice: `Note: ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} does not exist in ${timeZone} because clocks spring forward for Daylight Saving Time. Converted using the adjacent valid time.`,
  };
}

// -----------------------------------------------------------------------------
// Formatting & Instant Analysis
// -----------------------------------------------------------------------------

/**
 * Calculates formatted UTC offset string (e.g. "UTC+05:30" or "UTC-04:00") and offset minutes.
 */
export function getZoneOffset(date: Date, timeZone: string): { offsetString: string; offsetMinutes: number } {
  const parts = getPartsInZone(date, timeZone);
  const zoneMs = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second, 0);
  const utcMs = date.getTime();
  const diffMinutes = Math.round((zoneMs - utcMs) / 60000);

  const sign = diffMinutes >= 0 ? "+" : "-";
  const absMinutes = Math.abs(diffMinutes);
  const hours = Math.floor(absMinutes / 60);
  const mins = absMinutes % 60;

  const offsetString = `UTC${sign}${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;

  return {
    offsetString,
    offsetMinutes: diffMinutes,
  };
}

const COMMON_ABBREVIATIONS: Record<string, { std: string; dst?: string; stdOffsetMin: number }> = {
  "Asia/Kolkata": { std: "IST", stdOffsetMin: 330 },
  "Europe/London": { std: "GMT", dst: "BST", stdOffsetMin: 0 },
  "America/New_York": { std: "EST", dst: "EDT", stdOffsetMin: -300 },
  "America/Los_Angeles": { std: "PST", dst: "PDT", stdOffsetMin: -480 },
  "America/Chicago": { std: "CST", dst: "CDT", stdOffsetMin: -360 },
  "Asia/Dubai": { std: "GST", stdOffsetMin: 240 },
  "Asia/Singapore": { std: "SGT", stdOffsetMin: 480 },
  "Asia/Tokyo": { std: "JST", stdOffsetMin: 540 },
  "Australia/Sydney": { std: "AEST", dst: "AEDT", stdOffsetMin: 600 },
  "Europe/Berlin": { std: "CET", dst: "CEST", stdOffsetMin: 60 },
  "Europe/Paris": { std: "CET", dst: "CEST", stdOffsetMin: 60 },
  "Asia/Hong_Kong": { std: "HKT", stdOffsetMin: 480 },
  "Pacific/Auckland": { std: "NZST", dst: "NZDT", stdOffsetMin: 720 },
  "UTC": { std: "UTC", stdOffsetMin: 0 },
};

/**
 * Extracts the timezone abbreviation (e.g. "EST", "EDT", "IST", "BST", "GMT+5:30").
 */
export function getTimeZoneAbbreviation(date: Date, timeZone: string): string {
  const common = COMMON_ABBREVIATIONS[timeZone];
  if (common) {
    const { offsetMinutes } = getZoneOffset(date, timeZone);
    if (common.dst && offsetMinutes !== common.stdOffsetMin) {
      return common.dst;
    }
    return common.std;
  }

  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "short",
    });
    const parts = formatter.formatToParts(date);
    const tzPart = parts.find((p) => p.type === "timeZoneName");
    return tzPart ? tzPart.value : timeZone;
  } catch {
    return timeZone;
  }
}

export interface WorkingHoursConfig {
  startHour: number; // e.g. 9
  endHour: number; // e.g. 17
}

export const DEFAULT_WORKING_HOURS: WorkingHoursConfig = {
  startHour: 9,
  endHour: 17,
};

/**
 * Converts a UTC Date into a fully enriched ConvertedTimeResult for a target timezone.
 */
export function formatInstantInZone(
  utcDate: Date,
  timeZone: string,
  sourceWallClock: WallClockTime,
  sourceOffsetMinutes: number,
  workingHours: WorkingHoursConfig = DEFAULT_WORKING_HOURS
): ConvertedTimeResult {
  const parts = getPartsInZone(utcDate, timeZone);
  const { city, country } = parseIanaDetails(timeZone);
  const { offsetString, offsetMinutes } = getZoneOffset(utcDate, timeZone);
  const timeZoneAbbr = getTimeZoneAbbreviation(utcDate, timeZone);

  // Formatted date representations
  const dateObj = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0));
  const fullDateFormatter = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const formattedDate = fullDateFormatter.format(dateObj);

  const dayOfWeekFormatter = new Intl.DateTimeFormat("en-US", { weekday: "long" });
  const dayOfWeek = dayOfWeekFormatter.format(dateObj);
  const isWeekend = dayOfWeek === "Saturday" || dayOfWeek === "Sunday";

  const formattedShortDate = `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;

  // Time representations (12h and 24h)
  const hour12Num = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  const ampm = parts.hour >= 12 ? "PM" : "AM";
  const formattedTime12 = `${String(hour12Num).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")} ${ampm}`;
  const formattedTime24 = `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;

  // Day difference calculation (compare target local date vs source local date)
  const sourceDateUtc = Date.UTC(sourceWallClock.year, sourceWallClock.month - 1, sourceWallClock.day);
  const targetDateUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
  const dayDifference = Math.round((targetDateUtc - sourceDateUtc) / 86400000);

  const isNextDay = dayDifference > 0;
  const isPrevDay = dayDifference < 0;
  const isSameDay = dayDifference === 0;

  // Relative hours difference vs source
  const hoursDifference = (offsetMinutes - sourceOffsetMinutes) / 60;

  // Working hours and meeting suitability
  const hour = parts.hour;
  const isWorkingHours =
    !isWeekend && hour >= workingHours.startHour && hour < workingHours.endHour;

  let workSuitability: WorkSuitability = "suitable";
  let suitabilityReason = "Within standard working hours";

  if (isWeekend) {
    workSuitability = "unsuitable";
    suitabilityReason = `Weekend (${dayOfWeek})`;
  } else if (isWorkingHours) {
    workSuitability = "suitable";
    suitabilityReason = `Business hours (${String(workingHours.startHour).padStart(2, "0")}:00 – ${String(workingHours.endHour).padStart(2, "0")}:00)`;
  } else if (
    (hour >= Math.max(0, workingHours.startHour - 2) && hour < workingHours.startHour) ||
    (hour >= workingHours.endHour && hour < Math.min(24, workingHours.endHour + 4))
  ) {
    workSuitability = "warning";
    suitabilityReason = "Early morning or late afternoon / evening";
  } else {
    workSuitability = "unsuitable";
    suitabilityReason = "Overnight / sleeping hours";
  }

  return {
    timeZone,
    city,
    country,
    wallClock: {
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: parts.hour,
      minute: parts.minute,
    },
    formattedDate,
    formattedShortDate,
    formattedTime12,
    formattedTime24,
    dayOfWeek,
    timeZoneAbbr,
    utcOffsetString: offsetString,
    offsetMinutes,
    dayDifference,
    hoursDifference,
    isNextDay,
    isPrevDay,
    isSameDay,
    isWeekend,
    isWorkingHours,
    workSuitability,
    suitabilityReason,
  };
}

/**
 * Primary conversion engine: Converts source wall-clock time to target timezone(s).
 */
export function convertTimeZone(
  sourceWallClock: WallClockTime,
  sourceZone: string,
  targetZone: string,
  workingHours: WorkingHoursConfig = DEFAULT_WORKING_HOURS
): ConversionOutput {
  const resolution = wallClockToUtcInstant(sourceWallClock, sourceZone);
  const sourceOffset = getZoneOffset(resolution.utcDate, sourceZone);

  const sourceResult = formatInstantInZone(
    resolution.utcDate,
    sourceZone,
    sourceWallClock,
    sourceOffset.offsetMinutes,
    workingHours
  );

  const targetResult = formatInstantInZone(
    resolution.utcDate,
    targetZone,
    sourceWallClock,
    sourceOffset.offsetMinutes,
    workingHours
  );

  return {
    source: sourceResult,
    target: targetResult,
    isDstGap: resolution.isDstGap,
    isDstAmbiguous: resolution.isDstAmbiguous,
    transitionNotice: resolution.notice,
    utcDate: resolution.utcDate,
  };
}

/**
 * Multi-comparison engine: Compares multiple target zones against the source wall-clock time.
 */
export function compareMultipleTimeZones(
  sourceWallClock: WallClockTime,
  sourceZone: string,
  targetZones: string[],
  workingHours: WorkingHoursConfig = DEFAULT_WORKING_HOURS
): ConversionOutput {
  const resolution = wallClockToUtcInstant(sourceWallClock, sourceZone);
  const sourceOffset = getZoneOffset(resolution.utcDate, sourceZone);

  const sourceResult = formatInstantInZone(
    resolution.utcDate,
    sourceZone,
    sourceWallClock,
    sourceOffset.offsetMinutes,
    workingHours
  );

  const comparisonResults = targetZones.map((tz) =>
    formatInstantInZone(
      resolution.utcDate,
      tz,
      sourceWallClock,
      sourceOffset.offsetMinutes,
      workingHours
    )
  );

  return {
    source: sourceResult,
    comparisonResults,
    isDstGap: resolution.isDstGap,
    isDstAmbiguous: resolution.isDstAmbiguous,
    transitionNotice: resolution.notice,
    utcDate: resolution.utcDate,
  };
}
