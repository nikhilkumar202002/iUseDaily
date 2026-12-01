"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, LayoutGrid, List, NotebookPen, PanelLeft, Pin, Plus, Search, X } from "lucide-react";
import { EmptyState, focus, iconButton, inputClass, LoadingPanel, PageHeading, panelClass, primaryButton, quietButton } from "@/app/components/organizer/shared/ui";
import { StorageError } from "@/app/components/organizer/shared/storage-error";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { displayDate, instant } from "@/app/lib/organizer/dates";
import type { Note } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { folderPath, highlightParts, noteHref, notePreview, noteViews, queryNotes, searchWords, type NoteSort, type NoteView } from "../note-queries";
import type { CreateNoteInput, NoteData } from "../note-repository";
import { FolderOptions, noteError, OrganizationManager, TemplateDialog } from "./note-dialogs";
import { NoteDetail } from "./note-detail";

export function NotesLoading() {
  return <div className="space-y-4"><PageHeading title="Notes" /><LoadingPanel /></div>;
}

export function NotesWorkspace({ id }: { id?: string }) {
  const { state } = useOrganizer();
  if (state.status === "loading") return <NotesLoading />;
  if (state.status === "error") return <div className="space-y-4"><PageHeading title="Notes" /><StorageError message={state.message} /></div>;
  return <NotesManager data={state.records} id={id} />;
}

const sorts = [
  ["modified", "Last modified"], ["created", "Date created"], ["title", "Title"], ["pinned", "Pinned first"],
] as const;

