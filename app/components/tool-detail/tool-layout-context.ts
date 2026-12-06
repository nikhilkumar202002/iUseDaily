"use client";

import { createContext, useContext } from "react";

/**
 * "sidebar": settings sit in a column beside the workspace (simple tools).
 * "stacked": the upload/workspace sits on top and the settings panel runs
 * full width underneath it — used by tools with many settings.
 */
export type ToolLayout = "sidebar" | "stacked";

export const ToolLayoutContext = createContext<ToolLayout>("sidebar");

export function useToolLayout() {
  return useContext(ToolLayoutContext);
}
