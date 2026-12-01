"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { noteHref } from "@/app/features/organizer/notes/note-queries";
import { Dialog } from "@base-ui/react/dialog";
import { Plus } from "lucide-react";
import { quickActions, type CreateAction } from "@/app/config/organizer-navigation";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { localDateKey } from "@/app/lib/organizer/dates";
import { taskPriorities, type TaskPriority } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { DialogClose, DialogSurface, focus, inputClass, primaryButton, quietButton } from "./ui";

export function CreateButton({ action, subtle = false }: { action: CreateAction; subtle?: boolean }) {
  const { state, setCreateAction } = useOrganizer();
  return (
    <button
      type="button"
      className={subtle ? cn(quietButton, "text-primary dark:text-blue-300 disabled:opacity-50") : primaryButton}
      onClick={() => setCreateAction(action)}
      disabled={state.status !== "ready"}
    >
      <Plus aria-hidden="true" className="size-4" />
      {action === "task" ? "Create task" : "Create note"}
    </button>
  );
}

export function QuickActionList({ compact = false, onSelect }: {
  compact?: boolean;
  onSelect?: () => void;
}) {
  const { state, setCreateAction } = useOrganizer();
  return (
    <ul className={compact ? "space-y-0.5" : "grid grid-cols-1 gap-2 min-[430px]:grid-cols-2 xl:grid-cols-5"}>
      {quickActions.map(({ id, label, icon: Icon, available }) => (
        <li key={id} className="min-w-0">
          {available ? (
            <button
              type="button"
              onClick={() => { onSelect?.(); setCreateAction(id); }}
              disabled={state.status !== "ready"}
              className={cn(
                "flex min-h-12 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-surface-blue disabled:cursor-not-allowed disabled:opacity-50",
                !compact && "border bg-card",
                focus,
              )}
            >
              <Icon aria-hidden="true" className="size-[18px] shrink-0 text-primary dark:text-blue-300" />
              {label}
            </button>
          ) : (
            <div className={cn(
              "flex min-h-12 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground",
              !compact && "border border-dashed",
            )}>
              <Icon aria-hidden="true" className="size-[18px] shrink-0" />
              <span>{label}<span className="block text-xs">Coming soon</span></span>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function CreateDialog() {
  const { createAction } = useOrganizer();
  return createAction && <CreateForm key={createAction} action={createAction} />;
}

function CreateForm({ action }: { action: CreateAction }) {
  const router = useRouter();
  const { createTask, mutateNotes, setCreateAction, now, state } = useOrganizer();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const titleInput = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "");
    if (!title.trim()) {
      setError("Enter a title.");
      titleInput.current?.focus();
      return;
    }

    submitting.current = true;
    setSaving(true);
    try {
      if (action === "task") {
        await createTask({
          title,
          categoryId: String(form.get("categoryId") ?? "") || undefined,
          dueDate: String(form.get("dueDate") ?? "") || undefined,
          priority: form.get("priority") as TaskPriority,
        });
      } else {
        const body = String(form.get("body") ?? "");
        const note = await mutateNotes((repository) => repository.create({ title, body }));
        router.push(noteHref(note.id));
      }
      setCreateAction(null);
    } catch {
      setError(`Could not save the ${action} in this browser. Check browser storage and try again.`);
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open, details) => {
      if (submitting.current) details.cancel();
      else if (!open) setCreateAction(null);
    }}>
      <DialogSurface initialFocus={titleInput}>
        <div className="flex items-center justify-between border-b px-4 py-2 sm:px-5">
          <Dialog.Title className="text-lg font-semibold">Create {action}</Dialog.Title>
          <DialogClose disabled={saving} />
        </div>
        <form onSubmit={submit} className="space-y-4 p-4 sm:p-5">
          <Dialog.Description className="text-sm text-muted-foreground">Saved to this browser’s organizer.</Dialog.Description>
          <fieldset disabled={saving} className="min-w-0 space-y-4">
            <label className="block space-y-1.5 text-sm font-medium">
              <span>Title</span>
              <input name="title" ref={titleInput} required maxLength={160} className={inputClass} />
            </label>
            {action === "task" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="min-w-0 space-y-1.5 text-sm font-medium">
                  <span>Due date <span className="font-normal text-muted-foreground">(optional)</span></span>
                  <input name="dueDate" type="date" defaultValue={now ? localDateKey(now) : undefined} className={inputClass} />
                </label>
                <label className="min-w-0 space-y-1.5 text-sm font-medium">
                  <span>Priority</span>
                  <select className={inputClass} name="priority" defaultValue="medium">
                    {taskPriorities.map((priority) => <option key={priority} value={priority}>{priority[0].toUpperCase() + priority.slice(1)}</option>)}
                  </select>
                </label>
                <label className="min-w-0 space-y-1.5 text-sm font-medium sm:col-span-2">
                  <span>Category</span>
                  <select name="categoryId" className={inputClass}>
                    <option value="">Unassigned</option>
                    {state.status === "ready" && state.records.taskCategories.map(({ id, name }) => (
                      <option key={id} value={id}>{name}</option>
                    ))}
                  </select>
                </label>
              </div>
            ) : (
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Note <span className="font-normal text-muted-foreground">(optional)</span></span>
                <textarea className={inputClass} name="body" rows={5} maxLength={20_000} />
              </label>
            )}
          </fieldset>
          {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Dialog.Close disabled={saving} className={quietButton}>Cancel</Dialog.Close>
            <button type="submit" disabled={saving} className={primaryButton}>{saving ? "Saving…" : `Save ${action}`}</button>
          </div>
        </form>
      </DialogSurface>
    </Dialog.Root>
  );
}
