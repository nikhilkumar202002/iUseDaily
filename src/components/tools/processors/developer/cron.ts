/**
 * Standard five-field (Unix/Vixie) cron: minute hour day-of-month month day-of-week.
 * Quartz/Spring formats (seconds, years, L, W, #, ?) are deliberately rejected.
 */

import { zonedParts, zonedToUtc } from "./time";

export type CronField = { values: number[]; star: boolean; any: boolean };
export type CronSchedule = { minute: CronField; hour: CronField; dom: CronField; month: CronField; dow: CronField; source: string };

const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const dayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const macros: Record<string, string> = {
  "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *",
};
const specs = [
  { name: "minute", min: 0, max: 59 },
  { name: "hour", min: 0, max: 23 },
  { name: "day of month", min: 1, max: 31 },
  { name: "month", min: 1, max: 12, names: monthNames },
  { name: "day of week", min: 0, max: 7, names: dayNames },
] as const;

function parseNumber(token: string, spec: (typeof specs)[number]) {
  const upper = token.toUpperCase();
  if ("names" in spec && spec.names) {
    const index = spec.names.indexOf(upper);
    if (index >= 0) return index + spec.min;
  }
  if (!/^\d+$/.test(token)) throw new Error(`“${token}” is not a valid ${spec.name} value.`);
  const value = Number(token);
  if (value < spec.min || value > spec.max) throw new Error(`${spec.name[0].toUpperCase() + spec.name.slice(1)} ${value} is outside ${spec.min}–${spec.max}.`);
  return value;
}