function NotesManager({ data, id }: { data: NoteData; id?: string }) {
  const params = useSearchParams();
  const rawView = params.get("view");
  const nextRouter = useRouter();
  const { mutateNotes, noteAutosave } = useOrganizer();
  const view: NoteView = noteViews.find(([key]) => key === rawView)?.[0] ?? "all";
  const sort: NoteSort = sorts.find(([key]) => key === params.get("sort"))?.[0] ?? "modified";
  const grid = params.get("layout") === "grid";
  const folderId = params.get("folder") ?? "";
  const tagId = params.get("tag") ?? "";
  const [search, setSearch] = useState("");
  const [toggleExplorer, setToggleExplorer] = useState<boolean>();
  const [dialog, setDialog] = useState<"template" | "folder" | "tag">();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState("");
  const terms = searchWords(search);
  const matches = queryNotes(data, { view, query: search, folderId, tagId, sort });
  const current = id ? data.notes.find((item) => item.id === id) : undefined;

  function url(changes: Record<string, string>, target = id ? noteHref(id) : "/organizer/notes") {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) query.set(key, value);
      else query.delete(key);
    }
    return target + (query.size ? `?${query}` : "");
  }

  function setQuery(changes: Record<string, string>) {
    window.history.pushState(null, "", url(changes));
  }

  function flushCurrent() {
    if (id) void noteAutosave.flush(id);
  }

  function openNote(path: string) {
    flushCurrent();
    nextRouter.push(url({}, path));
  }

  async function create(input?: CreateNoteInput) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const folder = data.noteFolders.some(({ id }) => id === folderId) ? folderId : undefined;
      const tags = data.noteTags.some(({ id }) => id === tagId) ? [tagId] : undefined;
      const note = await mutateNotes((repo) => repo.create({ ...input, folderId: folder, tags }));
      setDialog(undefined);
      flushCurrent();
      const nextView = view === "trash" || view === "archived" || view === "pinned" ? "" : view;
      nextRouter.push(url({ view: nextView === "all" ? "" : nextView }, noteHref(note.id)));
    } catch (error) { setError(error instanceof Error ? error.message : "Could not create the note. Try again."); }
    finally { setBusy(false); busyRef.current = false; }
  }

  const explorer = (
    <aside id="notes-explorer" aria-label="Notes explorer" className={cn(panelClass, "min-w-0 self-start p-3")}>
      <nav aria-label="Note views" className="flex flex-wrap gap-1 border-b pb-2">
        {noteViews.map(([key, label]) => <button type="button" key={key} onClick={() => setQuery({ view: key === "all" ? "" : key })}
          aria-current={view === key ? "page" : undefined}
          className={cn(quietButton, "px-2 text-xs", view === key && "bg-surface-blue font-semibold text-primary hover:bg-surface-blue dark:text-blue-300")}>{label}</button>)}
      </nav>
      <div className="space-y-2 border-b py-3">
        <label className="relative block">
          <span className="sr-only">Search notes</span>
          <Search className="pointer-events-none absolute top-3.5 left-2.5 size-4 text-muted-foreground" aria-hidden="true" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} maxLength={200}
            placeholder="Search notes…" className={cn(inputClass, "pr-10 pl-8")} />
          {search && <button aria-label="Clear search" type="button" onClick={() => setSearch("")}
            className={cn(iconButton, "absolute inset-y-0 right-0 size-10")}>
            <X className="size-4" aria-hidden="true" />
          </button>}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="min-w-0 space-y-1 text-xs font-medium"><span>Folder</span>
            <select value={folderId} onChange={(event) => setQuery({ folder: event.target.value })} className={cn(inputClass, "px-2")}>
              <FolderOptions folders={data.noteFolders} empty="All folders" />
              <option value="unfiled">Unfiled</option>
            </select>
          </label>
          <label className="min-w-0 space-y-1 text-xs font-medium"><span>Tag</span>
            <select value={tagId} onChange={(event) => setQuery({ tag: event.target.value })} className={cn(inputClass, "px-2")}>
              <option value="">All tags</option>
              {data.noteTags.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        </div>
        {(folderId || tagId) && <button type="button" className={quietButton} onClick={() => setQuery({ folder: "", tag: "" })}>Clear filters</button>}
        <div className="flex flex-wrap gap-1">
          <button type="button" className={cn(quietButton, "px-2 text-xs")} onClick={() => { setError(""); setDialog("folder"); }}>Manage folders</button>
          <button type="button" className={cn(quietButton, "px-2 text-xs")} onClick={() => { setError(""); setDialog("tag"); }}>Manage tags</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1 py-2">
        <select aria-label="Sort notes" value={sort} onChange={(event) => setQuery({ sort: event.target.value === "modified" ? "" : event.target.value })}
          className={cn("min-h-10 max-w-full rounded-lg border bg-card px-2 text-xs", focus)}>
          {sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <div className="flex gap-1">
          <button type="button" title="List view" aria-label="List view" aria-pressed={!grid}
            className={cn(iconButton, "size-10", !grid && "bg-surface-blue")} onClick={() => setQuery({ layout: "" })}><List className="size-4" aria-hidden="true" /></button>
          <button type="button" title="Grid view" aria-label="Grid view" aria-pressed={grid}
            className={cn(iconButton, "size-10", grid && "bg-surface-blue")} onClick={() => setQuery({ layout: "grid" })}><LayoutGrid className="size-4" aria-hidden="true" /></button>
        </div>
      </div>
      {matches.length ? <ul aria-label="Note list" className={cn(grid ? "grid grid-cols-2 gap-2" : "space-y-1", id && "max-h-[60vh] overflow-y-auto px-0.5")}>
        {matches.map((note) => <li key={note.id} className="min-w-0">
          <Link href={url({}, noteHref(note.id))} onNavigate={flushCurrent} aria-current={id === note.id ? "page" : undefined}
            className={cn("block h-full min-w-0 space-y-1 rounded-lg border p-2 text-sm hover:bg-muted", id === note.id && "border-primary bg-surface-blue hover:bg-surface-blue", focus)}>
            <NoteCard note={note} folder={folderPath(data.noteFolders, note.folderId)} terms={terms} />
          </Link>
        </li>)}
      </ul> : <EmptyState icon={NotebookPen} title={search ? "No matching notes" : "No notes in this view"}
        description={search || folderId || tagId ? "Try a different search or clear the filters." : "Notes you add to this view will appear here."} />}
    </aside>
  );

  return <div className="space-y-4">
    <PageHeading title="Notes" action={<div className="flex flex-wrap gap-1.5">
      <button className={cn(quietButton, "border bg-card")} type="button" disabled={busy}
        onClick={() => { setError(""); setDialog("template"); }}>Templates</button>
      <button className={primaryButton} type="button" disabled={busy} onClick={() => void create()}>
        <Plus className="size-4" aria-hidden="true" /> New note
      </button>
    </div>} />
    {id && <div className="flex flex-wrap items-center gap-1">
      <Link href={url({}, "/organizer/notes")} className={quietButton} onNavigate={flushCurrent}>
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to notes
      </Link>
      <button type="button" className={cn(quietButton, "hidden sm:inline-flex")}
        aria-controls="notes-explorer"
        onClick={() => setToggleExplorer(!(toggleExplorer ?? window.matchMedia("(min-width: 80rem)").matches))}>
        <PanelLeft className="size-4" aria-hidden="true" /> {toggleExplorer === true ? "Hide explorer" : toggleExplorer === false ? "Show explorer" : "Toggle explorer"}
      </button>
    </div>}
    {error && dialog !== "template" && <p role="alert" className={noteError}>{error}</p>}
    <div className={cn("grid min-w-0 gap-4", id
      ? toggleExplorer === false ? "" : toggleExplorer === true ? "sm:grid-cols-[minmax(14rem,1fr)_minmax(0,2fr)]" : "xl:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]"
      : "xl:grid-cols-[minmax(18rem,1fr)_minmax(0,1.35fr)]")}>
      <div className={cn("min-w-0", id && (toggleExplorer === false ? "hidden" : toggleExplorer === true ? "hidden sm:block" : "hidden xl:block"))}>
        {explorer}
      </div>
      {current ? <NoteDetail key={current.id} note={current} data={data} openNote={openNote}
        onDeleted={() => nextRouter.replace(url({ view: "trash" }, "/organizer/notes"))} />
        : id ? <div className={panelClass}><EmptyState icon={FileText} title="Note unavailable"
          description="This note may have been deleted or created in another browser." /></div>
          : <div className={cn(panelClass, "hidden xl:block")}><EmptyState icon={FileText} title="Select a note"
            description="Open a note from the explorer or create a new one." /></div>}
    </div>
    {dialog === "template" && <TemplateDialog busy={busy} error={error} create={(template) => void create(template)} close={() => setDialog(undefined)} />}
    {(dialog === "folder" || dialog === "tag") && <OrganizationManager key={dialog} kind={dialog} data={data} close={() => setDialog(undefined)} />}
  </div>;
}

