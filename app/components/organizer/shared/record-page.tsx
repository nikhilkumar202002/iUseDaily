"use client";

import { NotebookPen } from "lucide-react";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { sortByLastModified } from "@/app/features/organizer/dashboard-data";
import { CreateButton } from "./quick-create";
import { NoteList } from "./record-lists";
import { StorageError } from "./storage-error";
import { EmptyState, LoadingPanel, PageHeading, panelClass } from "./ui";

export function NotesRecordPage() {
  const { state } = useOrganizer();

  let content: React.ReactNode;
  if (state.status === "loading") {
    content = <LoadingPanel />;
  } else if (state.status === "error") {
    content = <StorageError message={state.message} />;
  } else {
    const { notes } = state.records;
    content = (
      <section className={panelClass} aria-label="All notes">
        {notes.length ? <NoteList notes={sortByLastModified(notes)} /> : (
          <EmptyState icon={NotebookPen} title="No notes yet" description="Create a note to keep a thought or idea handy." />
        )}
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Notes"
        description="Keep ideas, drafts, and lists in one place."
        action={<CreateButton action="note" />}
      />
      {content}
    </div>
  );
}
