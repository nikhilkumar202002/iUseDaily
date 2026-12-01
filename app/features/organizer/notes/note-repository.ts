import type { Note, NoteDocument, NoteFolder, NoteTag } from "../../../types/organizer";
import { cleanNoteDocument, noteColor, notePlainText, textDocument } from "./note-content";

export interface NoteData {
  notes: Note[];
  noteFolders: NoteFolder[];
  noteTags: NoteTag[];
}
export type NoteMaps = { [K in keyof NoteData]: Map<string, NoteData[K][number]> };
export const noteStores = ["notes", "noteFolders", "noteTags"] as const;
export const emptyNoteData: NoteData = { notes: [], noteFolders: [], noteTags: [] };

export interface NoteStorage {
  readNoteData(): Promise<NoteData>;
  changeNoteData<T>(change: (data: NoteMaps) => T): Promise<T>;
}
export interface NoteDraft { title: string; content: NoteDocument }
export type CreateNoteInput = Partial<NoteDraft> & { body?: string; folderId?: string; tags?: string[] };
type Organization = Partial<Pick<Note, "isPinned" | "isArchived" | "folderId" | "tags" | "color">>;
type FolderInput = Pick<NoteFolder, "name" | "color" | "parentId">;
type TagInput = Pick<NoteTag, "name" | "color">;

export class NoteConflict extends Error {
  readonly latest: Note;
  constructor(latest: Note) {
    super("This note changed in another tab. Choose which version to keep.");
    this.latest = latest;
  }
}

export interface NoteRepository {
  snapshot(): Promise<NoteData>;
  create(input: CreateNoteInput): Promise<Note>;
  save(id: string, draft: NoteDraft, revision: number): Promise<Note>;
  organize(id: string, patch: Organization): Promise<Note>;
  duplicate(id: string): Promise<Note>;
  trash(id: string): Promise<Note>;
  restore(id: string): Promise<Note>;
  permanentlyDelete(id: string): Promise<void>;
  saveFolder(input: FolderInput, id?: string): Promise<NoteFolder>;
  deleteFolder(id: string): Promise<void>;
  saveTag(input: TagInput, id?: string): Promise<NoteTag>;
  deleteTag(id: string): Promise<void>;
}

function entity() {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now };
}

function title(value?: string) {
  return value?.trim().slice(0, 160) || "Untitled note";
}

function contentFields(input: NoteDocument) {
  const content = cleanNoteDocument(input);
  if (JSON.stringify(content).length > 2_000_000) throw new Error("This note is too large to save. Shorten it and retry.");
  return { content, plainText: notePlainText(content) };
}

export function migrateLegacyNote(note: { id: string; title: string; body?: string; createdAt: string; updatedAt: string }): Note {
  const { body, ...fields } = note;
  const content = textDocument(body);
  return { ...fields, content, plainText: notePlainText(content), tags: [], isPinned: false, isArchived: false, revision: 1 };
}

function getNote(data: NoteMaps, id: string, allowTrash = false) {
  const note = data.notes.get(id);
  if (!note) throw new Error("This note is unavailable in this browser.");
  if (note.deletedAt && !allowTrash) throw new Error("Restore this note before editing it.");
  return note;
}

function update(data: NoteMaps, note: Note, patch: Partial<Note>) {
  const updated = { ...note, ...patch, revision: note.revision + 1, updatedAt: new Date().toISOString() };
  data.notes.set(note.id, updated);
  return updated;
}

function validateOrganization(data: NoteMaps, { folderId, tags, color }: Organization) {
  if (folderId && !data.noteFolders.has(folderId)) throw new Error("That folder is no longer available.");
  if (tags?.some((id) => !data.noteTags.has(id))) throw new Error("A selected tag is no longer available.");
  if (color && !noteColor(color)) throw new Error("Choose a valid color.");
}

