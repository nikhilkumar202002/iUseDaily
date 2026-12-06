"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

function Loading() {
  return (
    <div role="status" className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
      Loading tool…
    </div>
  );
}

const load = (loader: () => Promise<{ default: ComponentType }>) => dynamic(loader, { loading: Loading });

/** Each tool is its own chunk, shared by the individual pages and the toolkit. */
export const developerComponents: Record<string, ComponentType> = {
  "json-formatter": load(() => import("./tools/json-formatter")),
  "json-compare": load(() => import("./tools/json-compare")),
  "json-to-typescript": load(() => import("./tools/json-to-typescript")),
  "json-csv-converter": load(() => import("./tools/json-csv-converter")),
  "json-yaml-converter": load(() => import("./tools/json-yaml-converter")),
  "xml-formatter": load(() => import("./tools/xml-formatter")),
  "base64-converter": load(() => import("./tools/base64-converter")),
  "jwt-decoder": load(() => import("./tools/jwt-decoder")),
  "url-encoder-decoder": load(() => import("./tools/url-encoder-decoder")),
  "hash-generator": load(() => import("./tools/hash-generator")),
  "hmac-generator": load(() => import("./tools/hmac-generator")),
  "regex-tester": load(() => import("./tools/regex-tester")),
  "sql-formatter": load(() => import("./tools/sql-formatter")),
  "html-formatter": load(() => import("./tools/html-formatter")),
  "css-formatter": load(() => import("./tools/css-formatter")),
  "javascript-formatter": load(() => import("./tools/javascript-formatter")),
  "code-diff-checker": load(() => import("./tools/code-diff-checker")),
  "markdown-preview": load(() => import("./tools/markdown-preview")),
  "api-response-compare": load(() => import("./tools/api-response-compare")),
  "http-status-codes": load(() => import("./tools/http-status-codes")),
  "curl-builder": load(() => import("./tools/curl-builder")),
  "css-unit-converter": load(() => import("./tools/css-unit-converter")),
  "css-gradient-generator": load(() => import("./tools/css-gradient-generator")),
  "css-box-shadow-generator": load(() => import("./tools/css-box-shadow-generator")),
  "uuid-generator": load(() => import("./tools/uuid-generator")),
  "mock-data-generator": load(() => import("./tools/mock-data-generator")),
  "cron-builder": load(() => import("./tools/cron-builder")),
  "timestamp-converter": load(() => import("./tools/timestamp-converter")),
};
