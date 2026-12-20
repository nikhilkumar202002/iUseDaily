"use client";

import { useRef, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";

type DirectoryEntry = {
  id: string;
  searchText: string;
  card: ReactNode;
};

export function CategoryDirectory({ categoryName, title, description, entries }: {
  categoryName: string;
  title: string;
  description: string;
  entries: DirectoryEntry[];
}) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const label = categoryName === "PDF Tools" ? "PDF tools" : categoryName.toLowerCase();
  const words = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const matches = entries.filter(({ searchText }) => words.every((word) => searchText.includes(word)));
  const visible = new Set(matches.map(({ id }) => id));

  function clearSearch() {
    setQuery("");
    input.current?.focus();
  }

  return (
    <>
      <header className="mx-auto max-w-3xl py-[100px] text-center">
        <h1 className="text-[clamp(2rem,7vw,3.6rem)] leading-[1.08] font-semibold tracking-[-0.045em] text-balance">{title}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground sm:text-lg">{description}</p>
        <div role="search" aria-label={`Search ${label}`} className="relative mx-auto mt-5 w-full max-w-md">
          <label htmlFor="category-search" className="sr-only">Search {label}</label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="category-search"
            ref={input}
            type="search"
            placeholder={`Search ${label}…`}
            autoComplete="off"
            value={query}
            maxLength={120}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                clearSearch();
              }
            }}
            className="min-h-11 w-full rounded-xl border bg-card py-2.5 pr-12 pl-10 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-search-cancel-button]:hidden"
          />
          {query && <button type="button" onClick={clearSearch} aria-label="Clear search"
            className="absolute top-0 right-0 grid size-11 place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
            <X aria-hidden="true" className="size-4" />
          </button>}
        </div>
      </header>
      <section id="category-directory" aria-labelledby="category-directory-title" className="scroll-mt-24">
        <h2 id="category-directory-title" className="sr-only">Browse {label}</h2>
        <p role="status" className="sr-only">
          {query.trim() ? `${matches.length} of ${entries.length} tools` : `${entries.length} tools available`}
        </p>
        <ul role="list" hidden={matches.length === 0} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 [&[hidden]]:hidden">
          {entries.map(({ id, card }) => <li key={id} hidden={!visible.has(id)}>{card}</li>)}
        </ul>
        {matches.length === 0 && (
          <div className="rounded-2xl border border-dashed bg-muted p-6 text-center sm:p-9">
            <Search aria-hidden="true" className="mx-auto mb-3 size-6 text-muted-foreground" />
            <h3 className="font-semibold">No matching tools</h3>
            <p className="mt-1 text-sm text-muted-foreground">Try a tool name or a shorter search.</p>
            <button type="button" onClick={clearSearch} className="mt-3 min-h-11 rounded-lg border bg-card px-4 text-sm font-semibold hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              Clear search
            </button>
          </div>
        )}
      </section>
    </>
  );
}
