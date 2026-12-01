"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Popover } from "@base-ui/react/popover";
import { Archive, MoreHorizontal, Pin, PinOff } from "lucide-react";
import { iconButton, inputClass, popoverClass, quietButton } from "@/app/components/organizer/shared/ui";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { displayDate, instant } from "@/app/lib/organizer/dates";
import type { Note } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { noteStatistics } from "../note-content";
import { folderPath, noteHref } from "../note-queries";
import type { NoteData, NoteDraft, NoteRepository } from "../note-repository";
import { ConfirmNoteRemoval, ExportDialog, noteError, OrganizeNote } from "./note-dialogs";
import { NoteEditor } from "./note-editor";

export function NoteDetail({ note, data, openNote, onDeleted }: {
  note: Note; data: NoteData; openNote: (href: string) => void; onDeleted: () => void;
}) {
  const { noteAutosave, mutateNotes, setTaskSuggestion, retry } = useOrganizer();
  const router = useRouter();
  const draft = useSyncExternalStore(noteAutosave.subscribe, () => noteAutosave.read(note.id), () => null);
  const saved = noteAutosave.latestSaved(note.id);
  const persisted = saved && saved.revision > note.revision ? saved : note;
  const value: NoteDraft = draft?.value ?? persisted;
  const stats = useMemo(() => noteStatistics(value.content), [value.content]);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<"organize" | "export" | "delete">();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [trashed, setTrashed] = useState(false);
  const pending = useRef(false);
  const id = note.id;

  useEffect(() => () => { void noteAutosave.flush(id); }, [id, noteAutosave]);
  useEffect(() => { noteAutosave.acknowledge(id, note.revision); }, [draft, id, note.revision, noteAutosave]);

  function edit(patch: Partial<NoteDraft>) {
    const current = noteAutosave.read(id)?.value ?? { title: persisted.title, content: persisted.content };
    noteAutosave.edit(id, { ...current, ...patch }, persisted.revision);
  }

  async function perform<T>(action: (repository: NoteRepository) => Promise<T>, done?: (result: T) => void) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      if (!(await noteAutosave.flush(id))) {
        setDialog(undefined);
        return false;
      }
      const result = await mutateNotes(action);
      done?.(result);
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : "The action could not be completed. Try again.");
      return false;
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  async function exportCurrent() {
    setMenu(false);
    if (await noteAutosave.flush(id)) setDialog("export");
  }

  async function toTask(text: string) {
    if (!(await noteAutosave.flush(id))) return;
    setTaskSuggestion(text.slice(0, 20_000));
    router.push("/organizer/tasks?task=new");
  }

  const isTrash = !!note.deletedAt;
  const date = displayDate(instant(persisted.updatedAt), { dateStyle: "medium", timeStyle: "short" });
  const folder = folderPath(data.noteFolders, note.folderId);
  const tags = data.noteTags.filter(({ id }) => note.tags.includes(id));

  return (
    <article aria-label="Note editor" className="min-w-0 rounded-xl border bg-card">
      <div className="space-y-3 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {note.color && <span className="size-2.5 shrink-0 rounded-full border" style={{ backgroundColor: note.color }} aria-hidden="true" />}
            <span className="break-words">{isTrash ? "Trash" : note.isArchived ? "Archived" : folder || "Unfiled"}</span>
            {tags.map((tag) => <span key={tag.id} className="break-words rounded-full border px-2 py-0.5">{tag.name}</span>)}
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-0.5">
            {!isTrash && <button type="button" className={iconButton} aria-label={note.isPinned ? "Unpin note" : "Pin note"}
              title={note.isPinned ? "Unpin note" : "Pin note"} disabled={busy}
              onClick={() => void perform((repo) => repo.organize(id, { isPinned: !note.isPinned }))}>
              {note.isPinned ? <PinOff className="size-4" aria-hidden="true" /> : <Pin className="size-4" aria-hidden="true" />}
            </button>}
            {!isTrash && <button type="button" className={quietButton} disabled={busy} onClick={() => setDialog("organize")}>Organize</button>}
            <Popover.Root open={menu} onOpenChange={setMenu}>
              <Popover.Trigger aria-label="Note actions" className={iconButton} disabled={busy}>
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner align="end" sideOffset={6} className="z-40 font-sans">
                  <Popover.Popup className={cn(popoverClass, "grid gap-0.5")}>
                    {!isTrash && <>
                      <button type="button" className={cn(quietButton, "justify-start")} onClick={() => {
                        setMenu(false);
                        void perform((repo) => repo.duplicate(id), (copy) => openNote(noteHref(copy.id)));
                      }}>Duplicate</button>
                      <button type="button" className={cn(quietButton, "justify-start")} onClick={() => {
                        setMenu(false);
                        void perform((repo) => repo.organize(id, { isArchived: !note.isArchived }));
                      }}><Archive aria-hidden="true" className="size-4" />{note.isArchived ? "Unarchive" : "Archive"}</button>
                    </>}
                    <button type="button" className={cn(quietButton, "justify-start")} onClick={() => void exportCurrent()}>Export note</button>
                    {isTrash ? <>
                      <button type="button" className={cn(quietButton, "justify-start")} onClick={() => { setMenu(false); void perform((repo) => repo.restore(id), () => setTrashed(false)); }}>Restore note</button>
                      <button type="button" className={cn(quietButton, "justify-start text-red-700 dark:text-red-300")} onClick={() => { setMenu(false); setDialog("delete"); }}>Delete permanently</button>
                    </> : <button type="button" className={cn(quietButton, "justify-start text-red-700 dark:text-red-300")} onClick={() => {
                      setMenu(false); void perform((repo) => repo.trash(id), () => setTrashed(true));
                    }}>Move to trash</button>}
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </div>

        {isTrash && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted px-2 text-sm">
            <p className="px-1 py-2">This note is in the trash.</p>
            <button type="button" disabled={busy || !!draft} className={quietButton} onClick={() =>
              void perform((repo) => repo.restore(id), () => setTrashed(false))}>{trashed ? "Undo move to trash" : "Restore note"}</button>
          </div>
        )}
        {error && <p role="alert" className={noteError}>{error}</p>}
        <label className="block">
          <span className="sr-only">Note title</span>
          <input value={value.title} onChange={(event) => edit({ title: event.target.value })} readOnly={isTrash || busy}
            maxLength={160} placeholder="Untitled note" className={cn(inputClass, "border-none bg-transparent px-1 font-semibold tracking-tight text-xl sm:text-2xl")} />
        </label>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-1 text-xs text-muted-foreground">
          <span role="status">{draft?.status === "saving" ? "Saving…" : draft?.status === "failed" ? "Save failed" : draft ? "Unsaved changes" : "Saved"}</span>
          {date && <span>Edited <time dateTime={persisted.updatedAt}>{date}</time></span>}
          {draft?.status === "unsaved" && <button type="button" className={quietButton} onClick={() => void noteAutosave.flush(id)}>Save now</button>}
        </div>
        {draft?.status === "failed" && <div className="space-y-1 rounded-lg border p-2">
          <p role="alert" className={noteError}>{draft.error}</p>
          {draft.conflict ? <div className="flex flex-wrap gap-1">
            {!draft.conflict.deletedAt && <button type="button" className={quietButton} onClick={() => void noteAutosave.keepDraft(id)}>Replace saved content with my draft</button>}
            <button type="button" className={quietButton} onClick={() => { noteAutosave.discard(id); retry(); }}>Use saved version</button>
          </div> : <button type="button" className={quietButton} onClick={() => void noteAutosave.flush(id)}>Retry save</button>}
        </div>}
        <NoteEditor content={value.content} onChange={(content) => edit({ content })} readOnly={isTrash || busy}
          onTask={(text) => void toTask(text)} />
      </div>
      <dl className="flex flex-wrap gap-x-3 gap-y-1 border-t px-3 py-3 text-xs text-muted-foreground sm:px-5">
        <div className="flex gap-1"><dt className="sr-only">Word count</dt><dd>{stats.words} {stats.words === 1 ? "word" : "words"}</dd></div>
        <div className="flex gap-1"><dt className="sr-only">Character count</dt><dd>{stats.characters} characters</dd></div>
        <div className="flex gap-1"><dt className="sr-only">Reading time</dt><dd>{stats.readingMinutes} min read</dd></div>
        {!!stats.checklist.total && <div><dt className="sr-only">Checklist progress</dt><dd>{stats.checklist.completed}/{stats.checklist.total} checked</dd></div>}
      </dl>
      {dialog === "organize" && <OrganizeNote note={note} data={data} close={() => setDialog(undefined)}
        save={(patch) => perform((repo) => repo.organize(id, patch))} error={error} />}
      {dialog === "export" && <ExportDialog note={persisted} data={data} close={() => setDialog(undefined)} />}
      {dialog === "delete" && <ConfirmNoteRemoval title="Permanently delete this note?"
        description="This removes the note and its contents from this browser."
        action={() => perform((repo) => repo.permanentlyDelete(id), onDeleted)} close={() => setDialog(undefined)} />}
    </article>
  );
}
