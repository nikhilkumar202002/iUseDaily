"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { Popover } from "@base-ui/react/popover";
import { ArrowDown, ArrowUp, CalendarDays, GripVertical, MoreHorizontal, Repeat2 } from "lucide-react";
import { focus, iconButton, inputClass, popoverClass, quietButton } from "@/app/components/organizer/shared/ui";
import { displayDate, instant } from "@/app/lib/organizer/dates";
import { taskPriorities, taskStatuses, type Subtask, type Task, type TaskCategory, type TaskStatus } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { displayDueDate, displayDueTime, isOverdue } from "../task-date";
import { boardStatuses, priorityLabels, statusLabels } from "../task-queries";
import type { TaskRepository } from "../task-repository";
import { field } from "./task-sheet";

type TaskOperation = (repository: TaskRepository) => Promise<unknown>;
type TaskCommand = (operation: TaskOperation, message?: string) => Promise<boolean>;

interface TaskActions {
  busy: boolean;
  selected: ReadonlySet<string>;
  select: (id: string, selected: boolean) => void;
  open: (id: string) => void;
  run: TaskCommand;
  remove: (ids: string[]) => void;
}

const priorities = {
  none: "border bg-muted text-muted-foreground",
  low: "border bg-muted text-foreground",
  medium: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  high: "bg-orange-50 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
  urgent: "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200",
};

interface TaskItemProps {
  task: Task;
  category?: TaskCategory;
  progress?: { completed: number; total: number };
  now: Date;
  actions: TaskActions;
  previous?: string;
  next?: string;
  dragHandle?: React.ReactNode;
  onCardDragOver?: (event: DragEvent<HTMLLIElement>) => void;
  onCardDrop?: (event: DragEvent<HTMLLIElement>) => void;
}

function TaskItem({ task, category, progress, now, actions, previous, next, dragHandle, onCardDragOver, onCardDrop }: TaskItemProps) {
  const complete = task.status === "completed";
  const due = displayDueDate(task.dueDate);
  const dueTime = displayDueTime(task.dueTime);
  const completedDate = displayDate(instant(task.completedAt));

  return (
    <li onDragOver={onCardDragOver} onDrop={onCardDrop} className={cn(
      "flex min-w-0 items-start gap-0.5 px-2 py-1.5 sm:gap-1",
      dragHandle && "rounded-lg border bg-card",
    )}>
      {dragHandle}
      <label className="grid h-11 w-8 shrink-0 cursor-pointer place-items-center sm:w-10" title="Select task">
        <input type="checkbox" checked={actions.selected.has(task.id)} disabled={actions.busy}
          onChange={(event) => actions.select(task.id, event.target.checked)} aria-label={`Select ${task.title}`}
          className={cn("size-4 accent-primary", focus)} />
      </label>
      <label className="grid h-11 w-8 shrink-0 cursor-pointer place-items-center sm:w-10" title={complete ? "Reopen task" : "Complete task"}>
        <input type="checkbox" checked={complete} disabled={actions.busy}
          onChange={(event) => {
            const checked = event.currentTarget.checked;
            void actions.run((repo) => repo.setCompleted(task.id, checked), checked ? "Task completed." : "Task reopened.");
          }}
          aria-label={complete ? `Reopen ${task.title}` : `Mark ${task.title} as completed`}
          className={cn("size-5 accent-[#2563eb]", focus)} />
      </label>
      <div className="min-w-0 flex-1 pt-0.5 pb-2">
        <button type="button" onClick={() => actions.open(task.id)} className={cn(
          "min-h-9 max-w-full cursor-pointer break-words rounded-sm text-left text-sm font-semibold hover:underline",
          complete && "text-muted-foreground line-through", focus,
        )}>{task.title}</button>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className={cn("rounded px-1.5 py-0.5 font-medium", priorities[task.priority])}>
            {task.priority === "none" ? "No priority" : `${priorityLabels[task.priority]} priority`}
          </span>
          <span>{statusLabels[task.status]}</span>
          {due && <span className={cn("flex items-center gap-1", isOverdue(task, now) && "font-medium text-red-700 dark:text-red-300")}>
            <CalendarDays aria-hidden="true" className="size-3.5 shrink-0" />
            <time dateTime={task.dueDate}>{due}</time>{dueTime && <span>{dueTime}</span>}
          </span>}
          {!due && <span>No due date</span>}
          {complete && completedDate && <span>Completed <time dateTime={task.completedAt}>{completedDate}</time></span>}
          {category && <span className="inline-flex min-w-0 items-center gap-1 break-words">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full border" style={{ backgroundColor: category.color }} />
            <span className="min-w-0 break-words">{category.name}</span>
          </span>}
          {progress && <span>{progress.completed}/{progress.total} subtasks</span>}
          {task.recurrence && <span className="flex items-center gap-1"><Repeat2 aria-hidden="true" className="size-3.5" /> Repeats</span>}
        </div>
      </div>
      <TaskMenu task={task} actions={actions} previous={previous} next={next} />
    </li>
  );
}