function parseField(text: string, index: number): CronField {
  const spec = specs[index];
  if (/[?#]/.test(text) || /(^|[,/-])(\d*[LW]|LW)(?=$|[,/-])/i.test(text)) {
    throw new Error(`“${text}” uses Quartz syntax (L, W, # or ?), which standard cron does not support.`);
  }
  const values = new Set<number>();
  for (const part of text.split(",")) {
    if (!part) throw new Error(`Empty list item in the ${spec.name} field.`);
    const [range, stepText, extra] = part.split("/");
    if (extra !== undefined) throw new Error(`“${part}” has more than one “/”.`);
    let step = 1;
    if (stepText !== undefined) {
      if (!/^\d+$/.test(stepText) || Number(stepText) < 1) throw new Error(`Step “/${stepText}” must be a positive whole number.`);
      step = Number(stepText);
    }
    let start: number;
    let end: number;
    if (range === "*") {
      start = spec.min;
      end = spec.name === "day of week" ? 6 : spec.max;
    } else if (range.includes("-")) {
      const [a, b] = range.split("-");
      start = parseNumber(a, spec);
      end = parseNumber(b, spec);
      if (start > end) throw new Error(`Range ${range} in the ${spec.name} field runs backwards.`);
    } else {
      start = parseNumber(range, spec);
      end = stepText !== undefined ? (spec.name === "day of week" ? 6 : spec.max) : start;
    }
    for (let value = start; value <= end; value += step) values.add(spec.name === "day of week" && value === 7 ? 0 : value);
  }
  const sorted = [...values].sort((a, b) => a - b);
  const full = spec.name === "day of week" ? 7 : spec.max - spec.min + 1;
  return { values: sorted, star: text.startsWith("*"), any: sorted.length === full };
}

export function parseCron(expression: string): CronSchedule {
  const source = expression.trim().replace(/\s+/g, " ");
  if (!source) throw new Error("Enter a cron expression.");
  if (source.startsWith("@")) {
    if (source === "@reboot") throw new Error("@reboot runs at startup, not on a schedule, so it has no next run times.");
    const expanded = macros[source.toLowerCase()];
    if (!expanded) throw new Error(`Unknown macro ${source}.`);
    return { ...parseCron(expanded), source };
  }
  const fields = source.split(" ");
  if (fields.length === 6 || fields.length === 7) {
    throw new Error(`This has ${fields.length} fields. It looks like a Quartz or Spring expression with seconds${fields.length === 7 ? " and years" : ""}. Only standard 5-field cron is supported.`);
  }
  if (fields.length !== 5) throw new Error(`Standard cron has 5 fields (minute hour day-of-month month day-of-week); this has ${fields.length}.`);
  const [minute, hour, dom, month, dow] = fields.map(parseField);
  return { minute, hour, dom, month, dow, source };
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Vixie cron rule: when both day fields are restricted, either may match. */
function dayMatches(schedule: CronSchedule, year: number, month: number, day: number) {
  if (!schedule.month.values.includes(month)) return false;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const domOk = schedule.dom.values.includes(day);
  const dowOk = schedule.dow.values.includes(weekday);
  if (schedule.dom.star || schedule.dow.star) return domOk && dowOk;
  return domOk || dowOk;
}

/** Next run instants (epoch ms) strictly after `from`, in the given IANA zone. */
export function nextRuns(schedule: CronSchedule, from: number, zone: string, count = 10, maxYears = 8) {
  const runs: number[] = [];
  const start = zonedParts(from, zone);
  let year = start.year;
  let month = start.month;
  let day = start.day;
  const maxDays = Math.ceil(maxYears * 366);
  for (let d = 0; d < maxDays && runs.length < count; d++) {
    if (day <= daysInMonth(year, month) && dayMatches(schedule, year, month, day)) {
      for (const hour of schedule.hour.values) {
        for (const minute of schedule.minute.values) {
          const resolved = zonedToUtc({ year, month, day, hour, minute, second: 0 }, zone);
          // DST: skipped local times do not run; repeated times run once (first occurrence).
          const instant = resolved.kind === "exact" ? resolved.ms : resolved.kind === "ambiguous" ? resolved.earlier : undefined;
          if (instant !== undefined && instant > from && !runs.includes(instant)) runs.push(instant);
          if (runs.length >= count) break;
        }
        if (runs.length >= count) break;
      }
    }
    day++;
    if (day > daysInMonth(year, month)) {
      day = 1;
      month++;
      if (month > 12) { month = 1; year++; }
    }
  }
  return runs.sort((a, b) => a - b).slice(0, count);
}

const pad = (n: number) => String(n).padStart(2, "0");

function list(values: number[], label: (value: number) => string) {
  const ranges: string[] = [];
  for (let i = 0; i < values.length; i++) {
    let j = i;
    while (j + 1 < values.length && values[j + 1] === values[j] + 1) j++;
    ranges.push(j - i >= 2 ? `${label(values[i])} through ${label(values[j])}` : j > i ? `${label(values[i])} and ${label(values[j])}` : label(values[i]));
    i = j;
  }
  return ranges.length > 1 ? `${ranges.slice(0, -1).join(", ")} and ${ranges.at(-1)}` : ranges[0];
}

function stepOf(field: CronField, max: number, min = 0) {
  const v = field.values;
  if (v.length < 2 || v[0] !== min) return undefined;
  const step = v[1] - v[0];
  return v.every((value, i) => value === min + i * step) && v.at(-1)! + step > max ? step : undefined;
}

const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const fullMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function describeCron(schedule: CronSchedule) {
  const { minute, hour, dom, month, dow } = schedule;
  let time: string;
  const minuteStep = stepOf(minute, 59);
  const hourStep = stepOf(hour, 23);
  if (minute.any && hour.any) time = "Every minute";
  else if (minute.any) time = `Every minute during hour${hour.values.length > 1 ? "s" : ""} ${list(hour.values, pad)}`;
  else if (minuteStep && hour.any) time = `Every ${minuteStep} minutes`;
  else if (minuteStep) time = `Every ${minuteStep} minutes during hour${hour.values.length > 1 ? "s" : ""} ${list(hour.values, pad)}`;
  else if (hour.any) time = `At minute ${list(minute.values, String)} past every hour`;
  else if (hourStep && minute.values.length === 1) time = `At minute ${minute.values[0]} past every ${hourStep} hours`;
  else if (hour.values.length * minute.values.length <= 6) time = `At ${hour.values.flatMap((h) => minute.values.map((m) => `${pad(h)}:${pad(m)}`)).join(", ")}`;
  else time = `At minute ${list(minute.values, String)} past hour ${list(hour.values, pad)}`;

  const parts = [time];
  const domText = dom.any ? "" : `on day ${list(dom.values, String)} of the month`;
  const dowText = dow.any ? "" : `on ${list(dow.values, (d) => weekdayNames[d])}`;
  if (domText && dowText && !dom.star && !dow.star) parts.push(`${domText} or ${dowText}`);
  else if (domText && dowText) parts.push(`${domText} if it is also ${dowText.slice(3)}`);
  else if (domText || dowText) parts.push(domText || dowText);
  if (!month.any) parts.push(`in ${list(month.values, (m) => fullMonths[m - 1])}`);
  return parts.join(", ") + ".";
}

export const cronPresets = [
  ["Every minute", "* * * * *"], ["Every 5 minutes", "*/5 * * * *"], ["Every 15 minutes", "*/15 * * * *"], ["Every hour", "0 * * * *"],
  ["Every day at midnight", "0 0 * * *"], ["Every day at 09:00", "0 9 * * *"], ["Weekdays at 09:00", "0 9 * * 1-5"],
  ["Every Monday at 08:30", "30 8 * * 1"], ["First day of every month", "0 0 1 * *"], ["Every quarter (1 Jan, Apr, Jul, Oct)", "0 0 1 1,4,7,10 *"],
] as const;
