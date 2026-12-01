"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { Popover } from "@base-ui/react/popover";
import {
  Bell, ChevronDown, Menu, PanelLeftClose, PanelLeftOpen, Plus, UserRound, X, type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "@/app/components/layout/header";
import {
  activeNavigation, assistantItem, organizerNavigation, settingsLink, toolsLink,
} from "@/app/config/organizer-navigation";
import { getDashboardData } from "@/app/features/organizer/dashboard-data";
import { OrganizerProvider, useOrganizer } from "@/app/features/organizer/organizer-provider";
import { organizerWorkspaceHref } from "@/app/config/release";
import { displayDate } from "@/app/lib/organizer/dates";
import { cn } from "@/lib/utils";
import { CreateDialog, QuickActionList } from "../shared/quick-create";
import { focus, GuestStorageNotice, iconButton, popoverClass, primaryButton, quietButton } from "../shared/ui";
import { CommandPalette } from "./command-palette";

export function OrganizerShell({ children }: { children: React.ReactNode }) {
  return <OrganizerProvider>
    <Suspense fallback={<main className="mx-auto w-full max-w-[90rem] p-6" aria-busy="true">Loading organizer…</main>}>
      <Workspace>{children}</Workspace>
    </Suspense>
  </OrganizerProvider>;
}

function Workspace({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = activeNavigation(pathname);
  const [collapsed, setCollapsed] = useState(false);
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="flex min-h-dvh flex-1 bg-muted/65 font-sans dark:bg-background">
      <a href="#organizer-content" className={cn(primaryButton, "fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0")}>
        Skip to content
      </a>
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto border-r bg-card p-3 lg:flex",
          collapsed ? "w-[4.5rem]" : "w-58",
        )}
      >
        <div className={cn("mb-4 flex items-center justify-between gap-1", collapsed && "flex-col")}>
          <Brand collapsed={collapsed} />
          <button
            type="button"
            aria-controls="organizer-sidebar-links"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed(!collapsed)}
            className={cn(iconButton, "text-muted-foreground")}
          >
            <CollapseIcon aria-hidden="true" className="size-[18px]" />
          </button>
        </div>
        <SidebarNavigation id="organizer-sidebar-links" activeHref={active?.href} collapsed={collapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-1 border-b bg-card px-2 sm:gap-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <MobileNavigation key={pathname} activeHref={active?.href} />
            <span className="hidden shrink-0 text-sm text-muted-foreground sm:inline">Organizer</span>
            <span aria-hidden="true" className="hidden text-sm text-muted-foreground sm:inline">/</span>
            <span className="truncate text-sm font-semibold">{active?.label ?? "Organizer"}</span>
          </div>
          <div className="flex shrink-0 items-center sm:gap-1">
            <CommandPalette />
            <QuickCreateMenu />
            <Notifications />
            <ThemeToggle className="h-11 w-11 shrink-0 rounded-lg! border-0! bg-transparent!" />
            <GuestMenu />
          </div>
        </header>
        <main id="organizer-content" tabIndex={-1} className="mx-auto w-full max-w-[90rem] flex-1 px-4 pt-6 pb-8 outline-none sm:px-7 sm:pt-8 xl:px-9">
          {children}
          <div className="mt-8 border-t pt-4"><GuestStorageNotice /></div>
        </main>
      </div>
      <CreateDialog />
    </div>
  );
}

function Brand({ collapsed = false, onClick }: { collapsed?: boolean; onClick?: () => void }) {
  return (
    <Link href={organizerWorkspaceHref} aria-label="iUseDaily organizer" onClick={onClick} className={cn("flex min-h-11 items-center gap-2 rounded-lg px-1", focus)}>
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#2563eb] text-base font-black text-white">i</span>
      {!collapsed && <span className="text-lg font-semibold tracking-tight">iUse<span className="text-primary dark:text-blue-300">Daily</span></span>}
    </Link>
  );
}

