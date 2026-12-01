"use client";

import { useRef } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { quietButton } from "@/app/components/organizer/shared/ui";
import { cn } from "@/lib/utils";
import { errorText } from "./task-sheet";

export function TaskConfirmation({ title, description, busy, error, cancel, confirm }: {
  title: string; description: string; busy: boolean; error: string; cancel: () => void; confirm: () => void;
}) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root open onOpenChange={(open, details) => {
      if (busy) details.cancel();
      else if (!open) cancel();
    }}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-60 bg-black/50" />
        <AlertDialog.Popup initialFocus={cancelButton} className="fixed top-1/2 left-1/2 z-60 w-[calc(100%-2rem)] max-w-sm -translate-1/2 rounded-xl border bg-card p-5 font-sans shadow-xl outline-none">
          <AlertDialog.Title className="text-lg font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-muted-foreground">{description}</AlertDialog.Description>
          {error && <p role="alert" className={cn(errorText, "mt-3")}>{error}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <AlertDialog.Close ref={cancelButton} disabled={busy} className={quietButton}>Cancel</AlertDialog.Close>
            <button type="button" disabled={busy} onClick={confirm} className={cn(quietButton, "bg-red-700 text-white hover:bg-red-800 hover:text-white disabled:opacity-60")}>{busy ? "Deleting…" : "Delete"}</button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
