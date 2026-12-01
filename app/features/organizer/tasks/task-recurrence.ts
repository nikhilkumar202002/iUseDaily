import type { TaskRecurrence } from "../../../types/organizer";
import { addCalendarDays, calendarDate, calendarKey } from "./task-date";

const daysInWeek = 7;
const dayInMs = 86_400_000;

function weekStart(date: Date) {
  return addCalendarDays(date, -((date.getUTCDay() + 6) % daysInWeek));
}

function anchoredMonth(date: Date, months: number, anchor: Date) {
  const next = new Date(date);
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + months);
  const last = new Date(next);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  next.setUTCDate(Math.min(anchor.getUTCDate(), last.getUTCDate()));
  return next;
}

/**
 * Generates one successor from the scheduled date. Date arithmetic uses UTC
 * calendar fields so the stored local date and due time survive timezone changes.
 * Weekly intervals are anchored to Monday. Month/year rules clamp to the last
 * day as needed and resume the original day when the target month allows it.
 */
export function nextOccurrence(rule: TaskRecurrence, scheduled: string, anchorDate: string, occurrence: number) {
  const current = calendarDate(scheduled);
  const anchor = calendarDate(anchorDate);
  if (!current || !anchor || !Number.isInteger(rule.interval) || rule.interval < 1) return;
  if (rule.maxOccurrences !== undefined && occurrence >= rule.maxOccurrences) return;

  let next: Date | undefined;
  switch (rule.frequency) {
    case "daily":
      next = addCalendarDays(current, rule.interval);
      break;
    case "weekly": {
      const weekdays = rule.weekdays?.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
      if (!weekdays?.length) {
        next = addCalendarDays(current, rule.interval * daysInWeek);
        break;
      }
      const anchorWeek = weekStart(anchor);
      const currentWeek = weekStart(current);
      const elapsedWeeks = Math.round((currentWeek.getTime() - anchorWeek.getTime()) / (daysInWeek * dayInMs));
      const activeWeek = Math.max(0, Math.ceil(elapsedWeeks / rule.interval) * rule.interval);
      const offsets = weekdays.map((day) => (day + 6) % daysInWeek).sort((a, b) => a - b);
      const candidates = offsets.map((day) => addCalendarDays(anchorWeek, activeWeek * daysInWeek + day));
      next = candidates.find((date) => date > current) ??
        addCalendarDays(anchorWeek, (activeWeek + rule.interval) * daysInWeek + offsets[0]);
      break;
    }
    case "monthly":
      next = anchoredMonth(current, rule.interval, anchor);
      break;
    case "yearly":
      next = anchoredMonth(current, 12 * rule.interval, anchor);
      break;
  }

  const key = next && calendarKey(next);
  if (key && (!rule.endDate || key <= rule.endDate)) return key;
}

export function nextStartDate(start: string | undefined, due: string, nextDue: string) {
  const date = calendarDate(start);
  const from = calendarDate(due);
  const to = calendarDate(nextDue);
  if (date && from && to) return calendarKey(addCalendarDays(date, (to.getTime() - from.getTime()) / dayInMs));
}