function SidebarNavigation({ id, activeHref, collapsed, onNavigate }: {
  id?: string; activeHref?: string; collapsed?: boolean; onNavigate?: () => void;
}) {
  function navItem({ href, label, icon: Icon }: { href: string; label: string; icon: LucideIcon }) {
    const active = href === activeHref;
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          title={collapsed ? label : undefined}
          onClick={onNavigate}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium",
            active ? "bg-surface-blue text-primary dark:text-blue-300" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            collapsed && "justify-center px-0",
            focus,
          )}
        >
          <Icon aria-hidden="true" className="size-[18px] shrink-0" />
          <span className={cn(collapsed && "sr-only")}>{label}</span>
        </Link>
      </li>
    );
  }

  return (
    <nav id={id} aria-label="Organizer navigation">
      <ul className="space-y-0.5">{organizerNavigation.map(navItem)}</ul>
      <ul className="mt-4 space-y-0.5 border-t pt-3">
        {navItem(toolsLink)}
        <li className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground", collapsed && "justify-center px-0")} title={collapsed ? "AI Assistant · Coming soon" : undefined}>
          <assistantItem.icon aria-hidden="true" className="size-[18px] shrink-0" />
          <span className={cn(collapsed && "sr-only")}>{assistantItem.label}<span className="block text-xs">Coming soon</span></span>
        </li>
        {navItem(settingsLink)}
      </ul>
    </nav>
  );
}

function MobileNavigation({ activeHref }: { activeHref?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    function closeOnDesktop() {
      if (desktop.matches) setOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="Open organizer navigation" className={cn(iconButton, "lg:hidden")}>
        <Menu aria-hidden="true" className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup className="fixed inset-y-0 left-0 z-40 w-72 max-w-[calc(100%-2rem)] overflow-y-auto border-r bg-card p-3 font-sans shadow-xl outline-none">
          <Dialog.Title className="sr-only">Organizer navigation</Dialog.Title>
          <div className="mb-4 flex items-center justify-between">
            <Brand onClick={() => setOpen(false)} />
            <Dialog.Close aria-label="Close organizer navigation" className={iconButton}>
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <SidebarNavigation activeHref={activeHref} onNavigate={() => setOpen(false)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function QuickCreateMenu() {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label="Quick create" className={cn(primaryButton, "min-w-11 px-2 sm:px-3")}>
        <Plus aria-hidden="true" className="size-[18px] shrink-0" />
        <span className="hidden sm:inline">Quick Create</span>
        <ChevronDown aria-hidden="true" className="hidden size-3.5 lg:block" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} className="z-40 font-sans">
          <Popover.Popup className={popoverClass}>
            <Popover.Title className="px-3 pt-1 pb-2 text-sm font-semibold">Quick Create</Popover.Title>
            <QuickActionList compact onSelect={() => setOpen(false)} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Notifications() {
  const { state, now } = useOrganizer();
  const reminders = state.status === "ready" && now ? getDashboardData(state.records, now).reminders : [];

  return (
    <Popover.Root>
      <Popover.Trigger aria-label="Notifications" className={iconButton}>
        <Bell aria-hidden="true" className="size-[18px]" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} className="z-40 font-sans">
          <Popover.Popup className={cn(popoverClass, "space-y-2 p-4")}>
            <Popover.Title className="text-sm font-semibold">Notifications</Popover.Title>
            {state.status === "loading" && <p className="text-sm text-muted-foreground">Loading reminders…</p>}
            {state.status === "error" && <p className="text-sm text-muted-foreground">Browser storage is unavailable.</p>}
            {state.status === "ready" && (reminders.length ? (
              <ul className="space-y-2 text-sm">
                {reminders.map(({ reminder, date }) => (
                  <li key={reminder.id} className="break-words">
                    {reminder.title}
                    <time dateTime={date.toISOString()} className="block text-xs text-muted-foreground">
                      {displayDate(date, { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">No upcoming reminders.</p>)}
            <p className="text-xs text-muted-foreground">Browser notifications are coming soon.</p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function GuestMenu() {
  return (
    <Popover.Root>
      <Popover.Trigger aria-label="Guest menu" className={iconButton}>
        <span className="grid size-8 place-items-center rounded-full border bg-surface-blue text-primary dark:text-blue-300">
          <UserRound aria-hidden="true" className="size-4" />
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} className="z-40 font-sans">
          <Popover.Popup className={cn(popoverClass, "space-y-3 p-4")}>
            <Popover.Title className="text-sm font-semibold">Guest workspace</Popover.Title>
            <GuestStorageNotice />
            <Popover.Close render={<Link href={settingsLink.href} />} nativeButton={false} className={cn(quietButton, "w-full justify-start border")}>
              Workspace settings
            </Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
