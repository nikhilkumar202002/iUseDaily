import {
  recurrenceFrequencies, taskPriorities, taskStatuses,
  type Subtask, type Task, type TaskCategory, type TaskStatus,
} from "../../../types/organizer";
import { calendarDate, tasksDueBetween, validTime } from "./task-date";
import { nextOccurrence, nextStartDate } from "./task-recurrence";

export interface TaskData {
  tasks: Task[];
  subtasks: Subtask[];
  taskCategories: TaskCategory[];
}

export type TaskStore = keyof TaskData;
export type TaskMaps = { [K in TaskStore]: Map<string, TaskData[K][number]> };
export const taskStores = ["tasks", "subtasks", "taskCategories"] as const;

export interface TaskStorage {
  readTaskData(): Promise<TaskData>;
  changeTaskData<T>(change: (data: TaskMaps) => T): Promise<T>;
}

export type TaskInput = Pick<Task, "title" | "description" | "priority" | "categoryId" |
  "startDate" | "dueDate" | "dueTime" | "estimatedMinutes" | "recurrence"> &
  { status?: TaskStatus; tags?: string[] };
export type SubtaskInput = Pick<Subtask, "title" | "completed"> & { id?: string };
export type TaskPatch = Partial<Pick<Task, "priority" | "categoryId" | "dueDate" | "status">>;
export type DeletedTasks = Pick<TaskData, "tasks" | "subtasks">;

export interface TaskRepository {
  snapshot(): Promise<TaskData>;
  list(): Promise<Task[]>;
  dueBetween(start: string, end: string): Promise<Task[]>;
  create(input: TaskInput, subtasks?: SubtaskInput[]): Promise<string>;
  edit(id: string, input: TaskInput, subtasks: SubtaskInput[], expectedUpdatedAt: string): Promise<void>;
  patch(ids: readonly string[], patch: TaskPatch): Promise<void>;
  setCompleted(id: string, complete: boolean): Promise<void>;
  duplicate(id: string): Promise<string>;
  move(id: string, status: TaskStatus, relativeTo?: string, placement?: "before" | "after"): Promise<void>;
  delete(ids: readonly string[]): Promise<DeletedTasks>;
  restore(deleted: DeletedTasks): Promise<void>;
  saveCategory(input: Pick<TaskCategory, "name" | "color">, id?: string): Promise<string>;
  deleteCategory(id: string): Promise<void>;
}

function requiredText(value: string, label: string, max: number) {
  const text = value.trim();
  if (!text) throw new Error(`Enter ${label}.`);
  if (text.length > max) throw new Error(`Use at most ${max} characters for ${label}.`);
  return text;
}

function validateTask(input: TaskInput, data: TaskMaps) {
  const title = requiredText(input.title, "a task title", 160);
  const status = input.status ?? "todo";
  const { startDate, dueDate, dueTime, estimatedMinutes, categoryId, recurrence } = input;
  const description = input.description?.trim() || undefined;
  if (description && description.length > 20_000) throw new Error("Use at most 20,000 characters for the description.");
  if (!taskStatuses.includes(status) || !taskPriorities.includes(input.priority)) throw new Error("Choose a valid status and priority.");
  if (categoryId && !data.taskCategories.has(categoryId)) throw new Error("This category is no longer available.");
  if ((startDate && !calendarDate(startDate)) || (dueDate && !calendarDate(dueDate))) throw new Error("Enter valid calendar dates.");
  if (startDate && dueDate && startDate > dueDate) throw new Error("Start date must be on or before the due date.");
  if (dueTime && (!dueDate || !validTime(dueTime))) throw new Error("A due time needs a valid due date.");
  if (estimatedMinutes !== undefined && (!Number.isInteger(estimatedMinutes) || estimatedMinutes < 1 || estimatedMinutes > 525_600)) {
    throw new Error("Enter a whole number from 1 to 525,600 minutes.");
  }
  if (recurrence) {
    if (!dueDate) throw new Error("A recurring task needs a due date.");
    if (!recurrenceFrequencies.includes(recurrence.frequency) ||
        !Number.isInteger(recurrence.interval) || recurrence.interval < 1 || recurrence.interval > 999) {
      throw new Error("Enter a recurrence interval from 1 to 999.");
    }
    if (recurrence.weekdays?.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) throw new Error("Select valid weekdays.");
    if (recurrence.endDate && (!calendarDate(recurrence.endDate) || recurrence.endDate < dueDate)) {
      throw new Error("The recurrence end date must be on or after the due date.");
    }
    const max = recurrence.maxOccurrences;
    if (max !== undefined && (!Number.isInteger(max) || max < 1 || max > 10_000)) {
      throw new Error("Enter an occurrence limit from 1 to 10,000.");
    }
  }

  const tags = Array.from(new Map((input.tags ?? []).map((tag) => tag.trim()).filter(Boolean)
    .map((tag) => [tag.toLowerCase(), tag])).values());
  if (tags.length > 30 || tags.some((tag) => tag.length > 50)) throw new Error("Use up to 30 tags of 50 characters each.");
  return { title, description, status, priority: input.priority, tags, startDate, dueDate, dueTime, estimatedMinutes, categoryId, recurrence };
}

