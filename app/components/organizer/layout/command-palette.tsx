"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { CornerDownLeft, Search } from "lucide-react";
import { noteSearchProvider, searchOrganizer, searchProviders, taskSearchProvider, type SearchEntry } from "@/app/features/organizer/search";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { cn } from "@/lib/utils";
import { DialogClose, DialogSurface, focus } from "../shared/ui";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl K");
  const { createAction } = useOrganizer();

  useEffect(() => {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform);
    const initial = window.setTimeout(() => setShortcut(mac ? "⌘ K" : "Ctrl K"), 0);

    function handleKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
        event.key.toLowerCase() !== "k" ||
        (mac ? !event.metaKey || event.ctrlKey : !event.ctrlKey || event.metaKey)
      ) return;
      if (createAction || (!open && document.querySelector('[role="dialog"][aria-modal="true"]'))) return;
      event.preventDefault();
      if (!event.repeat) setOpen((current) => !current);
    }

    window.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("keydown", handleKey);
    };
  }, [createAction, open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label="Search workspace"
        aria-keyshortcuts="Meta+K Control+K"
        className={cn("flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg text-sm text-muted-foreground hover:bg-muted hover:text-foreground xl:min-w-55 xl:justify-start xl:border xl:px-3", focus)}
      >
        <Search aria-hidden="true" className="size-[18px] shrink-0" />
        <span className="hidden xl:inline">Search workspace</span>
        <kbd className="ml-auto hidden rounded border px-1.5 py-0.5 font-sans text-xs xl:inline">{shortcut}</kbd>
      </Dialog.Trigger>
      {open && <PaletteContent close={() => setOpen(false)} />}
    </Dialog.Root>
  );
}

function PaletteContent({ close }: { close: () => void }) {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<{ query: string; entries: SearchEntry[]; failed?: boolean }>();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { setCreateAction, state } = useOrganizer();

  const records = state.status === "ready" ? state.records : null;

  useEffect(() => {
    let current = true;
    const providers = records ? [...searchProviders, taskSearchProvider(records.tasks, records.taskCategories), noteSearchProvider(records)] : searchProviders;
    searchOrganizer(query, providers).then(
      (entries) => { if (current) setResponse({ query, entries }); },
      () => { if (current) setResponse({ query, entries: [], failed: true }); },
    );
    return () => { current = false; };
  }, [query, records]);

  const loaded = response?.query === query;
  const matches = loaded ? response.entries.filter((entry) => "href" in entry || state.status === "ready") : [];

  return (
    <DialogSurface initialFocus={input}>
      <Dialog.Title className="sr-only">Search workspace</Dialog.Title>
      <Dialog.Description className="sr-only">Find notes, tasks, organizer pages, Everyday Tools, and quick actions.</Dialog.Description>
      <Autocomplete.Root
        inline open
        autoHighlight
        value={query}
        onValueChange={(value, details) => {
          if (details.reason === "input-change" || details.reason === "input-clear") setQuery(value);
        }}
        filteredItems={matches}
        itemToStringValue={(entry: SearchEntry) => entry.label}
      >
        <div className="flex items-center gap-2 border-b px-3 py-2 sm:px-4">
          <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <Autocomplete.Input
            ref={input}
            aria-label="Search tools, pages, and actions"
            placeholder="Search tools, pages, and actions…"
            className="min-h-11 min-w-0 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground"
          />
          <DialogClose />
        </div>
        <Autocomplete.Empty className="px-5 py-6 text-sm text-muted-foreground empty:hidden">
          {!loaded ? "Searching…" : response.failed ? "Search is unavailable. Try again." : "No matching tools, pages, or actions."}
        </Autocomplete.Empty>
        <Autocomplete.List className="max-h-[min(55dvh,24rem)] overflow-y-auto overscroll-contain p-2 data-empty:p-0">
          {(entry: SearchEntry) => (
            <Autocomplete.Item
              key={entry.id}
              value={entry}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-surface-blue"
              onClick={() => {
                close();
                if ("href" in entry) router.push(entry.href);
                else setCreateAction(entry.action);
              }}
            >
              <entry.icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 break-words">
                <span className="block font-medium">{entry.label}</span>
                {entry.preview && <span className="block truncate text-xs text-muted-foreground">{entry.preview}</span>}
                {entry.detail && <span className="block truncate text-xs text-muted-foreground">{entry.detail}</span>}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{entry.group}</span>
            </Autocomplete.Item>
          )}
        </Autocomplete.List>
      </Autocomplete.Root>
      <p className="hidden items-center gap-2 border-t px-4 py-3 text-xs text-muted-foreground sm:flex">
        <CornerDownLeft aria-hidden="true" className="size-3.5" /> Use the arrow keys to navigate and Enter to open.
      </p>
    </DialogSurface>
  );
}
