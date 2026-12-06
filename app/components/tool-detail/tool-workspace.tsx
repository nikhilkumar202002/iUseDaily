"use client";

import React from "react";
import { ToolLayoutContext, type ToolLayout } from "./tool-layout-context";

interface ToolWorkspaceProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  layout?: ToolLayout;
  className?: string;
}

export function ToolWorkspace({
  children,
  sidebar,
  layout = "sidebar",
  className = "",
}: ToolWorkspaceProps) {
  if (sidebar && layout === "stacked") {
    return (
      <div data-clarity-mask="True" className={`mt-8 space-y-6 ${className}`}>
        {/* Upload / processing area on top */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          {children}
        </div>

        {/* Settings panel underneath, full width */}
        <ToolLayoutContext.Provider value="stacked">{sidebar}</ToolLayoutContext.Provider>
      </div>
    );
  }

  if (sidebar) {
    return (
      <div data-clarity-mask="True" className={`mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 ${className}`}>
        {/* Main processing area */}
        <div className="flex flex-col lg:col-span-8">
          <div className="flex h-full flex-1 flex-col rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
            {children}
          </div>
        </div>

        {/* Configuration / Options Sidebar */}
        <div className="flex flex-col lg:col-span-4">
          <div className="h-full">{sidebar}</div>
        </div>
      </div>
    );
  }

  return (
    <div data-clarity-mask="True" className={`mt-8 ${className}`}>
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </div>
  );
}

export default ToolWorkspace;
