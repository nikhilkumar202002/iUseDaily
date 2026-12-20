"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useRef, useState } from "react";
import { createImageArchive } from "@/src/components/tools/processors/image/archive";
import { catalogueKey, makeStudioCsv, plannedName, readCatalogueCsv, reserveImageName, type CatalogueFields } from "@/src/components/tools/processors/image/product-studio/business";
import { prepareStudioInput, type StudioInput } from "@/src/components/tools/processors/image/product-studio/input";
import { createStudioProcessor } from "@/src/components/tools/processors/image/product-studio/queue";
import { defaultStudioConfig, effectiveConfig, formatExtension, studioLimits, type StudioConfig } from "@/src/components/tools/processors/image/product-studio/settings";
import type { StudioOutput, StudioProgress } from "@/src/components/tools/processors/image/product-studio/pipeline";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

type Status = "Pending" | "Processing" | "Completed" | "Failed" | "Cancelled";
type Asset = { name: string; blob: Blob };
type Assets = { background?: Asset; logo?: Asset };
export type AssetKey = keyof Assets;
type StudioResult = StudioOutput & { url: string; previewUrl: string; filename: string; aiSkipped: boolean };

export type StudioItem = {
  id: string;
  input: StudioInput;
  sourceUrl: string;
  selected: boolean;
  status: Status;
  error?: string;
  overrides: Partial<StudioConfig>;
  fields: CatalogueFields;
  assets: Assets;
  result?: StudioResult;
};

function hasEdits(item: StudioItem) {
  return Boolean(Object.keys(item.overrides).length || Object.keys(item.fields).length || item.assets.background || item.assets.logo);
}

