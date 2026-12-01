"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { DialogClose, DialogSurface, focus, inputClass, primaryButton, quietButton } from "@/app/components/organizer/shared/ui";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";
import { cn } from "@/lib/utils";
import type { Note, NoteFolder, NoteTag } from "@/app/types/organizer";
import { exportFormats, exportNote } from "../note-export";
import { folderPath } from "../note-queries";
import type { NoteData } from "../note-repository";
import { noteTemplates } from "../note-templates";

export const noteError = "break-words text-sm text-red-700 dark:text-red-300";
const field = "block min-w-0 space-y-1.5 text-sm font-medium";

export function NotesDialog({ title, description, close, busy = false, children }: {
  title: string; description?: string; close: () => void; busy?: boolean; children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open, details) => {
      if (busy) details.cancel();
      else if (!open) close();
    }}>
      <DialogSurface className="font-sans">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-1.5">
          <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
          <DialogClose disabled={busy} />
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          {description && <Dialog.Description className="text-sm text-muted-foreground">{description}</Dialog.Description>}
          {children}
        </div>
      </DialogSurface>
    </Dialog.Root>
  );
}

export function ConfirmNoteRemoval({ title, description, action, close }: {
  title: string; description: string; action: () => Promise<boolean>; close: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return <NotesDialog title={title} description={description} close={close} busy={busy}>
    {failed && <p role="alert" className={noteError}>The item could not be deleted. Check the message in the workspace and try again.</p>}
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className={quietButton} onClick={close} disabled={busy}>Cancel</button>
      <button type="button" className={cn(quietButton, "bg-red-700 text-white hover:bg-red-800 hover:text-white")} disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            if (await action()) close();
            else setFailed(true);
          } catch { setFailed(true); }
          finally { setBusy(false); }
        }}>{busy ? "Deleting…" : "Delete"}</button>
    </div>
  </NotesDialog>;
}

export function TemplateDialog({ busy, error, close, create }: {
  busy: boolean; error: string; close: () => void; create: (template: (typeof noteTemplates)[number]) => void;
}) {
  return <NotesDialog title="Create from template" close={close} busy={busy}>
    {error && <p role="alert" className={noteError}>{error}</p>}
    <ul className="grid gap-2 sm:grid-cols-2">
      {noteTemplates.map((template) => <li key={template.title}>
        <button type="button" disabled={busy} onClick={() => create(template)} className={cn(quietButton, "h-full w-full justify-start border text-left text-foreground")}>
          {template.title}
        </button>
      </li>)}
    </ul>
  </NotesDialog>;
}

export function FolderOptions({ folders, empty = "Unfiled", exclude }: { folders: NoteFolder[]; empty?: string; exclude?: string }) {
  return <>
    <option value="">{empty}</option>
    {folders.filter(({ id }) => id !== exclude)
      .map((folder) => ({ ...folder, path: folderPath(folders, folder.id) }))
      .sort((a, b) => a.path.localeCompare(b.path))
      .map(({ id, path }) => <option key={id} value={id}>{path}</option>)}
  </>;
}

