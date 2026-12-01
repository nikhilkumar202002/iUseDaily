import type { Note, OrganizerEntities, Task, TaskPriority } from "../../types/organizer";
import { dateOnly } from "./dates";

export type StoreName = keyof OrganizerEntities;

export interface OrganizerStorage {
  list<K extends StoreName>(store: K): Promise<OrganizerEntities[K][]>;
  insert<K extends StoreName>(store: K, entity: OrganizerEntities[K]): Promise<void>;
  update<K extends StoreName>(
    store: K,
    id: string,
    change: (entity: OrganizerEntities[K]) => OrganizerEntities[K],
  ): Promise<void>;
}

interface ReadRepository<T> {
  list(): Promise<T[]>;
}

export interface CreateTaskInput {
  title: string;
  priority: TaskPriority;
  dueDate?: string;
}

export interface CreateNoteInput {
  title: string;
  body: string;
}

export type OrganizerRepositories = {
  [K in StoreName]: ReadRepository<OrganizerEntities[K]>;
} & {
  tasks: {
    create(input: CreateTaskInput): Promise<void>;
    setCompleted(id: string, complete: boolean): Promise<void>;
  };
  notes: {
    create(input: CreateNoteInput): Promise<void>;
  };
};

function recordFields(title: string) {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) throw new Error("Enter a title.");
  const now = new Date().toISOString();
  return { id: globalThis.crypto.randomUUID(), title: trimmedTitle, createdAt: now, updatedAt: now };
}

export function createOrganizerRepositories(storage: OrganizerStorage): OrganizerRepositories {
  return {
    tasks: {
      list: () => storage.list("tasks"),
      async create({ title, priority, dueDate }) {
        if (dueDate && !dateOnly(dueDate)) throw new Error("Enter a valid due date.");
        const task: Task = { ...recordFields(title), priority, dueDate, status: "pending" };
        await storage.insert("tasks", task);
      },
      setCompleted: (id, complete) =>
        storage.update("tasks", id, (task) => {
          if ((task.status === "completed") === complete) return task;
          const now = new Date().toISOString();
          return {
            ...task,
            status: complete ? "completed" : "pending",
            updatedAt: now,
            completedAt: complete ? now : undefined,
          };
        }),
    },
    notes: {
      list: () => storage.list("notes"),
      async create({ title, body }) {
        const note: Note = { ...recordFields(title), body: body.trim() };
        await storage.insert("notes", note);
      },
    },
    events: { list: () => storage.list("events") },
    reminders: { list: () => storage.list("reminders") },
    shoppingLists: { list: () => storage.list("shoppingLists") },
    shoppingListItems: { list: () => storage.list("shoppingListItems") },
    goals: { list: () => storage.list("goals") },
    habits: { list: () => storage.list("habits") },
    habitLogs: { list: () => storage.list("habitLogs") },
    dailyFlows: { list: () => storage.list("dailyFlows") },
  };
}
