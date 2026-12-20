"use client";

import React from "react";
import type { CategoryFilter } from "@/app/lib/tool-search";
import { categories } from "@/app/config/tools";

interface ToolsCategoriesProps {
  selectedCategory: string;
  onSelectCategory: (category: CategoryFilter) => void;
  categoryCounts: Record<string, number>;
}

export function ToolsCategories({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
}: ToolsCategoriesProps) {
  return (
    <div className="w-full max-sm:overflow-x-auto">
      <div className="flex items-center gap-2 max-sm:w-max max-sm:p-1 sm:flex-wrap sm:justify-center">
        {categories.map((category) => {
          const isSelected = selectedCategory === category.id;
          const count = categoryCounts[category.id] ?? 0;
          const Icon = category.icon;

          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCategory(category.id)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-primary sm:px-4 ${
                isSelected
                  ? "bg-foreground text-background shadow-sm"
                  : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{category.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                  isSelected
                    ? "bg-background/20 text-background"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ToolsCategories;
