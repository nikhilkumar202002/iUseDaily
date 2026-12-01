import type { Note, NoteFolder } from "../../../types/organizer";
import type { NoteData } from "./note-repository";

export const noteViews = [
  ["all", "All notes"], ["pinned", "Pinned"], ["recent", "Recently edited"], ["archived", "Archived"], ["trash", "Trash"],
] as const;
export type NoteView = (typeof noteViews)[number][0] | "folder" | "tag";
export type NoteSort = "modified" | "created" | "title" | "pinned";
export const noteHref = (id: string) => `/organizer/notes/${encodeURIComponent(id)}`;

export function searchWords(value: string) {
  return Array.from(new Set(value.toLowerCase().trim().split(/\s+/).filter(Boolean)));
}

export function folderPath(folders: readonly NoteFolder[], id?: string) {
  const names: string[] = [];
  const seen = new Set<string>();
  while (id && !seen.has(id)) {
    seen.add(id);
    const folder = folders.find((item) => item.id === id);
    if (!folder) break;
    names.unshift(folder.name);
    id = folder.parentId;
  }
  return names.join(" / ");
}

export function noteMatches(note: Note, data: NoteData, terms: readonly string[]) {
  const metadata = data.noteTags.filter(({ id }) => note.tags.includes(id)).map(({ name }) => name);
  const searchable = [note.title, note.plainText, folderPath(data.noteFolders, note.folderId), ...metadata].join(" ").toLowerCase();
  return terms.every((term) => searchable.includes(term));
}

const modified = (a: Note, b: Note) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id);
const pinned = (a: Note, b: Note) => Number(b.isPinned) - Number(a.isPinned);

export function queryNotes(data: NoteData, options: {
  view: NoteView; query?: string; folderId?: string; tagId?: string; sort?: NoteSort;
}) {
  const { view, folderId, tagId, sort = "modified" } = options;
  const terms = searchWords(options.query ?? "");
  const matches = data.notes.filter((note) => {
    if (view === "trash" ? !note.deletedAt : note.deletedAt) return false;
    if (view === "archived" ? !note.isArchived : view !== "trash" && note.isArchived) return false;
    return (view !== "pinned" || note.isPinned) &&
      (!folderId || note.folderId === (folderId === "unfiled" ? undefined : folderId)) &&
      (!tagId || note.tags.includes(tagId)) && noteMatches(note, data, terms);
  });

  return matches.sort((a, b) => {
    if (sort === "pinned" || (view !== "recent" && view !== "archived" && view !== "trash")) {
      const priority = pinned(a, b);
      if (priority) return priority;
    }
    if (sort === "title") return a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) || modified(a, b);
    if (sort === "created") return b.createdAt.localeCompare(a.createdAt) || modified(a, b);
    return modified(a, b);
  });
}

export function notePreview(text: string, terms: readonly string[] = [], size = 130) {
  const flat = text.replace(/\s+/g, " ").trim();
  const lower = flat.toLowerCase();
  const hits = terms.map((term) => lower.indexOf(term)).filter((position) => position >= 0);
  const start = hits.length ? Math.max(0, Math.min(...hits) - 24) : 0;
  return `${start ? "…" : ""}${flat.slice(start, start + size)}${flat.length > start + size ? "…" : ""}`;
}

export function highlightParts(text: string, terms: readonly string[]) {
  if (!terms.length) return [{ text, match: false }];
  const pattern = terms.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return text.split(new RegExp(`(${pattern})`, "giu")).map((text, index) => ({ text, match: index % 2 === 1 }));
}
