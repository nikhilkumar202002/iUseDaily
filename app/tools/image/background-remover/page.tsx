"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useRef, useState, type ClipboardEvent } from "react";
import { Download, Eraser } from "lucide-react";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { FileUpload, ProcessingButton, ToolError } from "@/src/components/tools/shared";
import { formatBytes } from "@/src/components/tools/processors/other/other-utils";
import { createBackgroundWorker, runBackgroundWorker } from "@/src/components/tools/processors/image/background-remover/client";
import { prepareBackgroundImage, type BackgroundInput } from "@/src/components/tools/processors/image/background-remover/prepare-image";
import {
  backgroundFilename, backgroundImageAccept, backgroundImageLimits, defaultBackgroundFilename,
  type RemovalMessage, type RemovalRequest,
} from "@/src/components/tools/processors/image/background-remover/settings";
import { Comparison } from "@/src/components/tools/shared/image-comparison";
import { backgroundRemoverMetadata } from "./content";

type SelectedImage = BackgroundInput & { url: string };
type Result = { output: Blob; downloadUrl: string; previewUrl: string };
type Background = "transparent" | "white" | "black" | "blue" | "custom" | "image";
type Stage = Exclude<RemovalMessage, { kind: "done" | "error" }> | { kind: "starting" };

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-45";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const field = "mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary";
const colors: Partial<Record<Background, string>> = { white: "#ffffff", black: "#000000", blue: "#2563eb" };

function stageText(stage: Stage) {
  switch (stage.kind) {
    case "starting": return "Preparing local processing…";
    case "download": return "Downloading the AI model from iUseDaily…";
    case "initializing": return `Initializing the AI model with ${stage.backend}…`;
    case "segmenting": return `Removing the background with ${stage.backend}…`;
    case "encoding": return "Encoding the PNG…";
  }
}

