"use client";

import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { cn } from "@/lib/utils";
import { panelClass, quietButton } from "./ui";

export function StorageError({ message }: { message: string }) {
  const { retry } = useOrganizer();
  return (
    <section className={cn(panelClass, "p-5")}>
      <div role="alert">
        <p className="font-semibold">Browser storage is unavailable</p>
        <p className="mt-1 text-sm text-muted-foreground">Check your browser’s storage settings and try again.</p>
        {message && <p className="mt-1 break-words text-sm text-muted-foreground">{message}</p>}
      </div>
      <button type="button" onClick={retry} className={cn(quietButton, "mt-3 border")}>Try again</button>
    </section>
  );
}
