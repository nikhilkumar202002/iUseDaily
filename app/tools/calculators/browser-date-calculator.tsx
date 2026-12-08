"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { ToolPageLayout, type ToolMetadata } from "@/app/components/tool-detail";

const subscribe = () => () => {};

export function BrowserDateCalculator({ tool, children }: { tool: ToolMetadata; children: ReactNode }) {
  // The default date comes from the browser's clock and timezone.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (mounted) return children;

  return (
    <ToolPageLayout
      tool={tool}
      workspaceContent={
        <div className="flex h-96 w-full items-center justify-center rounded-2xl border border-border bg-card">
          <span className="text-sm text-muted-foreground animate-pulse" role="status">
            Loading {tool.name}...
          </span>
        </div>
      }
    />
  );
}
