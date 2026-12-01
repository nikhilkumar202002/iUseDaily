"use client";

import { useState } from "react";
import Link from "next/link";
import { displayDate, instant } from "@/app/lib/organizer/dates";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { displayDueDate, displayDueTime } from "@/app/features/organizer/tasks/task-date";
import { priorityLabels, statusLabels } from "@/app/features/organizer/tasks/task-queries";
import type { Note, Task } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { focus } from "./ui";

const priorityStyles = {
  none: "border bg-muted text-muted-foreground",
  urgent: "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-200",
  low: "bg-muted text-muted-foreground",
  medium: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  high: "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200",
};

export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul className="divide-y">
      {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
    </ul>
  );
}

function TaskRow({ task }: { task: Task }) {
  const { setTaskCompleted } = useOrganizer();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const complete = task.status === "completed";
  const due = displayDueDate(task.dueDate);
  const time = displayDueTime(task.dueTime);

  async function changeCompletion(checked: boolean) {
    setSaving(true);
    setError(false);
    try {
      await setTaskCompleted(task.id, checked);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="px-4 py-1 sm:px-5">
      <div className="flex items-start gap-2">
        <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
          <input
            type="checkbox"
            checked={complete}
            onChange={(event) => void changeCompletion(event.currentTarget.checked)}
            disabled={saving}
            aria-label={complete ? `Reopen ${task.title}` : `Mark ${task.title} as completed`}
            className={cn("size-5 cursor-pointer accent-[#2563eb] disabled:cursor-wait", focus)}
          />
        </label>
        <div className="min-w-0 flex-1 py-2.5">
          <Link href={`/organizer/tasks?task=${encodeURIComponent(task.id)}`}
            className={cn("break-words rounded-sm text-sm font-medium hover:underline", complete && "text-muted-foreground line-through", focus)}>{task.title}</Link>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
            <span className={cn("rounded px-1.5 py-0.5 capitalize", priorityStyles[task.priority])}>{task.priority === "none" ? "No priority" : `${priorityLabels[task.priority]} priority`}</span>
            <span>{due ? <>Due <time dateTime={task.dueDate}>{due}</time>{time && ` · ${time}`}</> : "No due date"}</span>
            <span>{statusLabels[task.status]}</span>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">Could not save the change. Try again.</p>}
        </div>
      </div>
    </li>
  );
}

export function NoteList({ notes, previews = false }: { notes: Note[]; previews?: boolean }) {
  return (
    <ul className="divide-y">
      {notes.map((note) => {
        const updated = displayDate(instant(note.updatedAt));
        return (
          <li key={note.id} className="px-4 py-3 sm:px-5">
            {previews ? (
              <div>
                <p className="break-words text-sm font-medium">{note.title}</p>
                <p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">{note.body || "No note text"}</p>
              </div>
            ) : (
              <details>
                <summary className={cn("min-h-11 cursor-pointer content-center break-words rounded text-sm font-medium", focus)}>{note.title}</summary>
                <p className="mt-1 break-words whitespace-pre-wrap text-sm text-muted-foreground">{note.body || "No note text"}</p>
              </details>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {updated ? <>Updated <time dateTime={note.updatedAt}>{updated}</time></> : "Modified date unavailable"}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
