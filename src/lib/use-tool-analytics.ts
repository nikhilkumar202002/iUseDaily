"use client";

import { useEffect, useRef } from "react";
import { beginToolOperation, trackToolSearch, type AnalyticsErrorCode, type ToolOperation } from "./analytics";

export function measureToolResult<T>(compute: () => T) {
  const start = performance.now();
  const value = compute();
  return { value, elapsed: performance.now() - start };
}

/** For live tools, count a committed, settled edit rather than each keystroke or default preview. */
export function useToolResult(
  operation: ToolOperation,
  observation: { elapsed: number },
  outcome: "complete" | AnalyticsErrorCode | false,
) {
  const initial = useRef(observation);
  const recorded = useRef<WeakSet<object>>(null);
  useEffect(() => {
    if (!outcome || initial.current === observation) return;
    const timer = setTimeout(() => {
      const seen = recorded.current ??= new WeakSet();
      if (seen.has(observation)) return;
      seen.add(observation);
      const run = beginToolOperation(operation, undefined, observation.elapsed);
      if (outcome === "complete") run.complete();
      else run.error(outcome);
    }, 450);
    return () => clearTimeout(timer);
  }, [operation, observation, outcome]);
}

export function useToolSearch(query: string, count: number) {
  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => trackToolSearch(count), 450);
    return () => clearTimeout(timer);
  }, [query, count]);
}