function Highlighted({ value, terms }: { value: string; terms: string[] }) {
  return highlightParts(value, terms).map(({ text, match }, index) => match
    ? <mark key={index} className="rounded-sm bg-amber-200 text-slate-950">{text}</mark>
    : <span key={index}>{text}</span>);
}

function NoteCard({ note, folder, terms }: { note: Note; folder: string; terms: string[] }) {
  const date = displayDate(instant(note.updatedAt));
  return <>
    <div className="flex items-center gap-1">
      {note.color && <span className="size-2 shrink-0 rounded-full border" style={{ backgroundColor: note.color }} aria-hidden="true" />}
      {note.isPinned && <Pin className="size-3 shrink-0 text-primary dark:text-blue-300" aria-label="Pinned" />}
      <p className="min-w-0 break-words font-semibold"><Highlighted value={note.title} terms={terms} /></p>
    </div>
    <p className="line-clamp-2 break-words text-xs text-muted-foreground"><Highlighted value={notePreview(note.plainText, terms) || "Empty note"} terms={terms} /></p>
    {folder && <p className="line-clamp-1 break-words text-xs text-muted-foreground"><Highlighted value={folder} terms={terms} /></p>}
    {date && <time className="block text-xs text-muted-foreground" dateTime={note.updatedAt}>{date}</time>}
  </>;
}
