"use client";

import { useRef, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { DialogClose, focus, iconButton, inputClass, primaryButton, quietButton } from "@/app/components/organizer/shared/ui";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { localDateKey } from "@/app/lib/organizer/dates";
import { recurrenceFrequencies, taskPriorities, taskStatuses, type Subtask, type Task, type TaskCategory, type TaskRecurrence } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { priorityLabels, statusLabels } from "../task-queries";
import type { SubtaskInput, TaskInput } from "../task-repository";

export const field = "block min-w-0 space-y-1.5 text-sm font-medium";
const grid = "grid gap-4 sm:grid-cols-2";
export const errorText = "break-words text-sm text-red-700 dark:text-red-300";

export function CategoryOptions({ categories, empty = "Unassigned" }: { categories: readonly TaskCategory[]; empty?: string }) {
  return <>
    <option value="">{empty}</option>
    {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </>;
}

export function TaskSheet({ task, creating, subtasks, categories, close }: {
  task?: Task;
  creating: boolean;
  subtasks: Subtask[];
  categories: TaskCategory[];
  close: () => void;
}) {
  const { mutateTasks, now, taskSuggestion } = useOrganizer();
  const title = useRef<HTMLInputElement>(null);
  const initialVersion = useRef(task?.updatedAt);
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(() => [...subtasks].sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item) => ({ ...item, key: item.id })) as DraftSubtask[]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim() || undefined;
    const numeric = (key: string) => value(key) === undefined ? undefined : Number(value(key));
    const frequency = value("repeat");
    const recurrence = frequency ? {
      frequency: (frequency === "custom" ? value("frequency") : frequency) as TaskRecurrence["frequency"],
      interval: frequency === "custom" ? Number(value("interval")) : 1,
      weekdays: form.getAll("weekday").map(Number),
      endDate: value("endDate"),
      maxOccurrences: numeric("maxOccurrences"),
    } : undefined;
    const input: TaskInput = {
      title: value("title") ?? "", description: value("description"),
      status: value("status") as Task["status"], priority: value("priority") as Task["priority"],
      categoryId: value("category"), tags: value("tags")?.split(","),
      startDate: value("startDate"), dueDate: value("dueDate"), dueTime: value("dueTime"),
      estimatedMinutes: numeric("estimatedMinutes"), recurrence,
    };
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      if (task && initialVersion.current) {
        const version = initialVersion.current;
        await mutateTasks((repository) => repository.edit(task.id, input, draft, version));
      } else if (creating) {
        await mutateTasks((repository) => repository.create(input, draft));
      }
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "The task could not be saved. Try again.");
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open, details) => {
      if (busy.current) details.cancel();
      else if (!open) close();
    }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Popup initialFocus={task || creating ? title : undefined} className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col border-l bg-card font-sans text-foreground shadow-xl outline-none">
          <div className="flex items-center justify-between gap-4 border-b px-4 py-2 sm:px-6">
            <Dialog.Title className="text-lg font-semibold">{creating ? "New task" : "Task details"}</Dialog.Title>
            <DialogClose disabled={saving} />
          </div>
          {!task && !creating ? (
            <Dialog.Description className="p-5 text-sm text-muted-foreground">This task is no longer available in this browser.</Dialog.Description>
          ) : (
            <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
              <Dialog.Description className="sr-only">Edit task details and subtasks.</Dialog.Description>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                <fieldset disabled={saving} className="min-w-0 space-y-5">
                  <label className={field}><span>Title</span><input ref={title} name="title" required maxLength={160} defaultValue={task?.title ?? (creating ? taskSuggestion.trim().replace(/\s+/g, " ").slice(0, 160) : undefined)} className={inputClass} /></label>
                  <label className={field}><span>Description</span><textarea name="description" rows={3} maxLength={20_000} defaultValue={task?.description ?? (creating && taskSuggestion.length > 160 ? taskSuggestion.slice(0, 20_000) : undefined)} className={inputClass} /></label>
                  <div className={grid}>
                    <label className={field}><span>Status</span><select name="status" defaultValue={task?.status ?? "todo"} className={inputClass}>
                      {taskStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                    </select></label>
                    <label className={field}><span>Priority</span><select name="priority" defaultValue={task?.priority ?? "none"} className={inputClass}>
                      {taskPriorities.map((priority) => <option key={priority} value={priority}>{priorityLabels[priority]}</option>)}
                    </select></label>
                    <label className={field}><span>Start date</span><input name="startDate" type="date" defaultValue={task?.startDate} className={inputClass} /></label>
                    <label className={field}><span>Due date</span><input name="dueDate" type="date" defaultValue={creating && now ? localDateKey(now) : task?.dueDate} className={inputClass} /></label>
                    <label className={field}><span>Due time</span><input name="dueTime" type="time" defaultValue={task?.dueTime} className={inputClass} /></label>
                    <label className={field}><span>Estimated minutes</span><input name="estimatedMinutes" type="number" min={1} max={525600} defaultValue={task?.estimatedMinutes} className={inputClass} /></label>
                    <label className={field}><span>Category</span><select name="category" defaultValue={task?.categoryId ?? ""} className={inputClass}><CategoryOptions categories={categories} /></select></label>
                    <label className={field}><span>Tags <span className="font-normal text-muted-foreground">(comma separated)</span></span><input name="tags" defaultValue={task?.tags.join(", ")} className={inputClass} /></label>
                  </div>
                  <RecurrenceFields initial={task?.recurrence} />
                  <SubtaskEditor draft={draft} setDraft={setDraft} />
                </fieldset>
              </div>
              <div className="border-t px-4 py-3 sm:px-6">
                {error && <p role="alert" className={cn(errorText, "mb-3")}>{error}</p>}
                <div className="flex justify-end gap-2">
                  <Dialog.Close disabled={saving} className={quietButton}>Cancel</Dialog.Close>
                  <button type="submit" disabled={saving} className={primaryButton}>{saving ? "Saving…" : creating ? "Create task" : "Save changes"}</button>
                </div>
              </div>
            </form>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const frequencies = { daily: "Daily", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };
const weekdays = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]] as const;

function RecurrenceFields({ initial }: { initial?: TaskRecurrence }) {
  const [repeat, setRepeat] = useState(initial?.interval === 1 ? initial.frequency : initial ? "custom" : "");
  const [unit, setUnit] = useState(initial?.frequency ?? "weekly");
  return (
    <section className="space-y-3 border-t pt-4" aria-labelledby="task-recurrence-heading">
      <h3 id="task-recurrence-heading" className="text-sm font-semibold">Recurrence</h3>
      <div className={grid}>
        <label className={field}><span>Repeat</span><select name="repeat" value={repeat} onChange={(event) => setRepeat(event.target.value)} className={inputClass}>
          <option value="">Does not repeat</option>
          {recurrenceFrequencies.map((frequency) => <option key={frequency} value={frequency}>{frequencies[frequency]}</option>)}
          <option value="custom">Custom interval</option>
        </select></label>
        {repeat === "custom" && <>
          <label className={field}><span>Every</span><input name="interval" type="number" min={1} max={999} defaultValue={initial?.interval ?? 2} required className={inputClass} /></label>
          <label className={field}><span>Interval unit</span><select name="frequency" value={unit} onChange={(event) => setUnit(event.target.value as typeof unit)} className={inputClass}>
            {recurrenceFrequencies.map((frequency) => <option key={frequency} value={frequency}>{frequencies[frequency]}</option>)}
          </select></label>
        </>}
        {repeat && <>
          <label className={field}><span>End date</span><input name="endDate" type="date" defaultValue={initial?.endDate} className={inputClass} /></label>
          <label className={field}><span>Maximum occurrences</span><input name="maxOccurrences" type="number" min={1} max={10000} defaultValue={initial?.maxOccurrences} className={inputClass} /></label>
        </>}
      </div>
      {(repeat === "weekly" || (repeat === "custom" && unit === "weekly")) && (
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
          <legend className="mb-1 text-sm font-medium">Weekdays (optional)</legend>
          {weekdays.map(([value, label]) => <label key={value} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input name="weekday" type="checkbox" value={value} defaultChecked={initial?.weekdays?.includes(value)} className="accent-primary" />
            {label.slice(0, 3)}<span className="sr-only">{label.slice(3)}</span>
          </label>)}
        </fieldset>
      )}
      {repeat && <p className="text-sm text-muted-foreground">Completing an occurrence schedules one successor from its due date. The limit includes the first occurrence.</p>}
    </section>
  );
}

type DraftSubtask = SubtaskInput & { key: string };

function SubtaskEditor({ draft, setDraft }: {
  draft: DraftSubtask[];
  setDraft: React.Dispatch<React.SetStateAction<DraftSubtask[]>>;
}) {
  const [removed, setRemoved] = useState<{ item: DraftSubtask; index: number }>();
  const focusKey = useRef<string | null>(null);
  function move(from: number, to: number) {
    const reordered = [...draft];
    reordered.splice(to, 0, reordered.splice(from, 1)[0]);
    setDraft(reordered);
  }
  function update(key: string, values: Partial<SubtaskInput>) {
    setDraft((items) => items.map((item) => item.key === key ? { ...item, ...values } : item));
  }

  return (
    <section className="space-y-2 border-t pt-4" aria-labelledby="task-subtasks-heading">
      <div className="flex flex-wrap items-center justify-between">
        <h3 id="task-subtasks-heading" className="text-sm font-semibold">Subtasks <span className="ml-1 font-normal text-muted-foreground">{draft.filter(({ completed }) => completed).length}/{draft.length}</span></h3>
        <button type="button" className={quietButton} onClick={() => {
          const key = crypto.randomUUID();
          focusKey.current = key;
          setDraft([...draft, { key, title: "", completed: false }]);
        }}><Plus aria-hidden="true" className="size-4" /> Add subtask</button>
      </div>
      <ol className="space-y-2">
        {draft.map((item, index) => (
          <li key={item.key} className="flex flex-wrap items-center gap-1 sm:flex-nowrap">
            <label className="grid size-10 cursor-pointer place-items-center">
              <input type="checkbox" checked={item.completed} aria-label={`Complete subtask ${index + 1}`} className={cn("size-5 accent-primary", focus)}
                onChange={(event) => update(item.key, { completed: event.target.checked })} />
            </label>
            <input
              aria-label={`Subtask ${index + 1} title`} value={item.title} required maxLength={160}
              ref={(input) => { if (input && item.key === focusKey.current) { input.focus(); focusKey.current = null; } }}
              onChange={(event) => update(item.key, { title: event.target.value })} className={cn(inputClass, "w-auto flex-1")}
            />
            <div className="ml-auto flex shrink-0">
              <button type="button" aria-label={`Move subtask ${index + 1} up`} disabled={index === 0} className={cn(iconButton, "disabled:opacity-35")} onClick={() => move(index, index - 1)}><ArrowUp aria-hidden="true" className="size-4" /></button>
              <button type="button" aria-label={`Move subtask ${index + 1} down`} disabled={index === draft.length - 1} className={cn(iconButton, "disabled:opacity-35")} onClick={() => move(index, index + 1)}><ArrowDown aria-hidden="true" className="size-4" /></button>
              <button type="button" aria-label={`Remove subtask ${index + 1}`} className={iconButton} onClick={() => {
                setRemoved({ item, index });
                setDraft(draft.filter(({ key }) => key !== item.key));
              }}><Trash2 aria-hidden="true" className="size-4" /></button>
            </div>
          </li>
        ))}
      </ol>
      {removed && <button type="button" className={quietButton} onClick={() => {
        const next = [...draft];
        next.splice(removed.index, 0, removed.item);
        setDraft(next);
        setRemoved(undefined);
      }}>Undo subtask removal</button>}
    </section>
  );
}
