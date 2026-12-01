import type { OrganizerEntities } from "../../types/organizer";
import type { OrganizerStorage, StoreName } from "./repositories";

const databaseName = "iusedaily-organizer";
const databaseVersion = 1;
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
      if (oldVersion < 1) {
        for (const store of initialStores) {
          request.result.createObjectStore(store, { keyPath: "id" });
        }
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

async function withStore<T>(
  name: StoreName,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore, finish: (result: T) => void, fail: (error: unknown) => void) => void,
): Promise<T> {
  const database = await openDatabase();

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(name, mode);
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
        operation(transaction.objectStore(name), (value) => { result = value; }, fail);
      } catch (error) {
        fail(error);
      }
    });
  } finally {
    database.close();
  }
}

export const indexedDbStorage: OrganizerStorage = {
  list<K extends StoreName>(name: K) {
    return withStore<OrganizerEntities[K][]>(name, "readonly", (store, finish) => {
      const request = store.getAll();
      request.onsuccess = () => finish(request.result);
    });
  },

  insert<K extends StoreName>(name: K, entity: OrganizerEntities[K]) {
    return withStore<void>(name, "readwrite", (store) => {
      store.add(entity);
    });
  },

  update<K extends StoreName>(name: K, id: string, change: (entity: OrganizerEntities[K]) => OrganizerEntities[K]) {
    return withStore<void>(name, "readwrite", (store, _finish, fail) => {
      const request = store.get(id);
      request.onsuccess = () => {
        try {
          const current: OrganizerEntities[K] | undefined = request.result;
          if (!current) throw new Error("This item is no longer available.");
          store.put(change(current));
        } catch (error) {
          fail(error);
        }
      };
    });
  },
};
