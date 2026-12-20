"use client";

import React from "react";
import { ToolLayoutContext, type ToolLayout } from "./tool-layout-context";

interface ToolWorkspaceProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  layout?: ToolLayout;
  className?: string;
  compact?: boolean;
}

export function ToolWorkspace({
  children,
  sidebar,
  layout = "sidebar",
  className = "",
  compact = false,
}: ToolWorkspaceProps) {
  const margin = compact ? "mt-4 sm:mt-8" : "mt-8";
  const padding = compact ? "p-3 sm:p-8" : "p-6 sm:p-8";
  if (sidebar && layout === "stacked") {
    return (
      <div data-clarity-mask="True" className={`${margin} space-y-6 ${className}`}>
        {/* Upload / processing area on top */}
        <div className={`min-w-0 rounded-3xl border border-border bg-card shadow-sm ${padding}`}>
          {children}
        </div>

        {/* Settings panel underneath, full width */}
        <ToolLayoutContext.Provider value="stacked">{sidebar}</ToolLayoutContext.Provider>
      </div>
    );
  }

  if (sidebar) {
    return (
      <div data-clarity-mask="True" className={`${margin} grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 ${className}`}>
        {/* Main processing area */}
        <div className="flex min-w-0 flex-col lg:col-span-8">
          <div className={`flex h-full flex-1 flex-col rounded-3xl border border-border bg-card shadow-sm ${padding}`}>
            {children}
          </div>
        </div>

        {/* Configuration / Options Sidebar */}
        <div className="flex min-w-0 flex-col lg:col-span-4">
          <div className="h-full">{sidebar}</div>
        </div>
      </div>
    );
  }

  return (
    <div data-clarity-mask="True" className={`${margin} ${className}`}>
      <div className={`min-w-0 rounded-3xl border border-border bg-card shadow-sm ${padding}`}>
        {children}
      </div>
    </div>
  );
}

export default ToolWorkspace;
