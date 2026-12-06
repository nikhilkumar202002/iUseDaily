"use client";

import React from "react";
import { useToolLayout } from "./tool-layout-context";

interface ToolSidebarProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function ToolSidebar({
  title = "Configuration",
  children,
  className = "",
}: ToolSidebarProps) {
  const layout = useToolLayout();

  if (layout === "stacked") {
    // Full-width settings panel below the workspace. Direct children become
    // grid cells; add `md:col-span-full` to a child to give it its own row.
    // Plain divider elements are hidden because grid gaps separate groups.
    return (
      <section
        aria-label={title}
        className={`rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 ${className}`}
      >
        {title && (
          <div className="mb-5 border-b border-border pb-3.5">
            <h3 className="text-sm font-bold text-foreground">{title}</h3>
          </div>
        )}
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3 [&>div.border-t:empty]:hidden">
          {children}
        </div>
      </section>
    );
  }

  return (
    <aside
      className={`flex h-full flex-col justify-between gap-5 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 ${className}`}
    >
      <div className="flex flex-1 flex-col gap-4">
        {title && (
          <div className="border-b border-border pb-3.5">
            <h3 className="text-sm font-bold text-foreground">{title}</h3>
          </div>
        )}
        <div className="flex flex-1 flex-col gap-4">{children}</div>
      </div>
    </aside>
  );
}

export default ToolSidebar;
