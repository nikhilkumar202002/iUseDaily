"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { tools, categories } from "@/app/config/tools";
import { findTools, readToolCategory, type CategoryFilter } from "@/app/lib/tool-search";
import { ToolsHeader } from "@/app/components/tools/tools-header";
import { ToolsCategories } from "@/app/components/tools/tools-categories";
import { PopularTools } from "@/app/components/tools/popular-tools";
import { ToolsGrid } from "@/app/components/tools/tools-grid";
import { useToolSearch } from "@/src/lib/use-tool-analytics";

const categoryCounts = Object.fromEntries(categories.map(({ id }) => [
  id, id === "all" ? tools.length : tools.filter(({ category }) => category === id).length,
]));

function ToolsDirectoryContent({ urlQuery, selectedCategory }: { urlQuery: string; selectedCategory: CategoryFilter }) {
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [previousUrlQuery, setPreviousUrlQuery] = useState(urlQuery);
  if (previousUrlQuery !== urlQuery) {
    setPreviousUrlQuery(urlQuery);
    setSearchQuery(urlQuery);
  }

  function updateFilters(query: string, category: CategoryFilter) {
    setSearchQuery(query);
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    if (category === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", category);
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
  }

  const filteredTools = findTools(searchQuery, selectedCategory);
  useToolSearch(searchQuery.trim(), filteredTools.length);
  const selectedCategoryName = categories.find(({ id }) => id === selectedCategory)!.name;
  const isDefaultView = !searchQuery.trim() && selectedCategory === "all";

  return (
    <div className="min-h-screen pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero Section & Search */}
        <ToolsHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          suggestions={filteredTools.slice(0, 5)}
          onSubmit={() => updateFilters(searchQuery, selectedCategory)}
          onClearSearch={() => updateFilters("", selectedCategory)}
        />

        {/* Category Navigation Pills */}
        <div className="mb-10">
          <ToolsCategories
            selectedCategory={selectedCategory}
            onSelectCategory={(category) => updateFilters(searchQuery, category)}
            categoryCounts={categoryCounts}
          />
        </div>

        {/* Featured Tools (Visible on default browsing state) */}
        {isDefaultView && <PopularTools />}

        {/* All Tools Grid with Live Filter and Count */}
        <ToolsGrid
          tools={filteredTools}
          totalCount={tools.length}
          selectedCategoryName={selectedCategoryName}
          searchQuery={searchQuery}
          onResetFilters={() => updateFilters("", "all")}
        />
      </div>
    </div>
  );
}

function DirectoryWithSearchParams() {
  const searchParams = useSearchParams();
  return <ToolsDirectoryContent
    urlQuery={searchParams.get("q")?.slice(0, 120) ?? ""}
    selectedCategory={readToolCategory(searchParams.get("category"))}
  />;
}

export default function ToolsDirectoryPage() {
  return (
    <Suspense fallback={<ToolsDirectoryContent urlQuery="" selectedCategory="all" />}>
      <DirectoryWithSearchParams />
    </Suspense>
  );
}