export default function BackgroundRemoverPage() {
  const [image, setImage] = useState<SelectedImage>();
  const [backdrop, setBackdrop] = useState<SelectedImage>();
  const [result, setResult] = useState<Result>();
  const [name, setName] = useState("");
  const [background, setBackground] = useState<Background>("transparent");
  const [customColor, setCustomColor] = useState("#2563eb");
  const [stage, setStage] = useState<Stage>();
  const [isReading, setIsReading] = useState(false);
  const [readingBackdrop, setReadingBackdrop] = useState(false);
  const [error, setError] = useState<{ message: string; retry?: "remove" | "flatten" }>();
  const [customized, setCustomized] = useState<{ url: string; size: number }>();
  const [supportsClipboard, setSupportsClipboard] = useState(false);
  const worker = useRef<Worker | null>(null);
  const operation = useRef<RemovalRequest["kind"] | null>(null);
  const readTickets = useRef({ source: 0, backdrop: 0 });
  const urls = useRef(new Set<string>());
  const upload = useRef<HTMLDivElement>(null);
  const resultArea = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const activeUrls = urls.current;
    const tickets = readTickets.current;
    return () => {
      tickets.source++;
      tickets.backdrop++;
      worker.current?.terminate();
      worker.current = null;
      operation.current = null;
      activeUrls.forEach((url) => URL.revokeObjectURL(url));
      activeUrls.clear();
    };
  }, []);

  useEffect(() => {
    // Clipboard feature availability depends on the browser and context.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupportsClipboard(typeof navigator.clipboard?.read === "function");
  }, []);

  useEffect(() => {
    if (!result) return;
    resultArea.current?.focus({ preventScroll: true });
    resultArea.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [result]);

  function makeUrl(blob: Blob) {
    const url = URL.createObjectURL(blob);
    urls.current.add(url);
    return url;
  }

  function release(url?: string) {
    if (url) {
      URL.revokeObjectURL(url);
      urls.current.delete(url);
    }
  }

  function stop() {
    worker.current?.terminate();
    worker.current = null;
    operation.current = null;
    setStage(undefined);
  }

  function clearResult() {
    release(result?.downloadUrl);
    release(result?.previewUrl);
    setResult(undefined);
  }

  function clearCustomized() {
    release(customized?.url);
    setCustomized(undefined);
  }

  function resetBackground() {
    readTickets.current.backdrop++;
    clearCustomized();
    release(backdrop?.url);
    setBackdrop(undefined);
    setReadingBackdrop(false);
    setBackground("transparent");
    setCustomColor("#2563eb");
  }

  function clear(resetWorker = false) {
    if (resetWorker || operation.current) stop();
    readTickets.current.source++;
    release(image?.url);
    clearResult();
    resetBackground();
    setImage(undefined);
    setName("");
    setError(undefined);
    setIsReading(false);
    upload.current?.querySelector("button")?.focus();
  }

  async function selectImage(file: File, isBackdrop = false) {
    if (!isBackdrop && operation.current) stop();
    const slot = isBackdrop ? "backdrop" : "source";
    const ticket = ++readTickets.current[slot];
    const setReading = isBackdrop ? setReadingBackdrop : setIsReading;
    setReading(true);
    setError(undefined);
    try {
      const selected = await prepareBackgroundImage(file);
      if (ticket !== readTickets.current[slot]) return;
      const next = { ...selected, url: makeUrl(selected.thumbnail) };
      if (isBackdrop) {
        clearCustomized();
        release(backdrop?.url);
        setBackdrop(next);
        setBackground("image");
      } else {
        release(image?.url);
        clearResult();
        resetBackground();
        setImage(next);
        setName(defaultBackgroundFilename(file.name));
      }
    } catch (cause) {
      if (ticket === readTickets.current[slot]) setError({
        message: cause instanceof Error ? cause.message : "Could not read this image.",
      });
    } finally {
      if (ticket === readTickets.current[slot]) setReading(false);
    }
  }

  async function pasteImage() {
    const ticket = readTickets.current.source;
    try {
      const items = await navigator.clipboard.read();
      if (ticket !== readTickets.current.source) return;
      for (const item of items) {
        const type = item.types.find((value) => /^image\/(png|jpeg|webp)$/.test(value));
        if (!type) continue;
        const blob = await item.getType(type);
        if (ticket === readTickets.current.source) await selectImage(new File([blob], `clipboard.${type.split("/")[1]}`, { type }));
        return;
      }
      setError({ message: "Copy a JPG, PNG or WebP image first." });
    } catch {
      if (ticket === readTickets.current.source) setError({ message: "Clipboard access is unavailable. Focus the upload area and use your usual paste shortcut, or browse for an image." });
    }
  }

  function onPaste(event: ClipboardEvent<HTMLDivElement>) {
    const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith("image/"))
      ?? Array.from(event.clipboardData.items).find((item) => item.type.startsWith("image/"))?.getAsFile();
    if (!file) return;
    event.preventDefault();
    void selectImage(file);
  }

  function run(request: RemovalRequest) {
    if (operation.current) return;
    const tracking = beginToolOperation(request.kind === "remove" ? "remove_background" : "render", "png");
    setError(undefined);
    if (typeof Worker !== "function" || typeof OffscreenCanvas !== "function" || typeof createImageBitmap !== "function" || typeof WebAssembly !== "object") {
      tracking.error();
      setError({ message: "This browser does not support local AI background removal. Try a current version of Chrome, Firefox or Safari." });
      return;
    }
    operation.current = request.kind;
    setStage({ kind: "starting" });
    if (request.kind === "remove") clearResult();
    function onError() {
      tracking.error();
      stop();
      setError({ message: "Local processing stopped. Check your connection, close unused tabs or try a smaller image.", retry: request.kind });
    }
    try {
      const activeWorker = worker.current ??= createBackgroundWorker();
      runBackgroundWorker(activeWorker, request, (message) => {
        if (worker.current !== activeWorker || operation.current !== request.kind) return;
        if (message.kind === "error") {
          tracking.error();
          stop();
          setError({ message: message.message, retry: request.kind });
        } else if (message.kind === "done") {
          operation.current = null;
          setStage(undefined);
          if (message.output.type !== "image/png") {
            tracking.error();
            setError({ message: "The browser could not encode a PNG. Try again with a smaller image.", retry: request.kind });
            return;
          }
          if (request.kind === "remove" && message.preview) {
            setResult({ output: message.output, downloadUrl: makeUrl(message.output), previewUrl: makeUrl(message.preview) });
            tracking.complete();
          } else if (request.kind === "flatten") {
            release(customized?.url);
            setCustomized({ url: makeUrl(message.output), size: message.output.size });
            tracking.complete();
          }
        } else {
          setStage(message);
        }
      }, onError);
    } catch {
      onError();
    }
  }

  function removeBackground() {
    if (image && !isReading) run({ kind: "remove", source: image.source, width: image.width, height: image.height });
  }

  const selectedColor = background === "custom" ? customColor : colors[background];
  const imageBackground = background === "image" ? backdrop : undefined;
  const fallback = image ? defaultBackgroundFilename(image.file.name).replace(/\.png$/, "") : "image-no-background";
  const filename = backgroundFilename(name, fallback);
  const customizedFilename = backgroundFilename(`${Array.from(filename.replace(/\.png$/, "")).slice(0, 46).join("")}-custom`, "image-custom");
  const customizable = Boolean(selectedColor || imageBackground);
  const flattening = Boolean(stage && result);
  const busy = Boolean(stage);

  function downloadCustomized() {
    if (!result || !customizable || readingBackdrop) return;
    const choice = imageBackground ? { image: imageBackground.source } : { color: selectedColor! };
    run({ kind: "flatten", cutout: result.output, background: choice });
  }

  const notice = error && (
    <ToolError
      title="Could not complete the action"
      message={error.message}
      onDismiss={() => setError(undefined)}
      onRetry={error.retry === "remove" ? removeBackground : error.retry === "flatten" ? downloadCustomized : undefined}
    />
  );

  return (
    <ToolPageLayout
      tool={backgroundRemoverMetadata}
      workspaceContent={(
        <div onPaste={onPaste} className="min-w-0 space-y-5">
          <div ref={upload}>
            <FileUpload
              accept={backgroundImageAccept}
              multiple={false}
              maxSizeMB={backgroundImageLimits.fileMB}
              validateSelection={false}
              compact={Boolean(image)}
              isReading={isReading}
              browseLabel={image ? "Replace image" : "Upload image"}
              title="Drop an image here"
              supportingText="or choose a file from your device"
              acceptedTypesLabel="JPG, JPEG, PNG, WebP"
              onFilesSelected={(files) => {
                if (files.length === 1) void selectImage(files[0]);
                else setError({ message: "Choose one image at a time." });
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground">Up to {backgroundImageLimits.pixels / 1e6} megapixels and {backgroundImageLimits.edge.toLocaleString("en-US")} pixels per side. You can also paste an image while the upload area has focus.</p>
          <div className="flex flex-wrap gap-2">
            {supportsClipboard && <button className={button} type="button" disabled={isReading} onClick={pasteImage}>Paste image</button>}
            {image && <button className={button} type="button" onClick={() => clear()}>Clear image</button>}
          </div>
          {!result && notice}
          {image && (
            <p className="wrap-anywhere text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{image.file.name}</span> · {image.width} × {image.height} px · {formatBytes(image.file.size)}
            </p>
          )}
          {!result && (
            <>
              <p className="text-sm text-muted-foreground">On first use, your browser downloads the AI model and runtime from iUseDaily. It can take a moment. Your image stays on your device.</p>
              <ProcessingButton label="Remove background" loadingLabel="Processing" isProcessing={busy} disabled={!image || isReading || busy} onClick={removeBackground} icon={Eraser} />
            </>
          )}
          {!result && stage && (
            <div className="space-y-2" role="status">
              <p className="text-sm text-muted-foreground">{stageText(stage)}</p>
              {stage.kind === "download" && <progress className="block w-full accent-primary" max={stage.total} value={stage.received} aria-label="AI model download progress" />}
            </div>
          )}
          {busy && !result && <button className={button} type="button" onClick={stop}>Cancel</button>}
          {image && !result && <Comparison key={image.url} original={image.url} width={image.width} height={image.height} />}
        </div>
      )}
      resultContent={image && result && (
        <div ref={resultArea} tabIndex={-1} className="min-w-0 scroll-mt-20 space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-8">
          <div>
            <h2 className="text-xl font-semibold">Background removed</h2>
            <p className="mt-1 text-sm text-muted-foreground">{image.width} × {image.height} px · Original {formatBytes(image.file.size)} · Transparent PNG {formatBytes(result.output.size)}</p>
          </div>
          <Comparison original={image.url} cutout={result.previewUrl} width={image.width} height={image.height} color={selectedColor} background={imageBackground?.url} />
          <div className="grid gap-5 md:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <label className="block text-sm font-semibold">
                <span id="background-choice-label">Preview background</span>
                <select
                  className={field} aria-labelledby="background-choice-label" value={background} disabled={busy}
                  onChange={(event) => {
                    setBackground(event.target.value as Background);
                    clearCustomized();
                    setError(undefined);
                  }}
                >
                  <option value="transparent">Transparent</option>
                  <option value="white">White</option>
                  <option value="black">Black</option>
                  <option value="blue">Brand blue</option>
                  <option value="custom">Custom solid color</option>
                  <option value="image">Custom background image</option>
                </select>
              </label>
              {background === "custom" && (
                <label className="flex items-center gap-3 text-sm font-medium">
                  Background color
                  <input type="color" value={customColor} disabled={busy} className="h-11 w-14 rounded-lg border border-border bg-card" onChange={(event) => { clearCustomized(); setCustomColor(event.target.value); }} />
                </label>
              )}
              {background === "image" && (
                <label className="block text-sm font-medium">
                  Background image
                  <input
                    type="file" accept={backgroundImageAccept} disabled={busy || readingBackdrop}
                    className="mt-1 block w-full rounded-lg border border-border p-2 text-sm file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-foreground"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void selectImage(file, true);
                      event.target.value = "";
                    }}
                  />
                  <span className="mt-1 block wrap-anywhere text-xs text-muted-foreground">
                    {readingBackdrop ? "Reading image…" : backdrop?.file.name ?? "JPG, PNG or WebP. The same upload limits apply."}
                  </span>
                </label>
              )}
            </div>
            <div className="min-w-0 space-y-3">
              <label className="block text-sm font-semibold">
                Output filename
                <input className={field} value={name} maxLength={160} onChange={(event) => setName(event.target.value)} spellCheck={false} />
              </label>
              <p className="text-xs text-muted-foreground">The transparent download keeps its alpha channel. The customized download uses an opaque background.</p>
              <div className="flex flex-wrap gap-2">
                <a className={primary} href={result.downloadUrl} download={filename}><Download aria-hidden="true" className="size-4" />Download transparent PNG</a>
                {customized
                  ? <a className={button} href={customized.url} download={customizedFilename}>Download customized PNG</a>
                  : customizable && <button className={button} type="button" disabled={busy || readingBackdrop} onClick={downloadCustomized}>Create customized PNG</button>}
              </div>
            </div>
          </div>
          {notice}
          {flattening && (
            <div className="flex flex-wrap items-center gap-3">
              <p role="status" className="text-sm text-muted-foreground">Preparing the customized PNG…</p>
              <button className={button} type="button" onClick={stop}>Cancel</button>
            </div>
          )}
          {customized && <p role="status" className="text-sm text-muted-foreground">Customized PNG ready · {formatBytes(customized.size)}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={button} type="button" onClick={() => clear()}>Process another image</button>
            <button className={button} type="button" onClick={() => clear(true)}>Reset tool</button>
          </div>
        </div>
      )}
    />
  );
}