const mib = 1024 ** 2;
const maxAssetBytes = 20 * mib;
const compareNames = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export function useStudio() {
  const [items, setItems] = useState<StudioItem[]>([]);
  const [config, setConfig] = useState<StudioConfig>(defaultStudioConfig);
  const [assets, setAssets] = useState<Assets>({});
  const [mapping, setMapping] = useState(new Map<string, CatalogueFields>());
  const [activeId, setActiveId] = useState<string>();
  const [editingId, setEditingId] = useState<string>();
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [reading, setReading] = useState(false);
  const [packaging, setPackaging] = useState(false);
  const [includeOriginals, setIncludeOriginals] = useState(false);
  const [archive, setArchive] = useState<{ url: string; name: string }>();
  const [progress, setProgress] = useState<{ done: number; total: number; name: string; stage: StudioProgress }>();
  const [canUseAi, setCanUseAi] = useState(false);
  const urls = useRef(new Set<string>());
  const handoffs = useRef(new Map<string, string>());
  const locked = useRef<"read" | "process" | "archive" | null>(null);
  const controller = useRef<AbortController>(null);
  const processor = useRef<ReturnType<typeof createStudioProcessor>>(null);
  const live = useRef(false);
  const busy = reading || packaging || Boolean(progress);
  const totalBytes = items.reduce((sum, item) => sum + item.input.file.size, 0);
  const selected = items.filter((item) => item.selected);
  const failed = items.filter((item) => item.status === "Failed");
  const done = items.filter((item) => item.result);
  const active = items.find(({ id }) => id === activeId) ?? items[0];
  const editing = items.find(({ id }) => id === editingId);

  useEffect(() => {
    const activeUrls = urls.current;
    live.current = true;
    // Capability is checked after hydration because it depends on the executing device.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanUseAi(typeof Worker === "function" && typeof OffscreenCanvas === "function"
      && typeof createImageBitmap === "function" && typeof WebAssembly === "object");
    return () => {
      live.current = false;
      controller.current?.abort();
      processor.current?.close();
      activeUrls.forEach((url) => URL.revokeObjectURL(url));
      activeUrls.clear();
    };
  }, []);

  function urlFor(blob: Blob) {
    const url = URL.createObjectURL(blob);
    urls.current.add(url);
    return url;
  }

  function release(url?: string) {
    if (!url) return;
    URL.revokeObjectURL(url);
    urls.current.delete(url);
  }

  function clearResult(item: StudioItem) {
    release(item.result?.url);
    release(item.result?.previewUrl);
  }

  function clearArchive() {
    release(archive?.url);
    setArchive(undefined);
  }

  function editItem(id: string, change: Partial<StudioItem>) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, ...change } : item));
  }

  function fieldsFor(item: StudioItem) {
    return { ...mapping.get(catalogueKey(item.input.file.name)), ...item.fields };
  }

  function configFor(item: StudioItem) {
    return effectiveConfig(config, item.overrides);
  }

  function planNames(target: ReadonlySet<string>) {
    const reserved = new Set(done.filter((item) => !target.has(item.id)).map((item) => item.result!.filename.toLowerCase()));
    return new Map(items.flatMap((item, index) => {
      if (item.result && !target.has(item.id)) return [[item.id, item.result.filename] as const];
      return [[item.id, plannedName(item.input.file.name, index, configFor(item), fieldsFor(item), reserved)] as const];
    }));
  }

  const nextNames = planNames(new Set(selected.map(({ id }) => id)));

  async function addImages(files: File[]) {
    if (locked.current) return;
    locked.current = "read";
    setReading(true);
    setError("");
    const fingerprints = new Set(items.map(({ id }) => id));
    let bytes = totalBytes;
    let pixels = items.reduce((sum, item) => sum + item.input.width * item.input.height, 0);
    const accepted: StudioItem[] = [];
    const skipped: string[] = [];

    try {
      for (const [index, file] of files.entries()) {
        if (items.length + accepted.length >= studioLimits.files) {
          skipped.push(`${files.length - index} remaining files skipped. The batch limit is ${studioLimits.files} images.`);
          break;
        }
        try {
          if (bytes + file.size > studioLimits.collectionMiB * mib) throw new Error(`The batch is limited to ${studioLimits.collectionMiB} MB total.`);
          const input = await prepareStudioInput(file, { remainingPixels: studioLimits.collectionPixels - pixels, duplicates: fingerprints });
          if (!live.current) return;
          const id = input.fingerprint!;
          accepted.push({ id, input, sourceUrl: urlFor(input.thumbnail), selected: true, status: "Pending", overrides: {}, fields: {}, assets: {} });
          fingerprints.add(id);
          bytes += file.size;
          pixels += input.width * input.height;
        } catch (cause) {
          skipped.push(`“${file.name}” — ${cause instanceof Error ? cause.message : "Could not read this image."}`);
        }
      }
      if (!live.current) return;
      if (accepted.length) {
        clearArchive();
        setItems((current) => [...current, ...accepted]);
        setActiveId((id) => id ?? accepted[0].id);
      }
      setAnnouncement(`${accepted.length} ${accepted.length === 1 ? "image" : "images"} added.`);
      if (skipped.length) setError(skipped.slice(0, 4).join(" ") + (skipped.length > 4 ? ` ${skipped.length - 4} more skipped.` : ""));
    } finally {
      locked.current = null;
      if (live.current) setReading(false);
    }
  }

  function removeImages(ids: ReadonlySet<string>) {
    if (locked.current) return;
    items.filter(({ id }) => ids.has(id)).forEach((item) => {
      clearResult(item);
      release(item.sourceUrl);
    });
    clearArchive();
    setItems((current) => current.filter(({ id }) => !ids.has(id)));
    if (ids.size === items.length) {
      processor.current?.close();
      processor.current = null;
    }
    if (activeId && ids.has(activeId)) setActiveId(undefined);
    if (editingId && ids.has(editingId)) setEditingId(undefined);
    setAnnouncement(`${ids.size} ${ids.size === 1 ? "image" : "images"} removed.`);
  }

  function selection(predicate: (item: StudioItem) => boolean) {
    if (locked.current) return;
    clearArchive();
    setItems((current) => current.map((item) => ({ ...item, selected: predicate(item) })));
  }

  function selectRow(id: string, value: boolean) {
    selection((item) => item.id === id ? value : item.selected);
  }

  function move(id: string, to: number) {
    const from = items.findIndex((item) => item.id === id);
    if (locked.current || from < 0 || to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    clearArchive();
    setItems(next);
    setAnnouncement(`${item.input.file.name} moved to position ${to + 1}.`);
  }

  function sort(by: "name" | "size") {
    if (locked.current) return;
    clearArchive();
    setItems((current) => [...current].sort((a, b) => by === "size"
      ? a.input.file.size - b.input.file.size : compareNames.compare(a.input.file.name, b.input.file.name)));
    setAnnouncement(by === "size" ? "Sorted by file size." : "Sorted by filename.");
  }

  function setAsset(key: AssetKey, asset?: Asset) {
    if (editing) editItem(editing.id, { assets: { ...editing.assets, [key]: asset } });
    else setAssets((current) => ({ ...current, [key]: asset }));
  }

  async function addAsset(key: AssetKey, file: File) {
    if (locked.current) return;
    locked.current = "read";
    setReading(true);
    setError("");
    try {
      const total = [assets, ...items.map((item) => item.assets)].reduce((sum, group) => sum
        + (group.background?.blob.size ?? 0) + (group.logo?.blob.size ?? 0), 0);
      const previous = (editing ? editing.assets : assets)[key]?.blob.size ?? 0;
      if (total + file.size - previous > maxAssetBytes) throw new Error("Background images and logos can use up to 20 MB in total.");
      const prepared = await prepareStudioInput(file, { auxiliary: true });
      if (live.current) setAsset(key, { name: file.name, blob: prepared.blob });
    } catch (cause) {
      if (live.current) setError(cause instanceof Error ? cause.message : "Could not read the image attachment.");
    } finally {
      locked.current = null;
      if (live.current) setReading(false);
    }
  }

  async function importMapping(file: File) {
    if (locked.current) return;
    locked.current = "read";
    setReading(true);
    setError("");
    try {
      if (file.size > 256 * 1024) throw new Error("Use a CSV mapping file up to 256 KB.");
      const rows = readCatalogueCsv(await file.text());
      if (!live.current) return;
      setMapping(rows);
      setAnnouncement(`${rows.size} CSV mapping ${rows.size === 1 ? "row" : "rows"} loaded.`);
    } catch (cause) {
      if (live.current) setError(cause instanceof Error ? cause.message : "Could not read the CSV mapping.");
    } finally {
      locked.current = null;
      if (live.current) setReading(false);
    }
  }

  async function run(ids: string[], withoutAi = false) {
    if (locked.current || !ids.length) return;
    const target = new Set(ids);
    const queue = items.filter(({ id }) => target.has(id));
    if (!queue.length) return;
    locked.current = "process";
    setError("");
    setAnnouncement("");
    clearArchive();
    const names = planNames(target);
    let bytes = done.filter((item) => !target.has(item.id)).reduce((sum, item) => sum + item.result!.blob.size, 0);
    const abort = new AbortController();
    controller.current = abort;
    processor.current ??= createStudioProcessor();
    const activeProcessor = processor.current;
    let finished = 0;
    let success = 0;
    items.filter(({ id }) => target.has(id)).forEach(clearResult);
    setItems((current) => current.map((item) => target.has(item.id)
      ? { ...item, result: undefined, status: "Pending", error: undefined } : item));
    setProgress({ done: 0, total: queue.length, name: queue[0].input.file.name, stage: { text: "Starting batch…" } });
    const tracking = beginToolOperation("render");
    try {
      for (const item of queue) {
        if (abort.signal.aborted || !live.current) break;
        const report = (stage: StudioProgress) => {
          if (!abort.signal.aborted && live.current) setProgress({ done: finished, total: queue.length, name: item.input.file.name, stage });
        };
        editItem(item.id, { status: "Processing" });
        report({ text: "Preparing image…" });
        const options = configFor(item);
        const aiSkipped = withoutAi && options.ai;
        if (withoutAi) options.ai = false;
        try {
          const output = await activeProcessor.process({
            source: item.input.blob, format: item.input.format, normalize: item.input.normalize,
            width: item.input.width, height: item.input.height, thumbnail: item.input.thumbnail, config: options,
            background: (item.assets.background ?? assets.background)?.blob, logo: (item.assets.logo ?? assets.logo)?.blob,
          }, report, abort.signal);
          if (abort.signal.aborted || !live.current) break;
          if (bytes + output.blob.size > studioLimits.outputMiB * mib) {
            throw new Error(`Completed results would exceed the ${studioLimits.outputMiB} MB memory budget. Download and remove some results, or lower the output size.`);
          }
          bytes += output.blob.size;
          editItem(item.id, { status: "Completed", result: {
            ...output, filename: names.get(item.id)!, aiSkipped,
            url: urlFor(output.blob), previewUrl: urlFor(output.thumbnail),
          } });
          success++;
        } catch (cause) {
          if (abort.signal.aborted || !live.current) break;
          editItem(item.id, { status: "Failed", error: cause instanceof Error ? cause.message : "Could not process this image." });
        }
        finished++;
      }
      if (!live.current) return;
      if (!abort.signal.aborted) {
        if (success === queue.length) tracking.complete();
        else tracking.error(success ? "partial_failure" : "processing_failed");
      }
      if (abort.signal.aborted) setItems((current) => current.map((item) => target.has(item.id) && (item.status === "Pending" || item.status === "Processing")
        ? { ...item, status: "Cancelled" } : item));
      setAnnouncement(abort.signal.aborted ? `Batch cancelled. ${success} ${success === 1 ? "result is" : "results are"} available.` : `Batch finished. ${success} of ${queue.length} images completed.`);
    } finally {
      locked.current = null;
      controller.current = null;
      if (live.current) setProgress(undefined);
    }
  }

  async function pack(selectedOnly: boolean) {
    if (locked.current) return;
    const rows = done.filter((item) => !selectedOnly || item.selected);
    if (!rows.length) return;
    locked.current = "archive";
    setPackaging(true);
    setError("");
    clearArchive();
    const tracking = beginToolOperation("export", "zip");
    try {
      const entries: [string, Blob][] = rows.map(({ result }) => [result!.filename, result!.blob]);
      if (includeOriginals) {
        const originals = new Set<string>();
        for (const { input } of rows) {
          entries.push([`originals/${reserveImageName(input.file.name, formatExtension(input.format), originals)}`, input.file]);
        }
      }
      if (entries.reduce((sum, [, blob]) => sum + blob.size, 0) > studioLimits.archiveMiB * mib) {
        throw new Error(`The ZIP exceeds ${studioLimits.archiveMiB} MB. Download a smaller selection or leave out the originals.`);
      }
      const blob = await createImageArchive(entries);
      if (live.current) {
        setArchive({ url: urlFor(blob), name: selectedOnly ? "iusedaily-selected-product-images.zip" : "iusedaily-product-images.zip" });
        tracking.complete();
      }
    } catch (cause) {
      if (live.current) tracking.error();
      if (live.current) setError(cause instanceof Error ? cause.message : "Could not build the ZIP archive.");
    } finally {
      locked.current = null;
      if (live.current) setPackaging(false);
    }
  }

  function downloadText(text: string, name: string, type = "application/json") {
    if (!live.current) return;
    release(handoffs.current.get(type));
    const url = urlFor(new Blob([text], { type }));
    handoffs.current.set(type, url);
    triggerDownload(url, name);
  }

  function downloadReport() {
    const rows: (string | number)[][] = [[
      "original_filename", "output_filename", "original_width", "original_height", "output_width", "output_height",
      "original_bytes", "output_bytes", "format", "status", "AI", "error_or_warning",
    ]];
    for (const { input, result, status, error: problem } of items) {
      rows.push([input.file.name, result?.filename ?? "", input.width, input.height, result?.width ?? "", result?.height ?? "",
        input.file.size, result?.blob.size ?? "", result?.format ?? "", status,
        result?.aiApplied ? "applied" : result?.aiSkipped ? "skipped by request" : "", problem || result?.warning || ""]);
    }
    downloadText(makeStudioCsv(rows), "iusedaily-product-image-report.csv", "text/csv;charset=utf-8");
  }

  return {
    items, config, setConfig, assets, mapping, setMapping, active, setActiveId, editing, setEditingId,
    error, setError, announcement, reading, packaging, includeOriginals, setIncludeOriginals, archive, clearArchive,
    progress, canUseAi, busy, totalBytes, selected, done, failed, nextNames, editItem, fieldsFor, configFor, hasEdits,
    addImages, removeImages, selection, selectRow, move, sort, setAsset, addAsset, importMapping, run, pack,
    cancel: () => controller.current?.abort(), downloadText, downloadReport,
  };
}
