import type { ToolCategory } from "@/app/config/tools";

const operationTypes = [
  "analyze", "calculate", "clean", "compare", "compress", "convert", "crop", "decode", "encode",
  "export", "extract", "format", "generate", "hash", "merge", "protect", "remove_background",
  "render", "resize", "rotate", "search", "sign", "split", "validate",
] as const;
const fileFormats = [
  "bmp", "csv", "diff", "gif", "html", "jpeg", "json", "md", "patch", "pdf", "png", "sql",
  "svg", "tsv", "txt", "webp", "xlsx", "yaml", "zip",
] as const;
const errorCodes = ["invalid_input", "processing_failed", "partial_failure"] as const;

export type ToolOperation = typeof operationTypes[number];
export type AnalyticsFileFormat = typeof fileFormats[number];
export type AnalyticsErrorCode = typeof errorCodes[number];
export type AnalyticsTool = { id: string; name: string; category: ToolCategory; href: string };

type ToolParameters = { tool_id: string; tool_name: string; tool_category: ToolCategory };
type StartParameters = ToolParameters & { operation_type: ToolOperation; file_format?: AnalyticsFileFormat };
export type ToolAnalyticsEvents = {
  tool_open: ToolParameters;
  tool_start: StartParameters;
  tool_complete: StartParameters & { processing_duration_ms: number };
  tool_error: StartParameters & { processing_duration_ms: number; error_code: AnalyticsErrorCode };
  file_download: ToolParameters & { file_format?: AnalyticsFileFormat };
  copy_result: ToolParameters;
  tool_search: { search_result_count: number };
  share_tool: ToolParameters;
};

function isAllowed<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && values.some((entry) => entry === value);
}

export function analyticsFileFormat(value: string): AnalyticsFileFormat | undefined {
  const format = value.toLowerCase();
  const normalized = format === "jpg" ? "jpeg" : format === "yml" ? "yaml" : format;
  return isAllowed(fileFormats, normalized) ? normalized : undefined;
}

type Page = {
  path: string;
  location: string;
  canSend: () => boolean;
  tool?: AnalyticsTool;
};
type Visit = { path: string; tool?: AnalyticsTool; opened: boolean };

let page: Page | undefined;
let visit: Visit | undefined;

function browserPath() {
  return typeof window === "undefined" ? undefined : window.location.pathname.replace(/\/$/, "") || "/";
}

function send<Event extends keyof ToolAnalyticsEvents>(event: Event, parameters: ToolAnalyticsEvents[Event]) {
  try {
    if (!page || browserPath() !== page.path || !page.canSend() || !Array.isArray(window.dataLayer)) return false;
    // Version 2 GTM variables merge objects. Clear the previous event's fields first.
    window.dataLayer.push({ iusedaily_tool_event: null });
    window.dataLayer.push({ event, iusedaily_tool_event: { ...parameters, page_location: page.location, page_referrer: "" } });
    return true;
  } catch {
    // Telemetry must never interrupt the tool if the tag runtime is unavailable.
    return false;
  }
}

function toolParameters(tool: AnalyticsTool): ToolParameters {
  return { tool_id: tool.id, tool_name: tool.name, tool_category: tool.category };
}

function openTool() {
  if (visit?.tool && !visit.opened) visit.opened = send("tool_open", toolParameters(visit.tool));
}

/** Called by the existing consent controller, after its page-view initialization. */
export function syncToolAnalytics(next?: Page) {
  page = next;
  if (!next) {
    visit = undefined;
    return;
  }
  if (visit?.path !== next.path) visit = { path: next.path, tool: next.tool, opened: false };
  openTool();
}

/** The toolkit changes tools within one pathname. Its caller supplies a registered developer tool. */
export function selectAnalyticsTool(tool: AnalyticsTool) {
  const path = browserPath();
  if (path !== "/tools/developer/toolkit") return;
  if (visit?.path !== path || visit.tool?.id !== tool.id) visit = { path, tool, opened: false };
  openTool();
}

function currentToolVisit() {
  if (!visit?.tool || browserPath() !== visit.path || page?.path !== visit.path || !page.canSend()) return;
  return { visit, parameters: toolParameters(visit.tool) };
}

function sameVisit(original: Visit) {
  return visit === original;
}

export function trackToolSearch(count: number) {
  if (Number.isSafeInteger(count) && count >= 0) send("tool_search", { search_result_count: count });
}

export function trackToolDownload(event: MouseEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[download]");
  if (!link || !/^(?:blob:|data:)/.test(link.href)) return;
  const scope = currentToolVisit();
  if (!scope) return;
  const format = analyticsFileFormat(/\.([a-z0-9]+)$/i.exec(link.download)?.[1] ?? "");
  send("file_download", { ...scope.parameters, ...(format ? { file_format: format } : {}) });
}

/** Wrap a clipboard or share action. Only a successful action on the original tool is counted. */
export function recordToolAction(event: "copy_result" | "share_tool") {
  const scope = currentToolVisit();
  let recorded = false;
  return () => {
    if (recorded || !scope || !sameVisit(scope.visit)) return;
    recorded = true;
    send(event, scope.parameters);
  };
}

export async function copyToolText(text: string) {
  const copied = recordToolAction("copy_result");
  await navigator.clipboard.writeText(text);
  copied();
}

interface ToolOperationRun {
  complete: (fileFormat?: AnalyticsFileFormat) => void;
  error: (code?: AnalyticsErrorCode) => void;
}

export function beginToolOperation(operation: ToolOperation, format?: AnalyticsFileFormat, elapsed?: number): ToolOperationRun {
  const scope = currentToolVisit();
  const startedAt = performance.now();
  const parameters = scope && isAllowed(operationTypes, operation) ? {
    ...scope.parameters,
    operation_type: operation,
    ...(isAllowed(fileFormats, format) ? { file_format: format } : {}),
  } : undefined;
  const started = parameters ? send("tool_start", parameters) : false;
  let finished = false;

  function finish(outcome: "tool_complete" | "tool_error", value?: AnalyticsErrorCode | AnalyticsFileFormat) {
    if (finished) return;
    finished = true;
    if (!started || !scope || !parameters || !sameVisit(scope.visit)) return;
    const duration = elapsed ?? performance.now() - startedAt;
    const processing_duration_ms = Number.isFinite(duration) ? Math.max(0, Math.round(duration)) : 0;
    const base = { ...parameters, processing_duration_ms };
    if (outcome === "tool_error") {
      send(outcome, { ...base, error_code: isAllowed(errorCodes, value) ? value : "processing_failed" });
    } else {
      send(outcome, { ...base, ...(isAllowed(fileFormats, value) ? { file_format: value } : {}) });
    }
  }

  return { complete: (fileFormat) => finish("tool_complete", fileFormat), error: (code) => finish("tool_error", code) };
}

/** Use from an existing share handler after the browser has accepted a share. */
export async function shareCurrentTool() {
  const tool = currentToolVisit()?.visit.tool ?? visit?.tool;
  if (!tool || typeof navigator === "undefined" || !navigator.share || browserPath() !== visit?.path) return;
  const shared = recordToolAction("share_tool");
  await navigator.share({ title: tool.name, url: new URL(tool.href, page?.location ?? window.location.origin).href });
  shared();
}
