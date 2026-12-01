"use client";

import { ListTodo, NotebookPen } from "lucide-react";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { sortByLastModified } from "@/app/features/organizer/dashboard-data";
import { CreateButton } from "./quick-create";
import { NoteList, TaskList } from "./record-lists";
import { StorageError } from "./storage-error";
import { EmptyState, LoadingPanel, PageHeading, panelClass } from "./ui";

export function RecordPage({ type }: { type: "tasks" | "notes" }) {
  const { state } = useOrganizer();
  const tasks = type === "tasks";
  const icon = tasks ? ListTodo : NotebookPen;

  let content: React.ReactNode;
  if (state.status === "loading") {
    content = <LoadingPanel />;
  } else if (state.status === "error") {
    content = <StorageError message={state.message} />;
  } else {
    const { tasks: allTasks, notes } = state.records;
    const hasRecords = tasks ? allTasks.length > 0 : notes.length > 0;
    const list = tasks
      ? <TaskList tasks={sortByLastModified(allTasks)} />
      : <NoteList notes={sortByLastModified(notes)} />;

    content = (
      <section className={panelClass} aria-label={tasks ? "All tasks" : "All notes"}>
        {hasRecords ? list : (
          <EmptyState
            icon={icon}
            title={tasks ? "No tasks yet" : "No notes yet"}
            description={tasks ? "Create a task to start planning your day." : "Create a note to keep a thought or idea handy."}
          />
        )}
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title={tasks ? "My Tasks" : "Notes"}
        description={tasks ? "See and complete the tasks saved in this browser." : "Keep ideas, drafts, and lists in one place."}
        action={<CreateButton action={tasks ? "task" : "note"} />}
      />
      {content}
    </div>
  );
}
