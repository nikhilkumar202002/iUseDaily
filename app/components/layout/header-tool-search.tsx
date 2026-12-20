"use client";

import { useId, useRef, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { tools } from "@/app/config/tools";
import { findTools } from "@/app/lib/tool-search";
import { PublicLink } from "./public-link";

const featured = tools.filter(({ featured }) => featured);
const resultLimit = 6;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function HeaderToolSearch({ className }: { className: string }) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogId = useId();
  const headingId = useId();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const matches = searching ? findTools(query, "all") : featured;
  const visibleMatches = matches.slice(0, resultLimit);

  function openSearch() {
    setQuery("");
    dialogRef.current?.showModal();
    inputRef.current?.focus();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Search tools"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={openSearch}
        className={`${className} xl:w-auto xl:gap-2 xl:px-3`}
      >
        <Search aria-hidden="true" className="size-4" />
        <span className="hidden text-sm font-medium xl:inline">Search tools</span>
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-labelledby={headingId}
        onClose={(event) => {
          if (event.currentTarget.open) return;
          setQuery("");
          triggerRef.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          dialogRef.current?.close();
        }}
        className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-2xl border border-border bg-card text-foreground shadow-xl backdrop:bg-black/55"
      >
        <div className="p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 id={headingId} className="pl-1 text-base font-semibold">Search all tools</h2>
            <button
              type="button"
              aria-label="Close tool search"
              onClick={() => dialogRef.current?.close()}
              className={`grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted ${focus}`}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <form action="/tools" role="search" aria-label="Search all tools" className="flex items-center gap-2 rounded-xl border px-2 py-1.5 focus-within:ring-2 focus-within:ring-primary/35">
            <Search aria-hidden="true" className="ml-1 size-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              name="q"
              type="search"
              aria-label="Search by tool name or task"
              autoComplete="off"
              maxLength={120}
              placeholder="Search by name or task"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            <button type="submit" className={`min-h-10 shrink-0 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 ${focus}`}>
              Search
            </button>
          </form>

          <p role="status" className="mt-3 px-1 text-xs font-medium text-muted-foreground">
            {searching
              ? matches.length > resultLimit
                ? `Showing ${resultLimit} of ${matches.length} matching tools`
                : matches.length === 1 ? "1 matching tool" : `${matches.length || "No"} matching tools`
              : "Featured tools"}
          </p>
          {matches.length > 0 && (
            <ul aria-label={searching ? "Matching tools" : "Featured tools"} className="mt-1">
              {visibleMatches.map(({ id, href, name, cardSummary, icon: Icon }) => (
                <li key={id}>
                  <PublicLink
                    href={href}
                    prefetch={false}
                    onNavigate={() => dialogRef.current?.close()}
                    className={`group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted ${focus}`}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-blue text-primary-text">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{name}</span>
                      <span className="block text-xs text-muted-foreground">{cardSummary}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-primary-text" />
                  </PublicLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  );
}