function namedEntry<T extends NoteFolder | NoteTag>(
  entries: Map<string, T>, input: TagInput, id?: string, inScope: (entry: T) => boolean = () => true,
) {
  const name = input.name.trim();
  if (!name || name.length > 60) throw new Error("Enter a name of 1–60 characters.");
  if (input.color && !noteColor(input.color)) throw new Error("Choose a valid color.");
  const existing = id ? entries.get(id) : undefined;
  if (id && !existing) throw new Error("This item is no longer available.");
  if (Array.from(entries.values()).some((entry) => entry.id !== id && inScope(entry) && entry.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("That name is already in use.");
  }
  return { ...(existing ?? entity()), name, color: noteColor(input.color), updatedAt: new Date().toISOString() };
}

export function createNoteRepository(storage: NoteStorage): NoteRepository {
  return {
    snapshot: () => storage.readNoteData(),
    create: (input) => storage.changeNoteData((data) => {
      validateOrganization(data, input);
      const note = {
        ...entity(), ...contentFields(input.content ?? textDocument(input.body)),
        title: title(input.title), folderId: input.folderId, tags: [...new Set(input.tags)],
        isPinned: false, isArchived: false, revision: 1,
      };
      data.notes.set(note.id, note);
      return note;
    }),
    save: (id, draft, revision) => storage.changeNoteData((data) => {
      const note = getNote(data, id, true);
      if (note.revision !== revision) throw new NoteConflict(note);
      if (note.deletedAt) throw new Error("Restore this note before editing it.");
      const fields = contentFields(draft.content);
      const name = title(draft.title);
      if (name === note.title && JSON.stringify(fields.content) === JSON.stringify(note.content)) return note;
      return update(data, note, { ...fields, title: name });
    }),
    organize: (id, patch) => storage.changeNoteData((data) => {
      const note = getNote(data, id);
      validateOrganization(data, patch);
      return update(data, note, patch.tags ? { ...patch, tags: [...new Set(patch.tags)] } : patch);
    }),
    duplicate: (id) => storage.changeNoteData((data) => {
      const original = getNote(data, id);
      const copy = {
        ...original, ...entity(), title: `${original.title.slice(0, 153)} (copy)`,
        isPinned: false, isArchived: false, revision: 1,
      };
      data.notes.set(copy.id, copy);
      return copy;
    }),
    trash: (id) => storage.changeNoteData((data) => update(data, getNote(data, id), { deletedAt: new Date().toISOString() })),
    restore: (id) => storage.changeNoteData((data) => {
      const note = getNote(data, id, true);
      return note.deletedAt ? update(data, note, { deletedAt: undefined }) : note;
    }),
    permanentlyDelete: (id) => storage.changeNoteData((data) => {
      if (!getNote(data, id, true).deletedAt) throw new Error("Move this note to trash first.");
      data.notes.delete(id);
    }),
    saveFolder: (input, id) => storage.changeNoteData((data) => {
      let parentId = input.parentId;
      const seen = new Set(id ? [id] : []);
      while (parentId) {
        if (seen.has(parentId)) throw new Error("A folder cannot contain itself.");
        seen.add(parentId);
        const parent = data.noteFolders.get(parentId);
        if (!parent) throw new Error("The parent folder no longer exists.");
        parentId = parent.parentId;
      }
      const fields = namedEntry(data.noteFolders, input, id, (folder) => folder.parentId === input.parentId);
      const lastOrder = Math.max(-1, ...Array.from(data.noteFolders.values(), ({ sortOrder }) => sortOrder));
      const folder = { ...fields, parentId: input.parentId, sortOrder: data.noteFolders.get(fields.id)?.sortOrder ?? lastOrder + 1 };
      data.noteFolders.set(folder.id, folder);
      return folder;
    }),
    deleteFolder: (id) => storage.changeNoteData((data) => {
      const folder = data.noteFolders.get(id);
      if (!folder) throw new Error("This folder no longer exists.");
      // Keep the child tree intact. Refuse an ambiguous sibling collision.
      const used = new Set(Array.from(data.noteFolders.values())
        .filter((child) => child.parentId === folder.parentId && child.id !== id)
        .map(({ name }) => name.toLowerCase()));
      for (const child of data.noteFolders.values()) {
        if (child.parentId !== id) continue;
        if (used.has(child.name.toLowerCase())) throw new Error(`Rename the child folder “${child.name}” before deleting this folder.`);
        data.noteFolders.set(child.id, { ...child, parentId: folder.parentId, updatedAt: new Date().toISOString() });
      }
      for (const note of data.notes.values()) {
        if (note.folderId === id) update(data, note, { folderId: folder.parentId });
      }
      data.noteFolders.delete(id);
    }),
    saveTag: (input, id) => storage.changeNoteData((data) => {
      const tag = namedEntry(data.noteTags, input, id);
      data.noteTags.set(tag.id, tag);
      return tag;
    }),
    deleteTag: (id) => storage.changeNoteData((data) => {
      if (!data.noteTags.delete(id)) throw new Error("This tag no longer exists.");
      for (const note of data.notes.values()) {
        if (note.tags.includes(id)) update(data, note, { tags: note.tags.filter((tag) => tag !== id) });
      }
    }),
  };
}
