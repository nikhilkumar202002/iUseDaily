import type { OrganizerEntities, Task } from "../../types/organizer";
import { taskStores, type TaskData, type TaskMaps, type TaskStore } from "../../features/organizer/tasks/task-repository";
import type { OrganizerStorage, StoreName } from "./repositories";

const databaseName = "iusedaily-organizer";
const databaseVersion = 2;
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

function readTasks(transaction: IDBTransaction, done: (data: TaskData) => void, fail: (error: unknown) => void) {
  const data: TaskData = { tasks: [], subtasks: [], taskCategories: [] };
  let remaining = taskStores.length;
  for (const name of taskStores) {
    const request = transaction.objectStore(name).getAll();
    request.onsuccess = () => {
      data[name] = request.result;
      if (--remaining === 0) {
        try { done(data); } catch (error) { fail(error); }
      }
    };
  }
}

function writeChanges<K extends TaskStore>(
  store: IDBObjectStore, original: TaskData[K], changed: TaskMaps[K],
) {
  const previous = new Map(original.map((item) => [item.id, item]));
  for (const [id, item] of changed) {
    if (previous.get(id) !== item) store.put(item);
    previous.delete(id);
  }
  for (const id of previous.keys()) store.delete(id);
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
    return transact([...taskStores], "readonly", readTasks);
  },
  changeTaskData<T>(change: (data: TaskMaps) => T) {
    return transact<T>([...taskStores], "readwrite", (transaction, finish, fail) => {
      readTasks(transaction, (data) => {
        const changed: TaskMaps = {
          tasks: new Map(data.tasks.map((task) => [task.id, task])),
          subtasks: new Map(data.subtasks.map((subtask) => [subtask.id, subtask])),
          taskCategories: new Map(data.taskCategories.map((category) => [category.id, category])),
        };
        const result = change(changed);
        for (const name of taskStores) writeChanges(transaction.objectStore(name), data[name], changed[name]);
        finish(result);
      }, fail);
    });
  },
};
