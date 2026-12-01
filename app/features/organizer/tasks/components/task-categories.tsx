"use client";

import { useRef, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { DialogClose, DialogSurface, focus, inputClass, primaryButton, quietButton } from "@/app/components/organizer/shared/ui";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import type { TaskCategory } from "@/app/types/organizer";
import { cn } from "@/lib/utils";
import { TaskConfirmation } from "./task-confirmation";
import { errorText, field } from "./task-sheet";

export function TaskCategories({ categories, close }: { categories: TaskCategory[]; close: () => void }) {
  const { mutateTasks } = useOrganizer();
  const [editing, setEditing] = useState("");
  const [deleting, setDeleting] = useState<TaskCategory>();
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const category = categories.find(({ id }) => id === editing);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const data = new FormData(event.currentTarget);
    const form = event.currentTarget;
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      await mutateTasks((repository) => repository.saveCategory({
        name: String(data.get("name")), color: String(data.get("color")),
      }, category?.id));
      form.reset();
      setEditing("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "The category could not be saved. Try again.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function remove(item: TaskCategory) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setDeleteError("");
    try {
      await mutateTasks((repository) => repository.deleteCategory(item.id));
      if (editing === item.id) setEditing("");
      setDeleting(undefined);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "The category could not be deleted. Try again.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open, details) => {
      if (busy.current) details.cancel();
      else if (!open) close();
    }}>
      <DialogSurface className="font-sans">
        <div className="flex items-center justify-between border-b px-4 py-2 sm:px-5">
          <Dialog.Title className="text-lg font-semibold">Task categories</Dialog.Title>
          <DialogClose disabled={saving} />
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          <Dialog.Description className="text-sm text-muted-foreground">Create and manage categories you can assign to tasks.</Dialog.Description>
          {categories.length > 0 && <ul className="max-h-60 divide-y overflow-y-auto rounded-lg border">
            {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2 px-2 py-1">
                <span className="size-3 shrink-0 rounded-full border" style={{ backgroundColor: item.color }} aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words text-sm">{item.name}</span>
                <button type="button" aria-label={`Edit category ${item.name}`} className={quietButton} disabled={saving} onClick={() => {
                  setError(""); setEditing(item.id);
                }}>Edit</button>
                <button type="button" aria-label={`Delete category ${item.name}`} className={quietButton} disabled={saving} onClick={() => {
                  setDeleteError(""); setDeleting(item);
                }}>Delete</button>
              </li>
            ))}
          </ul>}
          <form key={category?.id ?? "new"} onSubmit={save} className="space-y-3 border-t pt-3">
            <h3 className="text-sm font-semibold">{category ? "Edit category" : "New category"}</h3>
            <fieldset disabled={saving} className="flex min-w-0 flex-wrap items-end gap-3">
              <label className={cn(field, "flex-1")}><span>Category name</span><input name="name" maxLength={60} required defaultValue={category?.name} className={inputClass} /></label>
              <label className={field}><span>Color</span><input name="color" type="color" defaultValue={category?.color ?? "#2563eb"} className={cn("block h-11 w-14 rounded-lg border bg-background p-1", focus)} /></label>
            </fieldset>
            {error && <p role="alert" className={errorText}>{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              {category && <button type="button" disabled={saving} className={quietButton} onClick={() => { setEditing(""); setError(""); }}>Cancel edit</button>}
              <button type="submit" disabled={saving} className={primaryButton}>{category ? "Save category" : "Create category"}</button>
            </div>
          </form>
        </div>
        {deleting && <TaskConfirmation
          title={`Delete ${deleting.name}?`}
          description="Tasks in this category will become unassigned."
          busy={saving} error={deleteError}
          cancel={() => setDeleting(undefined)} confirm={() => void remove(deleting)}
        />}
      </DialogSurface>
    </Dialog.Root>
  );
}
