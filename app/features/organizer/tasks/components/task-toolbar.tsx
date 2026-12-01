"use client";

import { Filter, Search } from "lucide-react";
import { inputClass, quietButton } from "@/app/components/organizer/shared/ui";
import { taskPriorities, taskStatuses, type TaskCategory } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { priorityLabels, statusLabels, type TaskFilters, type TaskSort } from "../task-queries";
import { CategoryOptions, field } from "./task-sheet";

export const sortOptions: { value: TaskSort; label: string }[] = [
  { value: "due", label: "Due date" }, { value: "priority", label: "Priority" },
  { value: "created", label: "Newest created" }, { value: "updated", label: "Last updated" },
  { value: "title", label: "Alphabetical" }, { value: "manual", label: "Manual order" },
];

export function TaskToolbar({ filters, setFilters, sort, setSort, categories, tags, board, constrainedStatus, clear }: {
  filters: TaskFilters;
  setFilters: (filters: TaskFilters) => void;
  sort: TaskSort;
  setSort: (sort: TaskSort) => void;
  categories: TaskCategory[];
  tags: string[];
  board: boolean;
  constrainedStatus: boolean;
  clear: () => void;
}) {
  function update<K extends keyof TaskFilters>(key: K, value: TaskFilters[K]) {
    setFilters({ ...filters, [key]: value });
  }
  const count = Object.entries(filters).filter(([key, value]) => key !== "query" && value).length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-0 flex-1 basis-54">
          <span className="sr-only">Search tasks</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
          <input value={filters.query} onChange={(event) => update("query", event.target.value)} className={cn(inputClass, "pl-9")} placeholder="Search tasks…" />
        </label>
        <label className="flex max-w-full items-center gap-2 text-sm font-medium">
          <span className="shrink-0">Sort by</span>
          <select value={board ? "manual" : sort} disabled={board} onChange={(event) => setSort(event.target.value as TaskSort)} className={cn(inputClass, "w-auto min-w-0 disabled:opacity-75")}>
            {sortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {(count > 0 || filters.query) && <button type="button" className={quietButton} onClick={clear}>Clear filters</button>}
      </div>
      <details className="rounded-xl border bg-card px-3 sm:px-4">
        <summary className="min-h-11 cursor-pointer content-center rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">
          <Filter aria-hidden="true" className="mx-1.5 inline-block size-4" /> Filters {count > 0 && <span className="font-normal text-muted-foreground">({count})</span>}
        </summary>
        <div className="grid gap-3 pt-1 pb-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className={field}><span>Status</span><select value={filters.status} disabled={constrainedStatus} onChange={(event) => update("status", event.target.value)} className={cn(inputClass, "disabled:opacity-60")}>
            <option value="">Any available status</option>{taskStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
          </select></label>
          <label className={field}><span>Priority</span><select value={filters.priority} onChange={(event) => update("priority", event.target.value)} className={inputClass}>
            <option value="">Any priority</option>{taskPriorities.map((priority) => <option key={priority} value={priority}>{priorityLabels[priority]}</option>)}
          </select></label>
          <label className={field}><span>Category</span><select value={filters.category} onChange={(event) => update("category", event.target.value)} className={inputClass}>
            <CategoryOptions categories={categories} empty="Any category" /><option value="unassigned">Unassigned</option>
          </select></label>
          <label className={field}><span>Tag</span><select value={filters.tag} onChange={(event) => update("tag", event.target.value)} className={inputClass}>
            <option value="">Any tag</option>{tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
          </select></label>
          <label className={field}><span>Due from</span><input type="date" value={filters.dueFrom} max={filters.dueTo || undefined} disabled={filters.noDueDate} onChange={(event) => update("dueFrom", event.target.value)} className={cn(inputClass, "disabled:opacity-60")} /></label>
          <label className={field}><span>Due through</span><input type="date" value={filters.dueTo} min={filters.dueFrom || undefined} disabled={filters.noDueDate} onChange={(event) => update("dueTo", event.target.value)} className={cn(inputClass, "disabled:opacity-60")} /></label>
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" checked={filters.noDueDate} className="size-4 accent-primary"
              onChange={(event) => setFilters({ ...filters, noDueDate: event.target.checked, dueFrom: "", dueTo: "" })} />
            No due date
          </label>
        </div>
      </details>
    </div>
  );
}