function timestamp(after?: string) {
  return new Date(Math.max(Date.now(), (Date.parse(after ?? "") || 0) + 1)).toISOString();
}

function entity(now: string) {
  return { id: globalThis.crypto.randomUUID(), createdAt: now, updatedAt: now };
}

function getTask(data: TaskMaps, id: string) {
  const task = data.tasks.get(id);
  if (!task) throw new Error("This task is no longer available.");
  return task;
}

function endOrder(data: TaskMaps) {
  let last = -1;
  for (const task of data.tasks.values()) last = Math.max(last, task.sortOrder);
  return last + 1;
}

function orderedSubtasks(data: TaskMaps, taskId: string) {
  return Array.from(data.subtasks.values()).filter((subtask) => subtask.taskId === taskId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function saveSubtasks(data: TaskMaps, taskId: string, inputs: SubtaskInput[], now: string) {
  const previous = new Map(orderedSubtasks(data, taskId).map((subtask) => [subtask.id, subtask]));
  for (const [sortOrder, input] of inputs.entries()) {
    const title = requiredText(input.title, "a subtask title", 160);
    const current = input.id ? previous.get(input.id) : undefined;
    if (input.id && !current) throw new Error("The subtasks changed. Reopen this task to edit it.");
    if (current) previous.delete(current.id);
    if (current?.title === title && current.completed === input.completed && current.sortOrder === sortOrder) continue;
    const subtask = {
      ...(current ?? entity(now)), taskId, title, completed: input.completed, sortOrder, updatedAt: now,
    };
    data.subtasks.set(subtask.id, subtask);
  }
  for (const id of previous.keys()) data.subtasks.delete(id);
}

function copySubtasks(data: TaskMaps, from: string, to: string, now: string) {
  for (const subtask of orderedSubtasks(data, from)) {
    const copy = { ...subtask, ...entity(now), taskId: to, completed: false };
    data.subtasks.set(copy.id, copy);
  }
}

function saveTask(data: TaskMaps, task: Task, previous?: Task) {
  if (task.status === "completed") {
    task.completedAt = previous?.completedAt ?? task.updatedAt;
    const occurrence = task.occurrence;
    if (task.recurrence && task.dueDate && previous?.status !== "completed" && !occurrence?.nextTaskId) {
      const anchorDate = occurrence?.anchorDate ?? task.dueDate;
      const number = occurrence?.number ?? 1;
      const dueDate = nextOccurrence(task.recurrence, task.dueDate, anchorDate, number);
      if (dueDate) {
        const next: Task = {
          ...task, ...entity(task.updatedAt), dueDate, sortOrder: endOrder(data), status: "todo", completedAt: undefined,
          startDate: nextStartDate(task.startDate, task.dueDate, dueDate),
          occurrence: { anchorDate, number: number + 1, previousTaskId: task.id },
        };
        data.tasks.set(next.id, next);
        copySubtasks(data, task.id, next.id, task.updatedAt);
        task.occurrence = { ...occurrence, anchorDate, number, nextTaskId: next.id };
      }
    }
  } else {
    task.completedAt = undefined;
  }
  data.tasks.set(task.id, task);
}

function applyPatch(data: TaskMaps, task: Task, patch: TaskPatch) {
  if (Object.keys(patch).every((key) => patch[key as keyof TaskPatch] === task[key as keyof TaskPatch])) return;
  const changesDue = "dueDate" in patch && patch.dueDate !== task.dueDate;
  if (changesDue && !patch.dueDate && task.recurrence) {
    throw new Error("Turn off recurrence in task details before removing its due date.");
  }
  const updated = validateTask({
    ...task, ...patch, dueTime: changesDue && !patch.dueDate ? undefined : task.dueTime,
  }, data);
  const occurrence = changesDue && updated.dueDate && task.occurrence && !task.occurrence.nextTaskId
    ? { ...task.occurrence, anchorDate: updated.dueDate }
    : task.occurrence;
  saveTask(data, { ...task, ...updated, occurrence, updatedAt: timestamp(task.updatedAt) }, task);
}

export function createTaskRepository(storage: TaskStorage): TaskRepository {
  return {
    snapshot: () => storage.readTaskData(),
    list: async () => (await storage.readTaskData()).tasks,
    dueBetween: async (start, end) => tasksDueBetween((await storage.readTaskData()).tasks, start, end),
    create: (input, subtasks = []) => storage.changeTaskData((data) => {
      const now = timestamp();
      const task: Task = { ...validateTask(input, data), ...entity(now), sortOrder: endOrder(data) };
      data.tasks.set(task.id, task);
      saveSubtasks(data, task.id, subtasks, now);
      saveTask(data, task);
      return task.id;
    }),
    edit: (id, input, subtasks, expectedUpdatedAt) => storage.changeTaskData((data) => {
      const current = getTask(data, id);
      if (current.updatedAt !== expectedUpdatedAt) throw new Error("This task changed. Close and reopen it to edit the latest version.");
      const fields = validateTask(input, data);
      const now = timestamp(current.updatedAt);
      const occurrence = fields.dueDate !== current.dueDate && fields.dueDate && current.occurrence && !current.occurrence.nextTaskId
        ? { ...current.occurrence, anchorDate: fields.dueDate }
        : current.occurrence;
      saveSubtasks(data, id, subtasks, now);
      saveTask(data, { ...current, ...fields, occurrence, updatedAt: now }, current);
    }),
    patch: (ids, patch) => storage.changeTaskData((data) => {
      for (const id of new Set(ids)) applyPatch(data, getTask(data, id), patch);
    }),
    setCompleted: (id, complete) => storage.changeTaskData((data) => {
      const task = getTask(data, id);
      if (complete && task.status !== "completed") applyPatch(data, task, { status: "completed" });
      if (!complete && task.status === "completed") applyPatch(data, task, { status: "todo" });
    }),
    duplicate: (id) => storage.changeTaskData((data) => {
      const task = getTask(data, id);
      const now = timestamp();
      const copy: Task = {
        ...task, ...entity(now), title: `${task.title.slice(0, 153)} (copy)`,
        sortOrder: endOrder(data), status: "todo", completedAt: undefined, occurrence: undefined,
      };
      data.tasks.set(copy.id, copy);
      copySubtasks(data, task.id, copy.id, now);
      return copy.id;
    }),
    move: (id, status, relativeTo, placement = "before") => storage.changeTaskData((data) => {
      if (id === relativeTo) return;
      const task = getTask(data, id);
      if (task.status !== status) applyPatch(data, task, { status });
      const ordered = Array.from(data.tasks.values()).filter((item) => item.id !== id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
      const target = ordered.findIndex((item) => item.id === relativeTo && (task.status === status || item.status === status));
      let index = target === -1 ? ordered.length : target + Number(placement === "after");
      if (target === -1) {
        for (let i = ordered.length - 1; i >= 0; i--) {
          if (ordered[i].status === status) { index = i + 1; break; }
        }
      }
      ordered.splice(index, 0, getTask(data, id));
      ordered.forEach((item, sortOrder) => {
        if (item.sortOrder !== sortOrder) data.tasks.set(item.id, { ...item, sortOrder });
      });
    }),
    delete: (ids) => storage.changeTaskData((data) => {
      const tasks = Array.from(new Set(ids), (id) => getTask(data, id));
      const deletedIds = new Set(ids);
      const subtasks = Array.from(data.subtasks.values()).filter(({ taskId }) => deletedIds.has(taskId));
      for (const task of tasks) data.tasks.delete(task.id);
      for (const subtask of subtasks) data.subtasks.delete(subtask.id);
      return { tasks, subtasks };
    }),
    restore: ({ tasks, subtasks }) => storage.changeTaskData((data) => {
      if (tasks.some(({ id }) => data.tasks.has(id)) || subtasks.some(({ id }) => data.subtasks.has(id))) {
        throw new Error("These tasks have already been restored.");
      }
      for (const task of tasks) {
        const hasCategory = task.categoryId && data.taskCategories.has(task.categoryId);
        data.tasks.set(task.id, hasCategory || !task.categoryId ? task : { ...task, categoryId: undefined });
      }
      for (const subtask of subtasks) data.subtasks.set(subtask.id, subtask);
    }),
    saveCategory: ({ name, color }, id) => storage.changeTaskData((data) => {
      const title = requiredText(name, "a category name", 60);
      if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Choose a valid category color.");
      const current = id ? data.taskCategories.get(id) : undefined;
      if (id && !current) throw new Error("This category is no longer available.");
      if (Array.from(data.taskCategories.values()).some((item) => item.id !== id && item.name.toLowerCase() === title.toLowerCase())) {
        throw new Error("A category with that name already exists.");
      }
      const now = timestamp(current?.updatedAt);
      const category = { ...(current ?? entity(now)), name: title, color, updatedAt: now };
      data.taskCategories.set(category.id, category);
      return category.id;
    }),
    deleteCategory: (id) => storage.changeTaskData((data) => {
      if (!data.taskCategories.delete(id)) throw new Error("This category is no longer available.");
      for (const task of data.tasks.values()) {
        if (task.categoryId === id) data.tasks.set(task.id, { ...task, categoryId: undefined, updatedAt: timestamp(task.updatedAt) });
      }
    }),
  };
}
