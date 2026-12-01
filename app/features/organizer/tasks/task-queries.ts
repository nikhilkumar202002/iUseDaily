import { taskPriorities, type Task, type TaskCategory } from "../../../types/organizer";
import { localDateKey } from "../../../lib/organizer/dates";
import { calendarDate, compareDueDate, isOpenTask, isOverdue } from "./task-date";

export const taskViews = [
  { id: "all", label: "All Tasks" },
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "overdue", label: "Overdue" },
  { id: "completed", label: "Completed" },
  { id: "board", label: "Board" },
] as const;

export type TaskView = (typeof taskViews)[number]["id"];
export type TaskSort = "due" | "priority" | "created" | "updated" | "title" | "manual";

export const statusLabels = { todo: "To Do", in_progress: "In Progress", completed: "Completed", cancelled: "Cancelled" };
export const priorityLabels = { none: "None", low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
export const boardStatuses = ["todo", "in_progress", "completed"] as const;

export const emptyFilters = { query: "", status: "", priority: "", category: "", tag: "", dueFrom: "", dueTo: "", noDueDate: false };
export type TaskFilters = typeof emptyFilters;

export function taskMatchesSearch(task: Task, category: string | undefined, query: string) {
  const value = [task.title, task.description, ...task.tags, category].join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every((word) => value.includes(word));
}

export function queryTasks(
  tasks: readonly Task[], categories: readonly TaskCategory[], now: Date,
  view: TaskView, filters: TaskFilters, sort: TaskSort,
) {
  const today = localDateKey(now);
  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));
  const filtered = tasks.filter((task) => {
    const due = task.dueDate && calendarDate(task.dueDate) ? task.dueDate : undefined;
    const open = isOpenTask(task);
    switch (view) {
      case "all": if (!filters.status && !open) return false; break;
      case "today": if (!open || due !== today) return false; break;
      case "upcoming": if (!open || !due || due <= today) return false; break;
      case "overdue": if (!isOverdue(task, now)) return false; break;
      case "completed": if (task.status !== "completed") return false; break;
      case "board": if (task.status === "cancelled") return false; break;
    }

    return (!filters.status || task.status === filters.status) &&
      (!filters.priority || task.priority === filters.priority) &&
      (!filters.category || (task.categoryId ?? "unassigned") === filters.category) &&
      (!filters.tag || task.tags.some((tag) => tag.toLowerCase() === filters.tag.toLowerCase())) &&
      (!filters.noDueDate || !due) &&
      (!filters.dueFrom || (!!due && due >= filters.dueFrom)) &&
      (!filters.dueTo || (!!due && due <= filters.dueTo)) &&
      taskMatchesSearch(task, categoryNames.get(task.categoryId ?? ""), filters.query);
  });

  const compare: Record<TaskSort, (a: Task, b: Task) => number> = {
    due: compareDueDate,
    priority: (a, b) => taskPriorities.indexOf(b.priority) - taskPriorities.indexOf(a.priority),
    created: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    updated: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    title: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }),
    manual: (a, b) => a.sortOrder - b.sortOrder,
  };
  return filtered.sort((a, b) => compare[sort](a, b) || a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
}
