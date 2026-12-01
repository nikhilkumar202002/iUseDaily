import type { OrganizerEntities, Task } from "../../types/organizer";
import { taskStores, type TaskData, type TaskMaps } from "../../features/organizer/tasks/task-repository";
import { migrateLegacyNote, noteStores, type NoteData, type NoteMaps } from "../../features/organizer/notes/note-repository";
import type { OrganizerStorage, StoreName } from "./repositories";

const databaseName = "iusedaily-organizer";
const databaseVersion = 3;
const initialStores = [
  "tasks", "notes", "events", "reminders", "shoppingLists",
  "shoppingListItems", "goals", "habits", "habitLogs", "dailyFlows",
] as const satisfies readonly StoreName[];

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB is unavailable."));
      return;
    }

    const request = window.indexedDB.open(databaseName, databaseVersion);
    let blocked = false;

    request.onupgradeneeded = ({ oldVersion }) => {
      const database = request.result;
      if (oldVersion < 1) {
        for (const store of initialStores) database.createObjectStore(store, { keyPath: "id" });
      }
      if (oldVersion < 2) {
        database.createObjectStore("subtasks", { keyPath: "id" });
        database.createObjectStore("taskCategories", { keyPath: "id" });
      }
      if (oldVersion < 3) {
        database.createObjectStore("noteFolders", { keyPath: "id" });
        database.createObjectStore("noteTags", { keyPath: "id" });
        if (oldVersion > 0) {
          const cursorRequest = request.transaction!.objectStore("notes").openCursor();
          cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) return;
            cursor.update(migrateLegacyNote(cursor.value));
            cursor.continue();
          };
        }
      }
      if (oldVersion === 1) {
        let sortOrder = 0;
        const cursorRequest = request.transaction!.objectStore("tasks").openCursor();
        cursorRequest.onsuccess = () => {
          const cursor = cursorRequest.result;
          if (!cursor) return;
          const legacy = cursor.value as Omit<Task, "status"> & { status: Task["status"] | "pending" };
          cursor.update({
            ...legacy,
            status: legacy.status === "pending" ? "todo" : legacy.status,
            tags: legacy.tags ?? [],
            sortOrder: legacy.sortOrder ?? sortOrder,
          });
          sortOrder++;
          cursor.continue();
        };
      }
    };
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Close other organizer tabs and try again."));
    };
    request.onerror = () => reject(request.error ?? new Error("Could not open organizer storage."));
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      if (blocked) database.close();
      else resolve(database);
    };
  });
}

async function transact<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  operation: (transaction: IDBTransaction, finish: (result: T) => void, fail: (error: unknown) => void) => void,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(stores, mode);
      let result: T;
      let operationError: unknown;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () =>
        reject(operationError ?? transaction.error ?? new Error("The storage operation was interrupted."));
      const fail = (error: unknown) => {
        operationError = error;
        transaction.abort();
      };
      try {
        operation(transaction, (value) => { result = value; }, fail);
      } catch (error) {
        fail(error);
      }
    });
  } finally {
    database.close();
  }
}

function readRecords<T>(
  transaction: IDBTransaction, stores: readonly (keyof T & string)[], data: T,
  done: (data: T) => void, fail: (error: unknown) => void,
) {
  let remaining = stores.length;
  for (const name of stores) {
    const request = transaction.objectStore(name).getAll();
    request.onsuccess = () => {
      data[name] = request.result as T[typeof name];
      if (--remaining === 0) {
        try { done(data); } catch (error) { fail(error); }
      }
    };
  }
}

function writeChanges<T extends { id: string }>(
  store: IDBObjectStore, original: readonly T[], changed: ReadonlyMap<string, T>,
) {
  const previous = new Map(original.map((item) => [item.id, item]));
  for (const [id, item] of changed) {
    if (previous.get(id) !== item) store.put(item);
    previous.delete(id);
  }
  for (const id of previous.keys()) store.delete(id);
}

type Snapshot = Partial<Record<StoreName, { id: string }[]>>;
type SnapshotMaps<S> = { [K in keyof S]: S[K] extends (infer E)[] ? Map<string, E> : never };

function readSnapshot<S extends Snapshot>(stores: readonly (keyof S & StoreName)[], initial: S) {
  return transact<S>([...stores], "readonly", (transaction, finish, fail) => {
    readRecords(transaction, stores, initial, finish, fail);
  });
}

function changeSnapshot<S extends Snapshot, R>(
  stores: readonly (keyof S & StoreName)[], initial: S, change: (data: SnapshotMaps<S>) => R,
) {
  return transact<R>([...stores], "readwrite", (transaction, finish, fail) => {
    readRecords(transaction, stores, initial, (data) => {
      const changed = Object.fromEntries(stores.map((name) => [
        name, new Map((data[name] ?? []).map((record) => [record.id, record])),
      ]));
      const result = change(changed as SnapshotMaps<S>);
      for (const name of stores) writeChanges(transaction.objectStore(name), data[name] ?? [], changed[name]);
      finish(result);
    }, fail);
  });
}

export const indexedDbStorage: OrganizerStorage = {
  list<K extends StoreName>(name: K) {
    return transact<OrganizerEntities[K][]>([name], "readonly", (transaction, finish) => {
      const request = transaction.objectStore(name).getAll();
      request.onsuccess = () => finish(request.result);
    });
  },
  insert<K extends StoreName>(name: K, entity: OrganizerEntities[K]) {
    return transact<void>([name], "readwrite", (transaction) => {
      transaction.objectStore(name).add(entity);
    });
  },
  readTaskData() {
    return readSnapshot<TaskData>(taskStores, { tasks: [], subtasks: [], taskCategories: [] });
  },
  changeTaskData<T>(change: (data: TaskMaps) => T) {
    return changeSnapshot(taskStores, { tasks: [], subtasks: [], taskCategories: [] } as TaskData, change);
  },
  readNoteData() {
    return readSnapshot<NoteData>(noteStores, { notes: [], noteFolders: [], noteTags: [] });
  },
  changeNoteData<T>(change: (data: NoteMaps) => T) {
    return changeSnapshot(noteStores, { notes: [], noteFolders: [], noteTags: [] } as NoteData, change);
  },
};
