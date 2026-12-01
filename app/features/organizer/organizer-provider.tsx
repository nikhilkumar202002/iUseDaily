"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { CreateAction } from "../../config/organizer-navigation";
import { indexedDbStorage } from "../../lib/organizer/indexed-db";
import { createOrganizerRepositories, type CreateNoteInput } from "../../lib/organizer/repositories";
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
  createNote(input: CreateNoteInput): Promise<void>;
  setTaskCompleted(id: string, complete: boolean): Promise<void>;
}

const Context = createContext<OrganizerContext | null>(null);

export function OrganizerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [now, setNow] = useState<Date | null>(null);
  const [createAction, setCreateAction] = useState<CreateAction | null>(null);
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

  async function commit<T>(write: Promise<T>) {
    const result = await write;
    channel.current?.postMessage("changed");
    await refresh();
    return result;
  }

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
      createNote: (input) => commit(repositories.notes.create(input)),
      setTaskCompleted: (id, complete) => commit(repositories.tasks.setCompleted(id, complete)),
    }}>
      {children}
    </Context.Provider>
  );
}

export function useOrganizer() {
  const context = useContext(Context);
  if (!context) throw new Error("OrganizerProvider is required.");
  return context;
}
