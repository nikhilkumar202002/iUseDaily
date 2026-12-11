"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CreateAction } from "../../config/organizer-navigation";
import { indexedDbStorage } from "../../lib/organizer/indexed-db";
import { createOrganizerRepositories } from "../../lib/organizer/repositories";
import { NoteAutosave } from "./notes/note-autosave";
import type { NoteRepository } from "./notes/note-repository";
import type { TaskInput, TaskRepository } from "./tasks/task-repository";
import { readDashboardRecords, type DashboardRecords } from "./dashboard-data";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; records: DashboardRecords };

const repositories = createOrganizerRepositories(indexedDbStorage);

interface OrganizerContext {
  state: LoadState;
  now: Date | null;
  retry(): void;
  createAction: CreateAction | null;
  setCreateAction(action: CreateAction | null): void;
  createTask(input: TaskInput): Promise<string>;
  mutateTasks<T>(operation: (repository: TaskRepository) => Promise<T>): Promise<T>;
  mutateNotes<T>(operation: (repository: NoteRepository) => Promise<T>): Promise<T>;
  noteAutosave: NoteAutosave;
  taskSuggestion: string;
  setTaskSuggestion(value: string): void;
  setTaskCompleted(id: string, complete: boolean): Promise<void>;
}

const Context = createContext<OrganizerContext | null>(null);
const subscribeNoop = () => () => {};

export function OrganizerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [now, setNow] = useState<Date | null>(null);
  const [createAction, setCreateAction] = useState<CreateAction | null>(null);
  const [taskSuggestion, setTaskSuggestion] = useState("");
  const revision = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);

  const invalidate = useCallback(() => ++revision.current, []);

  const refresh = useCallback(async () => {
    const request = invalidate();
    try {
      const records = await readDashboardRecords(repositories);
      if (request === revision.current) setState({ status: "ready", records });
    } catch (error) {
      if (request === revision.current) {
        const detail = error instanceof Error ? error.message : "";
        setState({ status: "error", message: detail });
      }
    }
  }, [invalidate]);

  const commit = useCallback(async <T,>(write: Promise<T>) => {
    const result = await write;
    channel.current?.postMessage("changed");
    await refresh();
    return result;
  }, [refresh]);
  const [noteAutosave] = useState(() => new NoteAutosave(repositories.notes.save));

  useEffect(() => noteAutosave.subscribeToSaves((note) => {
    invalidate();
    setState((current) => current.status !== "ready" ? current : {
      ...current,
      records: {
        ...current.records,
        notes: current.records.notes.map((item) => item.id === note.id && item.revision < note.revision ? note : item),
      },
    });
    channel.current?.postMessage("changed");
    void refresh();
  }), [invalidate, noteAutosave, refresh]);

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!noteAutosave.hasPending()) return;
      void noteAutosave.flushAll();
      event.preventDefault();
    }
    function saveWhenHidden() {
      if (document.visibilityState === "hidden") void noteAutosave.flushAll();
    }
    function syncUnloadWarning() {
      if (noteAutosave.hasPending()) window.addEventListener("beforeunload", beforeUnload);
      else window.removeEventListener("beforeunload", beforeUnload);
    }
    const unsubscribe = noteAutosave.subscribe(syncUnloadWarning);
    syncUnloadWarning();
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      unsubscribe();
      void noteAutosave.flushAll();
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, [noteAutosave]);

  useEffect(() => {
    function refreshVisible() {
      if (document.visibilityState === "visible") {
        setNow(new Date());
        void refresh();
      }
    }

    const initial = window.setTimeout(() => {
      setNow(new Date());
      void refresh();
    }, 0);
    const clock = window.setInterval(() => setNow(new Date()), 15_000);

    try {
      channel.current = new BroadcastChannel("iusedaily-organizer");
      channel.current.onmessage = () => { void refresh(); };
    } catch {
      // Focus and visibility still refresh persisted data when cross-tab messages are unavailable.
    }

    document.addEventListener("visibilitychange", refreshVisible);
    window.addEventListener("focus", refreshVisible);
    return () => {
      invalidate();
      window.clearTimeout(initial);
      window.clearInterval(clock);
      channel.current?.close();
      channel.current = null;
      document.removeEventListener("visibilitychange", refreshVisible);
      window.removeEventListener("focus", refreshVisible);
    };
  }, [invalidate, refresh]);


  return (
    <Context.Provider value={{
      state,
      now,
      retry() {
        setState({ status: "loading" });
        void refresh();
      },
      createAction,
      setCreateAction,
      mutateTasks: (operation) => commit(operation(repositories.tasks)),
      createTask: (input) => commit(repositories.tasks.create(input)),
      mutateNotes: (operation) => commit(operation(repositories.notes)),
      noteAutosave,
      taskSuggestion,
      setTaskSuggestion,
      setTaskCompleted: (id, complete) => commit(repositories.tasks.setCompleted(id, complete)),
    }}>
      {children}
    </Context.Provider>
  );
}

export function useOrganizer(): OrganizerContext {
  const context = useContext(Context);
  // The provider can load browser data before a nested route finishes hydrating.
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  if (!context) throw new Error("OrganizerProvider is required.");
  return hydrated ? context : { ...context, state: { status: "loading" }, now: null };
}
