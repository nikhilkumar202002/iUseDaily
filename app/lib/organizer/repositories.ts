import type { OrganizerEntities } from "../../types/organizer";
import { createTaskRepository, type TaskRepository, type TaskStorage } from "../../features/organizer/tasks/task-repository";

import { createNoteRepository, type NoteRepository, type NoteStorage } from "../../features/organizer/notes/note-repository";

export type StoreName = keyof OrganizerEntities;

export interface OrganizerStorage extends TaskStorage, NoteStorage {
  list<K extends StoreName>(store: K): Promise<OrganizerEntities[K][]>;
  insert<K extends StoreName>(store: K, entity: OrganizerEntities[K]): Promise<void>;
}

interface ReadRepository<T> {
  list(): Promise<T[]>;
}

export type OrganizerRepositories = {
  [K in Exclude<StoreName, "tasks" | "subtasks" | "taskCategories" | "notes" | "noteFolders" | "noteTags">]: ReadRepository<OrganizerEntities[K]>;
} & {
  tasks: TaskRepository;
  notes: NoteRepository;
};

export function createOrganizerRepositories(storage: OrganizerStorage): OrganizerRepositories {
  return {
    tasks: createTaskRepository(storage),
    notes: createNoteRepository(storage),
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
