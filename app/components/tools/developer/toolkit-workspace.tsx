"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { Clock, Command, ExternalLink, Menu, Search, Star, X } from "lucide-react";
import { developerGroups, developerPath, developerTools, type DeveloperTool } from "@/app/config/developer-tools";
import { developerComponents } from "./components";
import { useDeveloperPrefs } from "./prefs";
import { ToolFrame, focusRing, smallButton } from "./ui";
import { selectAnalyticsTool } from "@/src/lib/analytics";
import { useToolSearch } from "@/src/lib/use-tool-analytics";

const defaultTool = "json-formatter";
const byId = new Map(developerTools.map((tool) => [tool.id, tool]));

function recordToolSelection({ id, name, slug }: DeveloperTool) {
  selectAnalyticsTool({ id, name, category: "Developer", href: developerPath(slug) });
}

function matches(tool: DeveloperTool, query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = `${tool.name} ${tool.group} ${tool.keywords} ${tool.description}`.toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

/** Ranks name matches above keyword/description matches. */
function search(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return developerTools;
  return developerTools.filter((tool) => matches(tool, q))
    .sort((a, b) => Number(!a.name.toLowerCase().includes(q)) - Number(!b.name.toLowerCase().includes(q)));
}

function ToolButton({ tool, active, favourite, onSelect }: { tool: DeveloperTool; active: boolean; favourite: boolean; onSelect: (id: string) => void }) {
  const Icon = tool.icon;
  return (
    <button type="button" onClick={() => onSelect(tool.id)} aria-current={active ? "page" : undefined}
      className={`flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-sm ${focusRing} ${active ? "bg-[#EEF2FF] font-semibold text-[#4338CA] dark:bg-[#1B1C3A] dark:text-[#A5B4FC]" : "text-foreground hover:bg-muted"}`}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{tool.name}</span>
      {favourite && <Star aria-label="Favourite" className="size-3 shrink-0 fill-amber-400 text-amber-500" />}
    </button>
  );
}

function CommandPalette({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const results = useMemo(() => search(query), [query]);
  useToolSearch(open ? query.trim() : "", results.length);
  const index = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    input.current?.focus();
    return () => previous?.focus?.();
  }, [open]);
  if (!open) return null;

  const choose = (id: string) => { onSelect(id); setQuery(""); setActive(0); onClose(); };
  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((index + 1) % Math.max(results.length, 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((index - 1 + results.length) % Math.max(results.length, 1)); }
    else if (event.key === "Enter" && results[index]) { event.preventDefault(); choose(results[index].id); }
    else if (event.key === "Escape") { event.preventDefault(); onClose(); }
    else if (event.key === "Tab") event.preventDefault();
  };

  return (
    <div className="fixed inset-0 z-[80] grid items-start justify-items-center bg-black/40 p-4 pt-[12vh]" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Find a developer tool" className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search aria-hidden="true" className="size-4 text-muted-foreground" />
          <input ref={input} role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={results[index] ? `${listId}-${results[index].id}` : undefined}
            aria-label="Search developer tools" value={query} onChange={(event) => { setQuery(event.target.value); setActive(0); }} onKeyDown={onKeyDown}
            placeholder="Search tools…" className="min-h-12 flex-1 bg-transparent text-sm outline-none" />
          <kbd className="rounded border border-border px-1.5 text-xs text-muted-foreground">Esc</kbd>
        </div>
        <ul id={listId} role="listbox" aria-label="Developer tools" className="max-h-[50vh] overflow-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No tool matches “{query}”.</li>}
          {results.map((tool, i) => {
            const Icon = tool.icon;
            return (
              <li key={tool.id} id={`${listId}-${tool.id}`} role="option" aria-selected={i === index} onMouseMove={() => setActive(i)} onClick={() => choose(tool.id)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === index ? "bg-muted" : ""}`}>
                <Icon aria-hidden="true" className="size-4 shrink-0 text-[#6366F1]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{tool.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{tool.group}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function DeveloperToolkit() {
  const [selected, setSelected] = useState(defaultTool);
  const [query, setQuery] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const { prefs, toggleFavourite, recordVisit, clearRecent } = useDeveloperPrefs();
  const tool = byId.get(selected) ?? byId.get(defaultTool)!;
  const Component = developerComponents[tool.id];
  const results = useMemo(() => search(query), [query]);
  useToolSearch(query.trim(), results.length);

  // Only the tool id is kept in the address (#json-formatter); inputs never are.
  const select = useCallback((id: string) => {
    const next = byId.get(id);
    if (!next) return;
    recordToolSelection(next);
    setSelected(id);
    setNavOpen(false);
    recordVisit(id);
    history.replaceState(null, "", `#${id}`);
    document.getElementById("toolkit-main")?.focus({ preventScroll: true });
  }, [recordVisit]);

  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const next = byId.get(id);
      recordToolSelection(next ?? byId.get(defaultTool)!);
      if (next) { setSelected(id); recordVisit(id); }
    };
    const timer = setTimeout(fromHash, 0);
    window.addEventListener("hashchange", fromHash);
    return () => { clearTimeout(timer); window.removeEventListener("hashchange", fromHash); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const favourites = prefs.favourites.map((id) => byId.get(id)).filter((entry) => entry !== undefined);
  const recent = prefs.recent.map((id) => byId.get(id)).filter((entry): entry is DeveloperTool => entry !== undefined && entry.id !== selected);
  const favourite = prefs.favourites.includes(tool.id);
  const Icon = tool.icon;

  const nav = (
    <nav aria-label="Developer tools" className="grid content-start gap-4">
      <label className="relative block">
        <span className="sr-only">Filter tools</span>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter tools" maxLength={60}
          className={`min-h-10 w-full rounded-xl border border-border bg-background pr-3 pl-8 text-sm ${focusRing}`} />
      </label>
      {query.trim() ? (
        <div className="grid gap-0.5">
          <p role="status" className="px-2 text-xs text-muted-foreground">{results.length} result{results.length === 1 ? "" : "s"}</p>
          {results.map((entry) => <ToolButton key={entry.id} tool={entry} active={entry.id === tool.id} favourite={prefs.favourites.includes(entry.id)} onSelect={select} />)}
        </div>
      ) : (
        <>
          {favourites.length > 0 && (
            <section className="grid gap-0.5" aria-label="Favourites">
              <h2 className="flex items-center gap-1.5 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase"><Star aria-hidden="true" className="size-3" />Favourites</h2>
              {favourites.map((entry) => <ToolButton key={entry.id} tool={entry} active={entry.id === tool.id} favourite onSelect={select} />)}
            </section>
          )}
          {recent.length > 0 && (
            <section className="grid gap-0.5" aria-label="Recently used">
              <div className="flex items-center justify-between px-2">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase"><Clock aria-hidden="true" className="size-3" />Recent</h2>
                <button type="button" onClick={clearRecent} className={`rounded text-xs text-muted-foreground hover:text-foreground ${focusRing}`}>Clear</button>
              </div>
              {recent.slice(0, 5).map((entry) => <ToolButton key={entry.id} tool={entry} active={false} favourite={prefs.favourites.includes(entry.id)} onSelect={select} />)}
            </section>
          )}
          {developerGroups.map((group) => (
            <section key={group} className="grid gap-0.5" aria-label={group}>
              <h2 className="px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{group}</h2>
              {developerTools.filter((entry) => entry.group === group).map((entry) => (
                <ToolButton key={entry.id} tool={entry} active={entry.id === tool.id} favourite={prefs.favourites.includes(entry.id)} onSelect={select} />
              ))}
            </section>
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="flex flex-wrap items-center gap-2 lg:hidden">
        <button type="button" className={smallButton} aria-expanded={navOpen} aria-controls="toolkit-nav-mobile" onClick={() => setNavOpen(!navOpen)}>
          {navOpen ? <X aria-hidden="true" className="size-3.5" /> : <Menu aria-hidden="true" className="size-3.5" />}Browse tools
        </button>
        <button type="button" className={smallButton} onClick={() => setPaletteOpen(true)}><Command aria-hidden="true" className="size-3.5" />Search</button>
      </div>
      {navOpen && <div id="toolkit-nav-mobile" className="rounded-2xl border border-border bg-card p-3 lg:hidden">{nav}</div>}
      <aside className="sticky top-20 hidden max-h-[calc(100vh-6rem)] overflow-auto pr-1 lg:block">
        <button type="button" onClick={() => setPaletteOpen(true)}
          className={`mb-4 flex min-h-10 w-full items-center gap-2 rounded-xl border border-border px-3 text-sm text-muted-foreground hover:bg-muted ${focusRing}`}>
          <Command aria-hidden="true" className="size-4" />Quick find<kbd className="ml-auto rounded border border-border px-1.5 text-xs">Ctrl/⌘ K</kbd>
        </button>
        {nav}
      </aside>

      <section id="toolkit-main" tabIndex={-1} aria-labelledby="toolkit-tool-name" className="min-w-0 outline-none">
        <div className="mb-4 flex flex-wrap items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#EEF2FF] text-[#4338CA] dark:bg-[#1B1C3A] dark:text-[#A5B4FC]"><Icon aria-hidden="true" className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 id="toolkit-tool-name" className="text-xl font-semibold">{tool.name}</h2>
            <p className="text-sm text-muted-foreground">{tool.description}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={smallButton} aria-pressed={favourite} onClick={() => toggleFavourite(tool.id)}>
              <Star aria-hidden="true" className={`size-3.5 ${favourite ? "fill-amber-400 text-amber-500" : ""}`} />{favourite ? "Favourite" : "Add to favourites"}
            </button>
            <Link href={developerPath(tool.slug)} prefetch={false} className={smallButton}><ExternalLink aria-hidden="true" className="size-3.5" />Full page &amp; guide</Link>
          </div>
        </div>
        <ToolFrame key={tool.id} name={tool.name}>
          <Component />
        </ToolFrame>
      </section>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onSelect={select} />
    </div>
  );
}
