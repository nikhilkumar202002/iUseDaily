import type { CalendarEvent, Reminder } from "../../types/organizer";
import { instant, localDateKey } from "../../lib/organizer/dates";
import type { OrganizerRepositories } from "../../lib/organizer/repositories";

import type { TaskData } from "./tasks/task-repository";
import { compareDueDate, isOpenTask, isOverdue, tasksDueBetween } from "./tasks/task-date";

import type { NoteData } from "./notes/note-repository";

export interface DashboardRecords extends TaskData, NoteData {
  reminders: Reminder[];
  events: CalendarEvent[];
}

export async function readDashboardRecords(repositories: Pick<OrganizerRepositories, "tasks" | "notes" | "reminders" | "events">): Promise<DashboardRecords> {
  const [taskData, noteData, reminders, events] = await Promise.all([
    repositories.tasks.snapshot(),
    repositories.notes.snapshot(),
    repositories.reminders.list(),
    repositories.events.list(),
  ]);
  return { ...taskData, ...noteData, reminders, events };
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

  const active = records.tasks.filter(isOpenTask);
  const completed = records.tasks.filter((task) => task.status === "completed");
  const completedToday = completed.filter((task) => todayInstant(task.completedAt)).length;
  const todaysTasks = [
    ...tasksDueBetween(active, today, today).sort(compareDueDate),
    ...completed.filter((task) => todayInstant(task.completedAt)),
  ];
  const upcomingTasks = tasksDueBetween(active, today)
    .filter((task) => task.dueDate !== today).sort(compareDueDate).slice(0, 5);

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

  const activeNotes = records.notes.filter((note) => !note.deletedAt && !note.isArchived);
  const recentNotes = sortByLastModified(activeNotes).slice(0, 3);
  const pinnedNotes = sortByLastModified(activeNotes.filter((note) => note.isPinned)).slice(0, 3);

  return {
    counts: {
      pendingTasks: active.length,
      overdueTasks: active.filter((task) => isOverdue(task, now)).length,
      completedToday,
      upcomingReminders: reminders.length,
      eventsToday: scheduled.filter(({ date }) => localDateKey(date) === today).length,
    },
    todaysTasks,
    upcomingTasks,
    completionProgress: { completed: completed.length, total: completed.length + active.length },
    recentNotes,
    pinnedNotes,
    reminders: reminders.slice(0, 4),
    schedule: Array.from(schedule.values()),
  };
}
