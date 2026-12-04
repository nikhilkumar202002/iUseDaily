"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X, ArrowUpRight } from "lucide-react";
import type { Tool } from "@/app/config/tools";

interface ToolsSearchProps {
  searchQuery: string;
  suggestions: Tool[];
  onSubmit: () => void;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
}

export function ToolsSearch({ searchQuery, suggestions, onSubmit, onSearchChange, onClearSearch }: ToolsSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)))
      ) return;
      if (event.key === "/" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <form
      role="search"
      aria-label="Find an everyday tool"
      className="relative mx-auto w-full max-w-2xl"
      onSubmit={(event) => {
        event.preventDefault();
        setShowSuggestions(false);
        onSubmit();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setShowSuggestions(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !showSuggestions) return;
        event.preventDefault();
        inputRef.current?.focus();
        setShowSuggestions(false);
      }}
    >
      <div className="group flex h-14 items-center gap-2 rounded-2xl border bg-card px-2 shadow-sm focus-within:ring-2 focus-within:ring-primary/35 sm:px-3">
        <Search className="ml-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          id="tool-search"
          aria-label="Search tools"
          maxLength={120}
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(event) => {
            onSearchChange(event.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          placeholder="Search by name or task"
          className="min-w-0 flex-1 scroll-mt-24 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        {searchQuery.length > 0 && (
          <button
            type="button"
            onClick={() => {
              inputRef.current?.focus();
              setShowSuggestions(false);
              onClearSearch();
            }}
            aria-label="Clear search"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
        <button type="submit"
          className="min-h-10 shrink-0 rounded-lg bg-[#2563eb] px-3 text-sm font-semibold text-white hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          Search
        </button>
      </div>

      {showSuggestions && searchQuery.trim() && suggestions.length > 0 && (
        <ul aria-label="Suggested tools" className="absolute inset-x-0 top-full z-30 mt-2 space-y-1 rounded-2xl border bg-card p-2 shadow-xl">
          {suggestions.map(({ id, href, icon: Icon, name, description }) => (
            <li key={id}>
              <Link href={href} onClick={() => setShowSuggestions(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-blue text-primary dark:text-blue-300">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{description}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export default ToolsSearch;
