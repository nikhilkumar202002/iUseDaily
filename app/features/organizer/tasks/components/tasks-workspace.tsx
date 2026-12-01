"use client";

import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Check, ListTodo, Plus, Tags } from "lucide-react";
import { EmptyState, focus, inputClass, LoadingPanel, PageHeading, panelClass, primaryButton, quietButton } from "@/app/components/organizer/shared/ui";
import { StorageError } from "@/app/components/organizer/shared/storage-error";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { taskPriorities, type TaskCategory, type TaskPriority } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { emptyFilters, priorityLabels, queryTasks, taskViews, type TaskFilters, type TaskSort, type TaskView } from "../task-queries";
import type { DeletedTasks, TaskData, TaskRepository } from "../task-repository";
import { TaskCategories } from "./task-categories";
import { TaskConfirmation } from "./task-confirmation";
import { TaskBoard, TaskRows } from "./task-items";
import { CategoryOptions, errorText, TaskSheet } from "./task-sheet";
import { TaskToolbar } from "./task-toolbar";

export function TasksWorkspace() {
  const { state, now } = useOrganizer();

  if (state.status === "error") return <div className="space-y-6"><PageHeading title="My Tasks" /><StorageError message={state.message} /></div>;
  if (state.status === "loading" || !now) return <div className="space-y-6"><PageHeading title="My Tasks" /><LoadingPanel /></div>;
  return <TaskManager data={state.records} now={now} />;
}

function updateUrl(key: "view" | "task", value: string | null, replace = false) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

function TaskManager({ data, now }: { data: TaskData; now: Date }) {
  const searchParams = useSearchParams();
  const rawView = searchParams.get("view");
  const view = taskViews.find(({ id }) => id === rawView)?.id ?? "all";
  const taskId = searchParams.get("task");
  const [filters, setFilters] = useState<TaskFilters>(emptyFilters);
  const [sort, setSort] = useState<TaskSort>("due");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [deleteIds, setDeleteIds] = useState<string[]>([]);
  const [deleted, setDeleted] = useState<DeletedTasks>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const { mutateTasks, setTaskSuggestion } = useOrganizer();
  const { tasks, subtasks, taskCategories } = data;
  const constrainedStatus = view === "completed" || view === "board";
  const category = filters.category;
  const selectedCategory = category && category !== "unassigned" && !taskCategories.some(({ id }) => id === category) ? "" : category;
  const availableTags = Array.from(new Map(tasks.flatMap(({ tags }) => tags).map((tag) => [tag.toLowerCase(), tag])).values())
    .sort((a, b) => a.localeCompare(b));
  const activeTag = availableTags.find((tag) => tag.toLowerCase() === filters.tag.toLowerCase()) ?? "";
  const effective = { ...filters, category: selectedCategory, tag: activeTag, status: constrainedStatus ? "" : filters.status };
  const visible = queryTasks(tasks, taskCategories, now, view, effective, view === "board" ? "manual" : sort);
  const selectedIds = visible.filter(({ id }) => selected.has(id)).map(({ id }) => id);
  const activeTask = taskId ? tasks.find(({ id }) => id === taskId) : undefined;
  const hasFilters = Object.values(effective).some(Boolean);

  async function run<T>(
    operation: (repository: TaskRepository) => Promise<T>, success?: string,
    onSuccess?: (result: T) => void,
  ) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await mutateTasks(operation);
      onSuccess?.(result);
      if (success) setMessage(success);
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : "The change could not be saved. Try again.");
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function chooseView(next: TaskView) {
    if (view === next) return;
    setSelected(new Set());
    updateUrl("view", next === "all" ? null : next);
  }

  function changeSelection(id: string, select: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (select) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function requestDelete(ids: string[]) {
    setError("");
    setDeleteIds(ids);
  }

  function deleteTasks() {
    const count = deleteIds.length;
    void run((repository) => repository.delete(deleteIds), count === 1 ? "Task deleted." : `${count} tasks deleted.`, (result) => {
      setDeleted(result);
      setDeleteIds([]);
      setSelected((current) => new Set([...current].filter((id) => !deleteIds.includes(id))));
    });
  }

  const actions = {
    busy, selected, select: changeSelection, run,
    open: (id: string) => updateUrl("task", id), remove: requestDelete,
  };

  return (
    <div className="space-y-5">
      <PageHeading title="My Tasks" action={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCategoriesOpen(true)} className={cn(quietButton, "border bg-card")}>
            <Tags aria-hidden="true" className="size-4" /> Categories
          </button>
          <button type="button" onClick={() => { setTaskSuggestion(""); updateUrl("task", "new"); }} className={primaryButton}>
            <Plus aria-hidden="true" className="size-4" /> New task
          </button>
        </div>
      } />

      <nav aria-label="Task views" className="flex flex-wrap gap-1 border-b pb-2">
        {taskViews.map(({ id, label }) => (
          <button key={id} type="button" aria-current={view === id ? "page" : undefined}
            onClick={() => chooseView(id)}
            className={cn(quietButton, "px-2.5 sm:px-3", view === id && "bg-surface-blue font-semibold text-primary hover:bg-surface-blue dark:text-blue-300")}>
            {label}
          </button>
        ))}
      </nav>

      <TaskToolbar filters={effective} setFilters={(next) => {
        setSelected(new Set());
        setFilters(next);
      }} sort={sort} setSort={setSort} categories={taskCategories} tags={availableTags}
        board={view === "board"} constrainedStatus={constrainedStatus}
        clear={() => { setSelected(new Set()); setFilters(emptyFilters); }} />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">{visible.length} {visible.length === 1 ? "task" : "tasks"}</p>
          {visible.length > 0 && (
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" aria-label="Select all visible tasks" checked={selectedIds.length === visible.length} disabled={busy}
                className={cn("size-4 accent-primary", focus)}
                onChange={(event) => setSelected(new Set(event.target.checked ? visible.map(({ id }) => id) : []))} />
              Select all
            </label>
          )}
        </div>
        {selectedIds.length > 0 && (
          <BulkActions selected={selectedIds} categories={taskCategories} busy={busy}
            apply={(change) => run(change, "Selected tasks updated.", () => setSelected(new Set()))}
            remove={() => requestDelete(selectedIds)} />
        )}
        {(message || deleted) && (
          <div className="flex flex-wrap items-center gap-x-2 rounded-lg border bg-card px-3 py-1">
            <p role="status" className="flex items-center gap-2 py-2 text-sm">
              <Check aria-hidden="true" className="size-4 text-primary dark:text-blue-300" />{message || "Tasks removed."}
            </p>
            {deleted && <button type="button" className={quietButton} disabled={busy} onClick={() => {
              void run((repository) => repository.restore(deleted), "Deleted tasks restored.", () => setDeleted(undefined));
            }}>Undo deletion</button>}
            {deleted && <button type="button" className={quietButton} onClick={() => { setDeleted(undefined); setMessage(""); }}>Dismiss</button>}
          </div>
        )}
        {error && deleteIds.length === 0 && <p role="alert" className={cn(errorText, "rounded-lg border bg-card p-3")}>{error}</p>}
      </div>

      {view === "board" ? (
        <TaskBoard tasks={visible} categories={taskCategories} subtasks={subtasks} now={now} actions={actions} />
      ) : visible.length ? (
        <TaskRows tasks={visible} categories={taskCategories} subtasks={subtasks} now={now} actions={actions} manual={sort === "manual"} />
      ) : (
        <div className={panelClass}>
          <EmptyState icon={ListTodo} title={hasFilters ? "No matching tasks" : emptyTitles[view]}
            description={hasFilters ? "Adjust the filters or try a different search." : emptyDescriptions[view]}
            action={hasFilters
              ? <button type="button" className={quietButton} onClick={() => setFilters(emptyFilters)}>Clear filters</button>
              : view === "all" ? <button type="button" className={quietButton} onClick={() => { setTaskSuggestion(""); updateUrl("task", "new"); }}>Create a task</button> : undefined}
          />
        </div>
      )}
      {taskId && <TaskSheet key={taskId} task={activeTask} creating={taskId === "new"}
        subtasks={subtasks.filter(({ taskId: parentId }) => parentId === taskId)}
        categories={taskCategories} close={() => { setTaskSuggestion(""); updateUrl("task", null, true); }} />}
      {categoriesOpen && <TaskCategories categories={taskCategories} close={() => setCategoriesOpen(false)} />}
      {deleteIds.length > 0 && <TaskConfirmation
        title={deleteIds.length === 1 ? "Delete this task?" : `Delete ${deleteIds.length} tasks?`}
        description="The selected tasks and their subtasks will be removed. You can undo the deletion from this page."
        busy={busy} error={error} cancel={() => { setError(""); setDeleteIds([]); }} confirm={deleteTasks} />}
    </div>
  );
}

