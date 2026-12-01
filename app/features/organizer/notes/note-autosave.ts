import type { Note } from "../../../types/organizer";
import { NoteConflict, type NoteDraft } from "./note-repository";

interface DraftState {
  value: NoteDraft;
  revision: number;
  status: "unsaved" | "saving" | "failed";
  error?: string;
  conflict?: Note;
}

interface Entry {
  state: DraftState;
  timer?: ReturnType<typeof setTimeout>;
  pending?: Promise<boolean>;
}

export class NoteAutosave {
  private entries = new Map<string, Entry>();
  private saved = new Map<string, Note>();
  private saveListeners = new Set<(note: Note) => void>();
  private listeners = new Set<() => void>();

  private save: (id: string, draft: NoteDraft, revision: number) => Promise<Note>;
  private delay: number;

  constructor(save: (id: string, draft: NoteDraft, revision: number) => Promise<Note>, delay = 550) {
    this.save = save;
    this.delay = delay;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  subscribeToSaves(listener: (note: Note) => void) {
    this.saveListeners.add(listener);
    return () => { this.saveListeners.delete(listener); };
  }

  read(id: string) { return this.entries.get(id)?.state ?? null; }
  latestSaved(id: string) { return this.saved.get(id); }
  acknowledge(id: string, revision: number) {
    if ((this.saved.get(id)?.revision ?? Infinity) <= revision) this.saved.delete(id);
  }
  hasPending() { return this.entries.size > 0; }
  private notify() { for (const listener of this.listeners) listener(); }

  edit(id: string, value: NoteDraft, revision: number) {
    const existing = this.entries.get(id);
    const entry = existing ?? { state: { value, revision, status: "unsaved" } };
    this.entries.set(id, entry);
    entry.state = { ...entry.state, value, status: entry.state.conflict ? "failed" : entry.pending ? "saving" : "unsaved" };
    clearTimeout(entry.timer);
    if (!entry.pending && !entry.state.conflict) entry.timer = setTimeout(() => { void this.flush(id); }, this.delay);
    this.notify();
  }

  async flush(id: string): Promise<boolean> {
    const entry = this.entries.get(id);
    if (!entry) return true;
    clearTimeout(entry.timer);
    if (entry.state.conflict) return false;
    if (entry.pending) return entry.pending;
    // Start in a microtask so the in-flight promise is installed before any listener runs.
    entry.pending = Promise.resolve().then(async () => {
      try {
        while (true) {
          const { value, revision } = entry.state;
          entry.state = { value, revision, status: "saving" };
          this.notify();
          const saved = await this.save(id, value, revision);
          this.saved.set(id, saved);
          for (const listener of this.saveListeners) listener(saved);
          if (value === entry.state.value) {
            this.entries.delete(id);
            return true;
          }
          entry.state = { ...entry.state, revision: saved.revision };
        }
      } catch (error) {
        entry.state = {
          ...entry.state, status: "failed",
          error: error instanceof Error ? error.message : "Could not save the note.",
          conflict: error instanceof NoteConflict ? error.latest : undefined,
        };
        return false;
      } finally {
        entry.pending = undefined;
        this.notify();
      }
    });
    return entry.pending;
  }

  async keepDraft(id: string) {
    const entry = this.entries.get(id);
    const latest = entry?.state.conflict;
    if (!entry || !latest || latest.deletedAt) return false;
    entry.state = { value: entry.state.value, revision: latest.revision, status: "unsaved" };
    return this.flush(id);
  }

  discard(id: string) {
    const entry = this.entries.get(id);
    if (!entry || entry.pending) return;
    clearTimeout(entry.timer);
    this.entries.delete(id);
    this.notify();
  }

  flushAll() {
    return Promise.all(Array.from(this.entries.keys(), (id) => this.flush(id)));
  }
}
