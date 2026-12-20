"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { categories, tools, type Tool, type ToolCategory } from "@/app/config/tools";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

interface RelatedToolsProps {
  currentToolId: string;
  selectedTools?: Tool[];
  category: ToolCategory;
  limit?: number;
}

export function RelatedTools({
  currentToolId,
  selectedTools,
  category,
  limit = 4,
}: RelatedToolsProps) {
  // Find related tools within the same category, excluding the current tool
  const relatedList: Tool[] = tools
    .filter((t) => t.id !== currentToolId && t.category === category)
    .slice(0, limit);

  // Fallback to other popular tools if category has fewer than limit
  const finalTools: Tool[] = selectedTools ?? (
    relatedList.length >= limit
      ? relatedList
      : [
          ...relatedList,
          ...tools.filter(
            (t) =>
              t.id !== currentToolId &&
              !relatedList.some((r) => r.id === t.id)
          ),
        ].slice(0, limit));

  if (finalTools.length === 0) return null;
  const categoryLabel = categories.find(({ id }) => id === category)?.name ?? category;

  return (
    <section aria-label="Related tools" className="mt-16">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 sm:mb-4">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Related tools</h2>
        <Link
          href={`/tools?category=${category}`}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-primary-text hover:underline ${focus}`}
        >
          Browse {categoryLabel}
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {finalTools.map(({ id, href, name, cardSummary, icon: Icon }) => (
          <li key={id} className="min-w-0">
            <Link
              href={href}
              prefetch={false}
              className={`group grid h-full grid-cols-[minmax(0,1fr)_auto] content-start items-start gap-x-2 gap-y-2.5 rounded-xl border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-surface-blue/40 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-3 sm:p-4 ${focus}`}
            >
              <span className="col-start-1 row-start-1 grid size-9 place-items-center rounded-lg bg-surface-blue text-primary-text">
                <Icon aria-hidden="true" className="size-[18px]" />
              </span>
              <div className="col-span-full row-start-2 min-w-0 wrap-anywhere sm:col-span-1 sm:col-start-2 sm:row-start-1">
                <h3 className="text-sm font-semibold leading-snug group-hover:text-primary-text">{name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{cardSummary}</p>
              </div>
              <ArrowRight aria-hidden="true" className="col-start-2 row-start-1 mt-2.5 size-4 text-muted-foreground group-hover:text-primary-text sm:col-start-3 sm:mt-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default RelatedTools;