const emptyTitles = {
  all: "No active tasks", today: "No tasks due today", upcoming: "No upcoming tasks",
  overdue: "No overdue tasks", completed: "No completed tasks",
};
const emptyDescriptions = {
  all: "Create a task or choose another view to see past work.",
  today: "Tasks with today’s due date appear here until you complete them.",
  upcoming: "Tasks due after today will appear here.",
  overdue: "You’re caught up on tasks with past due dates and times.",
  completed: "Tasks appear here after you mark them complete.",
};

function BulkActions({ selected, categories, busy, apply, remove }: {
  selected: string[];
  categories: TaskCategory[];
  busy: boolean;
  apply: (operation: (repository: TaskRepository) => Promise<unknown>) => Promise<boolean>;
  remove: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const priority = String(data.get("priority") ?? "") as TaskPriority | "";
    const category = String(data.get("category") ?? "");
    if (!priority && !category) return;
    void apply((repository) => repository.patch(selected, {
      ...(priority ? { priority } : {}),
      ...(category ? { categoryId: category === "unassigned" ? undefined : category } : {}),
    }));
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-surface-blue p-2">
      <p className="px-1 text-sm font-semibold">{selected.length} selected</p>
      <button type="button" disabled={busy} className={cn(quietButton, "bg-card")}
        onClick={() => void apply((repository) => repository.patch(selected, { status: "completed" }))}>Mark completed</button>
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
        <fieldset disabled={busy} className="flex min-w-0 flex-wrap items-center gap-2">
          <select aria-label="Bulk priority" name="priority" className={cn(inputClass, "w-auto max-w-full text-sm")}>
            <option value="">Keep priority</option>
            {taskPriorities.map((priority) => <option key={priority} value={priority}>{priorityLabels[priority]}</option>)}
          </select>
          <select aria-label="Bulk category" name="category" className={cn(inputClass, "w-auto max-w-full text-sm")}>
            <CategoryOptions categories={categories} empty="Keep category" /><option value="unassigned">Unassign category</option>
          </select>
          <button type="submit" className={cn(quietButton, "bg-card")}>Apply changes</button>
        </fieldset>
      </form>
      <button type="button" disabled={busy} className={cn(quietButton, "bg-card text-red-700 dark:text-red-300")} onClick={remove}>Delete selected</button>
    </div>
  );
}
