import type { CalendarEvent, Note, Reminder, Task } from "../../types/organizer";
import { dateOnly, instant, localDateKey } from "../../lib/organizer/dates";
import type { OrganizerRepositories } from "../../lib/organizer/repositories";

export interface DashboardRecords {
  tasks: Task[];
  notes: Note[];
  reminders: Reminder[];
  events: CalendarEvent[];
}

export async function readDashboardRecords(repositories: Pick<OrganizerRepositories, keyof DashboardRecords>): Promise<DashboardRecords> {
  const [tasks, notes, reminders, events] = await Promise.all([
    repositories.tasks.list(),
    repositories.notes.list(),
    repositories.reminders.list(),
    repositories.events.list(),
  ]);
  return { tasks, notes, reminders, events };
}

export function sortByLastModified<T extends { updatedAt: string }>(records: T[]) {
  return [...records].sort((a, b) => {
    const first = instant(a.updatedAt)?.getTime() ?? -Infinity;
    const second = instant(b.updatedAt)?.getTime() ?? -Infinity;
    return first === second ? 0 : second - first;
  });
}

export function getDashboardData(records: DashboardRecords, now: Date) {
  const today = localDateKey(now);
  const todayInstant = (value?: string) => {
    const date = instant(value);
    return date ? localDateKey(date) === today : false;
  };

  const todaysTasks: Task[] = [];
  let pendingTasks = 0;
  let completedToday = 0;
  for (const task of records.tasks) {
    if (task.status === "pending") pendingTasks++;
    const completed = task.status === "completed" && todayInstant(task.completedAt);
    if (completed) completedToday++;
    if (completed || (dateOnly(task.dueDate) && task.dueDate === today)) todaysTasks.push(task);
  }
  todaysTasks.sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed"));

  const reminders = records.reminders
    .flatMap((reminder) => {
      const date = instant(reminder.remindAt);
      return reminder.status === "pending" && date && date >= now ? [{ reminder, date }] : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const scheduled = records.events
    .flatMap((event) => {
      const date = instant(event.startsAt);
      return event.status === "scheduled" && date ? [{ event, date }] : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const schedule = new Map<string, typeof scheduled>();
  for (const entry of scheduled.filter(({ date }) => date >= now).slice(0, 6)) {
    const key = localDateKey(entry.date);
    const group = schedule.get(key);
    if (group) group.push(entry);
    else schedule.set(key, [entry]);
  }

  const recentNotes = sortByLastModified(records.notes).slice(0, 3);

  return {
    counts: {
      pendingTasks,
      completedToday,
      upcomingReminders: reminders.length,
      eventsToday: scheduled.filter(({ date }) => localDateKey(date) === today).length,
    },
    todaysTasks,
    recentNotes,
    reminders: reminders.slice(0, 4),
    schedule: Array.from(schedule.values()),
  };
}