export function OrganizationManager({ kind, data, close }: { kind: "folder" | "tag"; data: NoteData; close: () => void }) {
  const { mutateNotes } = useOrganizer();
  const [selected, setSelected] = useState("");
  const [confirm, setConfirm] = useState<NoteFolder | NoteTag>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const items: (NoteFolder | NoteTag)[] = kind === "folder" ? data.noteFolders : data.noteTags;
  const editing = items.find(({ id }) => id === selected);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") ?? "");
    const color = values.has("useColor") ? String(values.get("color")) : undefined;
    const parentId = String(values.get("parent") ?? "") || undefined;
    setBusy(true);
    setError("");
    try {
      await mutateNotes((repo) => kind === "folder" ? repo.saveFolder({ name, color, parentId }, selected || undefined)
        : repo.saveTag({ name, color }, selected || undefined));
      setSelected("");
      form.reset();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not save. Try again."); }
    finally { setBusy(false); }
  }

  return <NotesDialog title={kind === "folder" ? "Manage folders" : "Manage tags"} close={close} busy={busy}>
    {items.length > 0 && <ul className="max-h-52 divide-y overflow-y-auto rounded-lg border">
      {items.map((item) => <li key={item.id} className="flex flex-wrap items-center gap-1 px-2">
        {item.color && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full border" style={{ backgroundColor: item.color }} />}
        <span className="min-w-0 flex-1 break-words text-sm">{kind === "folder" ? folderPath(data.noteFolders, item.id) : item.name}</span>
        <button type="button" aria-label={`Edit ${item.name}`} className={quietButton} disabled={busy}
          onClick={() => { setError(""); setSelected(item.id); }}>Edit</button>
        <button type="button" aria-label={`Delete ${item.name}`} className={quietButton} disabled={busy}
          onClick={() => { setError(""); setConfirm(item); }}>Delete</button>
      </li>)}
    </ul>}
    <form key={editing?.id ?? "new"} onSubmit={save} className="space-y-3">
      <h3 className="text-sm font-semibold">{editing ? `Edit ${kind}` : `New ${kind}`}</h3>
      <label className={field}><span>Name</span><input className={inputClass} name="name" maxLength={60} required defaultValue={editing?.name} /></label>
      {kind === "folder" && <label className={field}><span>Parent folder</span>
        <select name="parent" defaultValue={editing && "parentId" in editing ? editing.parentId : ""} className={inputClass}>
          <FolderOptions folders={data.noteFolders} exclude={editing?.id} empty="Top level" />
        </select>
      </label>}
      <ColorFields color={editing?.color} />
      {error && <p role="alert" className={noteError}>{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {editing && <button type="button" className={quietButton} onClick={() => { setError(""); setSelected(""); }}>Cancel edit</button>}
        <button type="submit" className={primaryButton} disabled={busy}>{editing ? "Save changes" : `Create ${kind}`}</button>
      </div>
    </form>
    {confirm && <ConfirmNoteRemoval title={`Delete ${confirm.name}?`}
      description={kind === "folder" ? "Notes and subfolders in this folder will move up one level. Notes at the top level become unfiled." : "This tag will be removed from its notes."}
      close={() => setConfirm(undefined)}
      action={async () => {
        setError("");
        try {
          await mutateNotes((repo) => kind === "folder" ? repo.deleteFolder(confirm.id) : repo.deleteTag(confirm.id));
          if (selected === confirm.id) setSelected("");
          return true;
        } catch (error) { setError(error instanceof Error ? error.message : "Could not delete. Try again."); return false; }
      }} />}
  </NotesDialog>;
}

function ColorFields({ color }: { color?: string }) {
  const id = useId();
  const [enabled, setEnabled] = useState(!!color);
  return <div className="flex flex-wrap items-center gap-x-3">
    <label className="flex min-h-10 items-center gap-2 text-sm">
      <input type="checkbox" name="useColor" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="size-4 accent-primary" />
      Use color
    </label>
    <label htmlFor={id} className="sr-only">Color</label>
    <input id={id} name="color" type="color" disabled={!enabled} defaultValue={color ?? "#2563eb"}
      className={cn("h-10 w-12 rounded-lg border bg-background p-1 disabled:opacity-40", focus)} />
  </div>;
}

export function OrganizeNote({ note, data, close, save, error }: {
  note: Note; data: NoteData; close: () => void; error: string;
  save: (values: { folderId?: string; tags: string[]; color?: string }) => Promise<boolean>;
}) {
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  return <NotesDialog title="Organize note" close={close} busy={busy}>
    <form className="space-y-3" onSubmit={async (event) => {
      event.preventDefault();
      if (active.current) return;
      const values = new FormData(event.currentTarget);
      active.current = true;
      setBusy(true);
      try {
        if (await save({
          folderId: String(values.get("folder") ?? "") || undefined,
          tags: values.getAll("tag").map(String),
          color: values.has("useColor") ? String(values.get("color")) : undefined,
        })) close();
      } finally { active.current = false; setBusy(false); }
    }}>
      <label className={field}><span>Folder</span><select name="folder" className={inputClass} defaultValue={note.folderId ?? ""}>
        <FolderOptions folders={data.noteFolders} />
      </select></label>
      <fieldset className="max-h-52 overflow-y-auto rounded-lg border px-2 pb-2">
        <legend className="px-1 text-sm font-medium">Tags</legend>
        {data.noteTags.length ? data.noteTags.map(({ id, name }) => <label key={id} className="flex min-h-10 items-center gap-2 text-sm">
          <input type="checkbox" name="tag" value={id} defaultChecked={note.tags.includes(id)} className="size-4 shrink-0 accent-primary" />
          <span className="break-words">{name}</span>
        </label>) : <p className="p-2 text-sm text-muted-foreground">Create tags from the notes explorer.</p>}
      </fieldset>
      <ColorFields color={note.color} />
      {error && <p role="alert" className={noteError}>{error}</p>}
      <div className="flex justify-end"><button type="submit" disabled={busy} className={primaryButton}>Save organization</button></div>
    </form>
  </NotesDialog>;
}

export function ExportDialog({ note, data, close }: { note: Note; data: NoteData; close: () => void }) {
  return <NotesDialog title="Export note" close={close}>
    <div className="grid gap-2">
      {exportFormats.map(([format, label, description]) => (
        <button className={cn(quietButton, "flex-col items-start gap-0.5 border px-3 py-2 text-left")}
          type="button" key={format} onClick={() => {
            const result = exportNote(note, format, data.noteFolders.find(({ id }) => id === note.folderId),
              data.noteTags.filter(({ id }) => note.tags.includes(id)));
            const url = URL.createObjectURL(new Blob([result.text], { type: result.mime + ";charset=utf-8" }));
            triggerDownload(url, result.filename);
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            close();
          }}>
          <span className="font-semibold text-foreground">{label} <span className="font-normal text-muted-foreground">.{format}</span></span>
          <span className="text-xs leading-relaxed">{description}</span>
        </button>
      ))}
    </div>
  </NotesDialog>;
}
