"use client";

import { useSyncExternalStore } from "react";

/**
 * Developer tool preferences kept in localStorage. Only favourites, recently
 * used tool ids and editor display settings are stored — never inputs,
 * source code, tokens, keys or files.
 */
export type EditorPrefs = { fontSize: number; wrap: boolean; indent: 2 | 4 | "tab" };
export type DeveloperPrefs = { favourites: string[]; recent: string[]; editor: EditorPrefs };

const key = "iusedaily:developer-prefs";
export const defaultPrefs: DeveloperPrefs = { favourites: [], recent: [], editor: { fontSize: 13, wrap: true, indent: 2 } };
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached = defaultPrefs;

function sanitize(value: unknown): DeveloperPrefs {
  const input = (value && typeof value === "object" ? value : {}) as Partial<DeveloperPrefs>;
  const ids = (list: unknown) => Array.isArray(list) ? [...new Set(list.filter((id): id is string => typeof id === "string" && /^[a-z0-9-]{1,60}$/.test(id)))].slice(0, 40) : [];
  const editor = (input.editor ?? {}) as Partial<EditorPrefs>;
  return {
    favourites: ids(input.favourites),
    recent: ids(input.recent).slice(0, 8),
    editor: {
      fontSize: typeof editor.fontSize === "number" && editor.fontSize >= 11 && editor.fontSize <= 22 ? Math.round(editor.fontSize) : 13,
      wrap: typeof editor.wrap === "boolean" ? editor.wrap : true,
      indent: editor.indent === 4 || editor.indent === "tab" ? editor.indent : 2,
    },
  };
}

function read(): DeveloperPrefs {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return cached;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    cached = sanitize(raw ? JSON.parse(raw) : {});
  } catch {
    cached = defaultPrefs;
  }
  return cached;
}

function write(next: DeveloperPrefs) {
  cached = sanitize(next);
  try {
    cachedRaw = JSON.stringify(cached);
    localStorage.setItem(key, cachedRaw);
  } catch {
    // Storage can be unavailable (private mode, quota); preferences then last for this page only.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === key) listener(); };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDeveloperPrefs() {
  const prefs = useSyncExternalStore(subscribe, read, () => defaultPrefs);
  return {
    prefs,
    setEditor: (patch: Partial<EditorPrefs>) => write({ ...read(), editor: { ...read().editor, ...patch } }),
    toggleFavourite: (id: string) => {
      const current = read();
      write({ ...current, favourites: current.favourites.includes(id) ? current.favourites.filter((item) => item !== id) : [...current.favourites, id] });
    },
    recordVisit: (id: string) => {
      const current = read();
      if (current.recent[0] === id) return;
      write({ ...current, recent: [id, ...current.recent.filter((item) => item !== id)] });
    },
    clearRecent: () => write({ ...read(), recent: [] }),
  };
}
