import type { Note, OrganizerEntities } from "../../types/organizer";
import { createTaskRepository, type TaskRepository, type TaskStorage } from "../../features/organizer/tasks/task-repository";

export type StoreName = keyof OrganizerEntities;

export interface OrganizerStorage extends TaskStorage {
  list<K extends StoreName>(store: K): Promise<OrganizerEntities[K][]>;
  insert<K extends StoreName>(store: K, entity: OrganizerEntities[K]): Promise<void>;
}

interface ReadRepository<T> {
  list(): Promise<T[]>;
}

export interface CreateNoteInput {
  title: string;
  body: string;
}

export type OrganizerRepositories = {
  [K in Exclude<StoreName, "tasks" | "subtasks" | "taskCategories">]: ReadRepository<OrganizerEntities[K]>;
} & {
  tasks: TaskRepository;
  notes: { create(input: CreateNoteInput): Promise<void> };
};

export function createOrganizerRepositories(storage: OrganizerStorage): OrganizerRepositories {
  return {
    tasks: createTaskRepository(storage),
    notes: {
      list: () => storage.list("notes"),
      async create({ title, body }) {
        const trimmed = title.trim();
        if (!trimmed) throw new Error("Enter a title.");
        const now = new Date().toISOString();
        const note: Note = {
          id: globalThis.crypto.randomUUID(), title: trimmed, body: body.trim(), createdAt: now, updatedAt: now,
        };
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
