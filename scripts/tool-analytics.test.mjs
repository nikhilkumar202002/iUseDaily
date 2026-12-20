import assert from "node:assert/strict";
import { test } from "node:test";
import {
  analyticsFileFormat,
  beginToolOperation,
  copyToolText,
  recordToolAction,
  selectAnalyticsTool,
  shareCurrentTool,
  syncToolAnalytics,
  trackToolDownload,
  trackToolSearch,
} from "../src/lib/analytics.ts";

const origin = "https://iusedaily.app";
const tool = { id: "pdf-merge", name: "Merge PDF", category: "PDF", href: "/tools/pdf/merge" };
const json = { id: "json-formatter", name: "JSON Formatter & Validator", category: "Developer", href: "/tools/developer/json-formatter" };
const toolkit = "/tools/developer/toolkit";

test("tool events reuse the consent gate, keep only safe fields, and report each operation outcome once", async (t) => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const sent = [];
  let allowed = false;
  let sharedUrl;
  const window = { dataLayer: sent, location: { origin, pathname: tool.href, search: "?private=user@example.test" } };
  globalThis.window = window;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      clipboard: { writeText: async () => {} },
      share: async ({ url }) => { sharedUrl = url; },
    },
  });
  t.after(() => {
    delete globalThis.window;
    Object.defineProperty(globalThis, "navigator", originalNavigator);
  });

  const events = () => sent.filter((item) => item.event);
  const navigate = (path, info) => {
    window.location.pathname = path;
    syncToolAnalytics({ path, tool: info, location: origin + path, canSend: () => allowed });
  };

  navigate(tool.href, tool);
  const unconsented = beginToolOperation("merge", "pdf");
  trackToolSearch(2);
  await copyToolText("private result");
  assert.deepEqual(sent, []);

  allowed = true;
  navigate(tool.href, tool);
  navigate(tool.href, tool);
  unconsented.complete();
  assert.deepEqual(events().map(({ event }) => event), ["tool_open"]);

  const job = beginToolOperation("merge", "pdf", 3.4);
  job.complete();
  job.complete();
  job.error();
  const failed = beginToolOperation("merge", "bad format");
  failed.error("secret stack trace from a file");
  const data = events().map(({ event, iusedaily_tool_event: parameters }) => ({ event, parameters }));
  assert.deepEqual(data.map(({ event }) => event), ["tool_open", "tool_start", "tool_complete", "tool_start", "tool_error"]);
  assert.deepEqual(data[2].parameters, {
    tool_id: tool.id,
    tool_name: tool.name,
    tool_category: tool.category,
    operation_type: "merge",
    file_format: "pdf",
    processing_duration_ms: 3,
    page_location: origin + tool.href,
    page_referrer: "",
  });
  assert.equal(data[4].parameters.error_code, "processing_failed");
  assert.equal(data[4].parameters.file_format, undefined);
  assert.equal(JSON.stringify(sent).includes("secret"), false);

  const copied = recordToolAction("copy_result");
  copied(); copied();
  await copyToolText("private result");
  await shareCurrentTool();
  assert.equal(sharedUrl, origin + tool.href);
  assert.deepEqual(events().slice(-3).map(({ event }) => event), ["copy_result", "copy_result", "share_tool"]);
  assert.equal(JSON.stringify(sent).includes("private"), false);

  const departing = beginToolOperation("merge");
  navigate(toolkit);
  selectAnalyticsTool(json);
  selectAnalyticsTool(json);
  departing.complete();
  assert.equal(events().at(-1).iusedaily_tool_event.tool_id, json.id);
  assert.equal(events().filter(({ event }) => event === "tool_open").length, 2);

  navigate("/tools");
  trackToolSearch(-1);
  trackToolSearch(0);
  assert.deepEqual(events().at(-1), { event: "tool_search", iusedaily_tool_event: {
    search_result_count: 0, page_location: origin + "/tools", page_referrer: "",
  } });
  assert.deepEqual(sent.at(-2), { iusedaily_tool_event: null });

  navigate(tool.href, tool);
  const withdrawn = beginToolOperation("merge");
  const pendingCopy = recordToolAction("copy_result");
  allowed = false;
  withdrawn.complete();
  pendingCopy();
  assert.equal(events().at(-1).event, "tool_start");

  allowed = true;
  syncToolAnalytics();
  trackToolSearch(1);
  assert.equal(events().at(-1).event, "tool_start");
});

test("download telemetry only sends the allowlisted file extension", (t) => {
  const sent = [];
  globalThis.window = { dataLayer: sent, location: { origin, pathname: json.href } };
  globalThis.Element = class TestLink {
    closest() { return this; }
  };
  t.after(() => { delete globalThis.window; delete globalThis.Element; });
  syncToolAnalytics({ path: json.href, tool: json, location: origin + json.href, canSend: () => true });
  const target = new Element();
  target.href = "blob:https://iusedaily.app/private";
  target.download = "my-private-name.JPG";
  trackToolDownload({ defaultPrevented: true, target });
  trackToolDownload({ defaultPrevented: false, target });
  assert.equal(sent.filter(({ event }) => event === "file_download").length, 1);
  assert.equal(sent.at(-1).iusedaily_tool_event.file_format, "jpeg");
  assert.equal(JSON.stringify(sent).includes("private"), false);
  assert.equal(analyticsFileFormat("yml"), "yaml");
  assert.equal(analyticsFileFormat("user@example.test"), undefined);
});

test("the analytics utility can be used during SSR without a browser", () => {
  assert.equal(typeof window, "undefined");
  beginToolOperation("generate").complete();
  trackToolSearch(1);
  recordToolAction("copy_result")();
});
