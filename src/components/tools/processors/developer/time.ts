/**
 * Timezone-aware date helpers using Intl (IANA zones), plus Unix timestamp
 * parsing. Wall-clock conversion reports DST gaps and overlaps explicitly.
 */

export type WallTime = { year: number; month: number; day: number; hour: number; minute: number; second: number };

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(zone: string) {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short",
    });
    formatters.set(zone, f);
  }
  return f;
}

export function isValidZone(zone: string) {
  try {
    formatter(zone);
    return true;
  } catch {
    return false;
  }
}

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Wall-clock parts of an instant in a zone (weekday 0 = Sunday). */
export function zonedParts(ms: number, zone: string): WallTime & { weekday: number } {
  const parts = Object.fromEntries(formatter(zone).formatToParts(new Date(ms)).map(({ type, value }) => [type, value]));
  return {
    year: Number(parts.year), month: Number(parts.month), day: Number(parts.day),
    hour: Number(parts.hour) % 24, minute: Number(parts.minute), second: Number(parts.second),
    weekday: weekdays.indexOf(parts.weekday),
  };
}

/** Offset of the zone from UTC in minutes at an instant (e.g. +330 for IST). */
export function zoneOffsetMinutes(ms: number, zone: string) {
  const p = zonedParts(ms, zone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
}

export function formatOffset(minutes: number) {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

export type ZonedResolution =
  | { kind: "exact"; ms: number }
  | { kind: "ambiguous"; earlier: number; later: number }
  | { kind: "nonexistent"; next: number };

/** Converts a wall-clock time in a zone to UTC, reporting DST gaps/overlaps. */
export function zonedToUtc(wall: WallTime, zone: string): ZonedResolution {
  const target = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  const candidates = new Set<number>();
  // Offsets in use within ±1 day cover every DST transition.
  for (const probe of [target - 86400000, target, target + 86400000]) {
    const ms = target - zoneOffsetMinutes(probe, zone) * 60000;
    const p = zonedParts(ms, zone);
    if (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) === target) candidates.add(ms);
  }
  const sorted = [...candidates].sort((a, b) => a - b);
  if (sorted.length === 1) return { kind: "exact", ms: sorted[0] };
  if (sorted.length > 1) return { kind: "ambiguous", earlier: sorted[0], later: sorted[sorted.length - 1] };
  // Gap: the first valid instant after the skipped wall time.
  const before = target - zoneOffsetMinutes(target - 86400000, zone) * 60000;
  return { kind: "nonexistent", next: before };
}

export function formatInZone(ms: number, zone: string) {
  const p = zonedParts(ms, zone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)} (UTC${formatOffset(zoneOffsetMinutes(ms, zone))})`;
}

export type TimestampUnit = "seconds" | "milliseconds" | "microseconds" | "nanoseconds";

export const unitFactor: Record<TimestampUnit, number> = { seconds: 1000, milliseconds: 1, microseconds: 0.001, nanoseconds: 0.000001 };

/** Suggests a unit from the number of integer digits (never applied silently). */
export function detectTimestampUnit(raw: string): { unit: TimestampUnit; reason: string } | undefined {
  const digits = raw.trim().replace(/^-/, "").split(".")[0];
  if (!/^\d+$/.test(digits)) return undefined;
  if (digits.length <= 11) return { unit: "seconds", reason: `${digits.length} digits — typical of Unix seconds` };
  if (digits.length <= 14) return { unit: "milliseconds", reason: `${digits.length} digits — typical of Unix milliseconds` };
  if (digits.length <= 17) return { unit: "microseconds", reason: `${digits.length} digits — typical of microseconds` };
  return { unit: "nanoseconds", reason: `${digits.length} digits — typical of nanoseconds` };
}

/** Parses a Unix timestamp in the given unit to epoch milliseconds. */
export function timestampToMs(raw: string, unit: TimestampUnit) {
  const value = raw.trim();
  if (!/^-?\d+(\.\d+)?$/.test(value)) throw new Error("Enter a whole or decimal number, e.g. 1765000000.");
  let ms: number;
  if (unit === "microseconds" || unit === "nanoseconds") {
    const [int] = value.split(".");
    const big = BigInt(int);
    ms = Number(unit === "microseconds" ? big / BigInt(1000) : big / BigInt(1000000));
  } else ms = Number(value) * unitFactor[unit];
  if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) throw new Error("This timestamp is outside the range JavaScript dates support (±273,790 years).");
  return ms;
}

/** Parses an ISO 8601 / RFC 2822 date string. Requires an explicit offset for unambiguous results. */
export function parseDateString(value: string): { ms: number; hasOffset: boolean } {
  const text = value.trim();
  if (!text) throw new Error("Enter a date.");
  const hasOffset = /(Z|[+-]\d{2}:?\d{2}|GMT|UTC)\s*$/i.test(text);
  const ms = Date.parse(text);
  if (Number.isNaN(ms)) throw new Error("This date could not be read. Use ISO 8601, e.g. 2026-12-06T09:30:00Z.");
  return { ms, hasOffset };
}

export function commonZones() {
  const fallback = ["UTC", "Asia/Kolkata", "Europe/London", "Europe/Berlin", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Asia/Singapore", "Asia/Tokyo", "Asia/Dubai", "Australia/Sydney"];
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("timeZone");
    return list?.length ? ["UTC", ...list.filter((zone) => zone !== "UTC")] : fallback;
  } catch {
    return fallback;
  }
}
