import type { Task } from "../../../types/organizer";
import { localDateKey } from "../../../lib/organizer/dates";

export function calendarDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value) return date;
}

export function calendarKey(date: Date) {
  return Number.isFinite(date.getTime()) && date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999
    ? date.toISOString().slice(0, 10)
    : undefined;
}

export function addCalendarDays(date: Date, days: number) {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted;
}

export function validTime(value?: string) {
  return !!value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isOpenTask(task: Pick<Task, "status">) {
  return task.status === "todo" || task.status === "in_progress";
}

export function isOverdue(task: Task, now: Date) {
  const due = task.dueDate;
  if (!isOpenTask(task) || !due || !calendarDate(due)) return false;
  const today = localDateKey(now);
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const dueTime = task.dueTime;
  if (due < today) return true;
  if (due !== today || !dueTime || !validTime(dueTime)) return false;
  return dueTime < time || (dueTime === time && (now.getSeconds() > 0 || now.getMilliseconds() > 0));
}

export function tasksDueBetween(tasks: readonly Task[], start?: string, end?: string) {
  return tasks.filter(({ dueDate }) =>
    dueDate && calendarDate(dueDate) && (!start || dueDate >= start) && (!end || dueDate <= end),
  );
}

export function compareDueDate(a: Task, b: Task) {
  return (a.dueDate ?? "9999-99-99").localeCompare(b.dueDate ?? "9999-99-99") ||
    (a.dueTime ?? "24:00").localeCompare(b.dueTime ?? "24:00");
}

export function displayDueDate(value?: string) {
  const date = calendarDate(value);
  return date?.toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" });
}

export function displayDueTime(value?: string) {
  if (!validTime(value)) return;
  return new Date(`2000-01-01T${value}:00Z`).toLocaleTimeString(undefined, { timeStyle: "short", timeZone: "UTC" });
}