function TaskMenu({ task, actions, previous, next }: { task: Task; actions: TaskActions; previous?: string; next?: string }) {
  const [open, setOpen] = useState(false);
  const { busy, run } = actions;
  const complete = async (operation: TaskOperation, message: string) => {
    if (await run(operation, message)) setOpen(false);
  };

  function saveDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dueDate = String(new FormData(event.currentTarget).get("dueDate") ?? "") || undefined;
    void complete((repo) => repo.patch([task.id], { dueDate }), "Due date updated.");
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={iconButton} aria-label={`More actions for ${task.title}`} disabled={busy && !open}>
        <MoreHorizontal aria-hidden="true" className="size-5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={6} className="z-40 font-sans">
          <Popover.Popup className={cn(popoverClass, "max-h-[var(--available-height)] space-y-3 overflow-y-auto p-3")}>
            <Popover.Title className="break-words text-sm font-semibold">Task actions</Popover.Title>
            <fieldset disabled={busy} className="space-y-3">
              <label className={field}><span>Status</span><select value={task.status}
                onChange={(event) => {
                  const status = event.target.value as TaskStatus;
                  void complete((repo) => repo.patch([task.id], { status }), "Status updated.");
                }} className={inputClass}>
                {taskStatuses.map((status) => <option value={status} key={status}>{statusLabels[status]}</option>)}
              </select></label>
              <label className={field}><span>Priority</span><select value={task.priority}
                onChange={(event) => {
                  const priority = event.target.value as Task["priority"];
                  void complete((repo) => repo.patch([task.id], { priority }), "Priority updated.");
                }} className={inputClass}>
                {taskPriorities.map((priority) => <option value={priority} key={priority}>{priorityLabels[priority]}</option>)}
              </select></label>
              <form onSubmit={saveDate} className="space-y-1">
                <label className={field}><span>Quick due date</span><input key={task.dueDate ?? ""} type="date" name="dueDate" defaultValue={task.dueDate} className={inputClass} /></label>
                <div className="flex flex-wrap gap-1">
                  <button type="submit" className={quietButton}>Save date</button>
                  {task.dueDate && <button type="button" className={quietButton}
                    onClick={() => void complete((repo) => repo.patch([task.id], { dueDate: undefined }), "Due date removed.")}>Remove date</button>}
                </div>
              </form>
              {(previous || next) && <div className="flex flex-wrap border-t pt-1">
                {previous && <button type="button" className={quietButton}
                  onClick={() => void complete((repo) => repo.move(task.id, task.status, previous), "Task moved earlier.")}>
                  <ArrowUp aria-hidden="true" className="size-4" /> Earlier
                </button>}
                {next && <button type="button" className={quietButton}
                  onClick={() => void complete((repo) => repo.move(task.id, task.status, next, "after"), "Task moved later.")}>
                  <ArrowDown aria-hidden="true" className="size-4" /> Later
                </button>}
              </div>}
              <div className="flex flex-wrap border-t pt-1">
                <button type="button" className={quietButton} onClick={() => void complete((repo) => repo.duplicate(task.id), "Task duplicated.")}>Duplicate</button>
                <button type="button" className={cn(quietButton, "text-red-700 dark:text-red-300")} onClick={() => { setOpen(false); actions.remove([task.id]); }}>Delete</button>
              </div>
            </fieldset>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface TaskItemsProps {
  tasks: Task[];
  categories: TaskCategory[];
  subtasks: Subtask[];
  now: Date;
  actions: TaskActions;
}

function taskMetadata(categories: TaskCategory[], subtasks: Subtask[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const progress = new Map<string, { completed: number; total: number }>();
  for (const { taskId, completed } of subtasks) {
    const current = progress.get(taskId) ?? { completed: 0, total: 0 };
    current.total++;
    if (completed) current.completed++;
    progress.set(taskId, current);
  }
  return { byId, progress };
}

export function TaskRows({ tasks, categories, subtasks, now, actions, manual }: TaskItemsProps & { manual: boolean }) {
  const meta = taskMetadata(categories, subtasks);
  return (
    <ul aria-label="Tasks" className="divide-y rounded-xl border bg-card">
      {tasks.map((task, index) => (
        <TaskItem key={task.id} task={task} now={now} actions={actions}
          category={meta.byId.get(task.categoryId ?? "")} progress={meta.progress.get(task.id)}
          previous={manual ? tasks[index - 1]?.id : undefined}
          next={manual ? tasks[index + 1]?.id : undefined}
        />
      ))}
    </ul>
  );
}

export function TaskBoard({ tasks, categories, subtasks, now, actions }: TaskItemsProps) {
  const meta = taskMetadata(categories, subtasks);
  const dragging = useRef<string | null>(null);
  const [activeColumn, setActiveColumn] = useState<TaskStatus | null>(null);

  function allowDrop(event: DragEvent, status: TaskStatus) {
    if (!dragging.current || actions.busy) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setActiveColumn(status);
  }

  function drop(event: DragEvent, status: TaskStatus, target?: string) {
    const id = dragging.current;
    if (!id || actions.busy) return;
    event.preventDefault();
    event.stopPropagation();
    dragging.current = null;
    setActiveColumn(null);
    if (target === id) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const placement = target && event.clientY > rect.top + rect.height / 2 ? "after" : "before";
    void actions.run((repo) => repo.move(id, status, target, placement), `Task moved to ${statusLabels[status]}.`);
  }

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">Drag cards on desktop or use Task actions to move and reorder them.</p>
      <div className="grid gap-3 xl:grid-cols-3">
        {boardStatuses.map((status) => {
          const column = tasks.filter((task) => task.status === status);
          return (
            <section
              key={status} aria-label={statusLabels[status]}
              onDragOver={(event) => allowDrop(event, status)} onDrop={(event) => drop(event, status)}
              className={cn("min-w-0 rounded-xl border bg-muted/70 p-2", activeColumn === status && "border-primary bg-surface-blue")}
            >
              <h2 className="flex items-center gap-2 px-2 py-2 text-sm font-semibold">
                {statusLabels[status]} <span className="text-xs font-normal text-muted-foreground">{column.length}</span>
              </h2>
              {column.length === 0 && <p className="px-2 py-4 text-sm text-muted-foreground">No tasks in this column</p>}
              <ul className="space-y-2">
                {column.map((task, index) => (
                  <TaskItem key={task.id} task={task} now={now} actions={actions}
                    category={meta.byId.get(task.categoryId ?? "")} progress={meta.progress.get(task.id)}
                    previous={column[index - 1]?.id} next={column[index + 1]?.id}
                    onCardDragOver={(event) => allowDrop(event, status)} onCardDrop={(event) => drop(event, status, task.id)}
                    dragHandle={<span draggable={!actions.busy} aria-hidden="true" title="Drag to move task"
                      onDragStart={(event) => {
                        dragging.current = task.id;
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("application/x-iusedaily-task", "move");
                      }} onDragEnd={() => { dragging.current = null; setActiveColumn(null); }}
                      className="hidden h-11 shrink-0 cursor-grab items-center text-muted-foreground sm:flex">
                      <GripVertical className="size-4" />
                    </span>}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
