export function instant(value?: string): Date | undefined {
  const datePart = value?.match(/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/)?.[1];
  if (!value || !datePart) return undefined;

  const calendarDate = new Date(`${datePart}T00:00:00Z`);
  if (!Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== datePart) return undefined;

  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

export function localDateKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function dateOnly(value?: string): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return localDateKey(date) === value ? date : undefined;
}

export function displayDate(date?: Date, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return date?.toLocaleString(undefined, options);
}

export function greetingFor(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
