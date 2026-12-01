import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, HardDrive, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const quietButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground ${focus}`;
export const iconButton = `${quietButton} size-11 shrink-0 p-0`;
export const primaryButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-3.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;
export const inputClass = `w-full min-w-0 rounded-lg border bg-background px-3 py-2.5 text-base text-foreground ${focus}`;
export const popoverClass = "w-72 max-w-[calc(100vw-2rem)] rounded-xl border bg-card p-3 text-foreground shadow-lg";
export const panelClass = "min-w-0 rounded-xl border bg-card";

export function PageHeading({ title, description, action }: {
  title: string; description?: string; action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, icon: Icon, action, children }: {
  title: string; icon: LucideIcon; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <section className={panelClass}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 border-b px-4 py-2 sm:px-5">
        <h2 className="flex min-h-11 items-center gap-2.5 text-base font-semibold">
          <Icon aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(quietButton, "px-2 text-primary dark:text-blue-300")}>
      {children}<ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
    </Link>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: {
  icon: LucideIcon; title: string; description: string; action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center px-5 py-6 text-center">
      <span className="grid size-10 place-items-center rounded-xl border bg-muted text-muted-foreground">
        <Icon aria-hidden="true" className="size-[18px]" />
      </span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingPanel() {
  return (
    <div role="status" className={cn(panelClass, "space-y-4 p-5")}>
      <span className="sr-only">Loading organizer data</span>
      <div aria-hidden="true" className="h-5 w-36 rounded bg-muted motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-20 rounded-lg border bg-muted motion-safe:animate-pulse" />
    </div>
  );
}

export function GuestStorageNotice() {
  return (
    <p className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
      <HardDrive aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      Guest data is saved in this browser. Clearing browser data may permanently remove it.
    </p>
  );
}

export function DialogSurface({ className, children, ...props }: Dialog.Popup.Props) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50" />
      <Dialog.Popup
        className={cn("fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card text-foreground shadow-xl outline-none", className)}
        {...props}
      >
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  );
}

export function DialogClose({ disabled }: { disabled?: boolean }) {
  return (
    <Dialog.Close aria-label="Close dialog" disabled={disabled} className={iconButton}>
      <X aria-hidden="true" className="size-5" />
    </Dialog.Close>
  );
}
