"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, FilePlus, GripVertical, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import { ToolPageLayout, ToolSidebar, type ToolMetadata } from "@/app/components/tool-detail";
import { tools } from "@/app/config/tools";
import { applicationSamples } from "@/app/config/application-samples";
import { FileUpload, ProcessingButton, ResultPanel, ToolError, type ProcessingResult } from "@/src/components/tools/shared";
import { formatBytes } from "@/src/components/tools/processors/other/other-utils";
import { imagePdfAccept, imagePdfLimits, inspectImageFile, type InspectedImage } from "@/src/components/tools/processors/pdf/image-input";
import {
  convertImagesToPdf,
  defaultImagePdfFilename,
  imagePdfMargins,
  imagePdfQuality,
  type ImageToPdfOptions,
} from "@/src/components/tools/processors/pdf/image-to-pdf";

const { maxFiles, maxFileMB, maxTotalMB, maxImagePixels, maxTotalPixels, maxEdge } = imagePdfLimits;
const tool = tools.find(({ id }) => id === "image-to-pdf")!;
const metadata: ToolMetadata = {
  ...tool,
  heading: "JPG to PDF — Combine Multiple Images",
  description: "Combine JPG, PNG and WebP images into one PDF. Arrange the pages, choose a layout and check the downloaded file before submitting it.",
  categoryHref: "/tools?category=PDF",
  badge: "",
  instructions: [
    { step: 1, title: "Add your images", description: "Choose or drop JPG, PNG and WebP files together. Each image becomes one page." },
    { step: 2, title: "Set the page order and layout", description: "Drag a page by its handle or use the arrow buttons. Rotate sideways images, then choose a page size, margins and quality." },
    { step: 3, title: "Convert and download", description: "Select Convert to PDF and download the document. You can change settings and generate another copy from the same images." },
  ],
  features: [],
  faqs: [
    { question: "Can I convert multiple images into one PDF?", answer: `Yes. Add up to ${maxFiles} images to make one PDF with one page per image.` },
    { question: "How do I convert JPG and PNG images into the same PDF?", answer: "Choose both types in the file picker or drop them together. You can mix JPG, JPEG, PNG and WebP in any order." },
    { question: "Can I rearrange images before conversion?", answer: "Yes. Drag the page handles or use Move up and Move down. You can also sort by filename or reverse the current order." },
    { question: "Can I create an A4 PDF from my photos?", answer: "Yes. A4 is the default. Choose Portrait or Landscape for a consistent layout, or Auto to match each photo." },
    { question: "Does converting images to PDF reduce image quality?", answer: "Original quality keeps full resolution and preserves compatible JPEG data and PNG pixels. WebP and images that need browser orientation or format normalization are re-encoded. High, Medium and Low can reduce resolution and compress opaque images." },
    { question: "Are my images uploaded to a server?", answer: "No. Your browser reads the images and creates the PDF on your device." },
    { question: "Is the image-to-PDF converter free?", answer: "Yes. You can create and download PDFs without an account or payment." },
    { question: "Can I convert images to PDF on my mobile phone?", answer: "Yes. Use the file picker, tap the arrow controls to arrange pages, and save the downloaded PDF. Choose JPG, PNG or WebP when exporting from your camera or photo library." },
    { question: "Will the converted PDF have selectable text?", answer: "The converter builds image-only pages. Run OCR separately if you need to search or select text." },
    { question: "How do I fit a whole receipt without cutting off the edges?", answer: "Use a page size and orientation suited to the receipt, leave enough margin and select a fit that keeps the entire image visible." },
    { question: "Why is the PDF larger than expected?", answer: "Each page includes image data, and the PDF adds document structure. Try a lower quality setting or compress oversized source images first. Open the PDF and check the smallest lettering before using it." },
  ],
  privacyNote: "Images, filenames and the generated PDF stay in your browser.",
};

type ImagePage = InspectedImage & { rotation: number };
type Settings = Omit<ImageToPdfOptions, "onProgress">;

const selectClass = "mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const toolbarButton = "min-h-11 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";
const reorderType = "application/x-iusedaily-image-page";
const byFilename = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function SettingSelect<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div>
      <label className="block text-sm font-medium" htmlFor={id}>{label}</label>
      <select id={id} className={selectClass} value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </div>
  );
}

function PageAction({ label, children, onClick, disabled }: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      title={label}
      onClick={disabled ? undefined : onClick}
      className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary aria-disabled:opacity-35"
    >
      {children}
    </button>
  );
}

export default function ImageToPdfPage() {
  const [images, setImages] = useState<ImagePage[]>([]);
  const [settings, setSettings] = useState<Settings>({
    pageSize: "a4",
    orientation: "auto",
    fit: "contain",
    margin: "small",
    quality: "original",
    outputFilename: defaultImagePdfFilename,
  });
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [conversionError, setConversionError] = useState<string>();
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [dropTarget, setDropTarget] = useState<string>();
  const busy = reading || progress !== null;
  const operation = useRef(false);
  const activeConversion = useRef<AbortController>(null);
  const urls = useRef(new Set<string>());
  const mounted = useRef(false);
  const resultSection = useRef<HTMLElement>(null);
  const convertAction = useRef<HTMLDivElement>(null);
  const uploadSection = useRef<HTMLDivElement>(null);
  const totalBytes = images.reduce((total, image) => total + image.file.size, 0);
  const totalPixels = images.reduce((total, image) => total + image.width * image.height, 0);

  useEffect(() => {
    const activeUrls = urls.current;
    mounted.current = true;
    return () => {
      mounted.current = false;
      activeConversion.current?.abort();
      activeUrls.forEach((url) => URL.revokeObjectURL(url));
      activeUrls.clear();
    };
  }, []);

  useEffect(() => {
    if (result) resultSection.current?.focus();
  }, [result]);

  function releaseUrl(url?: string) {
    if (!url) return;
    URL.revokeObjectURL(url);
    urls.current.delete(url);
  }

  function clearResult() {
    releaseUrl(result?.downloadUrl);
    setResult(null);
    setConversionError(undefined);
  }

  function updateSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    if (operation.current) return;
    clearResult();
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function addImages(incoming: File[]) {
    if (operation.current) return;
    operation.current = true;
    setReading(true);
    setUploadErrors([]);
    const added: ImagePage[] = [];
    const errors: string[] = [];
    const selection = {
      fingerprints: new Set(images.map(({ fingerprint }) => fingerprint)),
      remainingBytes: maxTotalMB * 1024 * 1024 - totalBytes,
      remainingPixels: maxTotalPixels - totalPixels,
    };

    try {
      for (const [index, file] of incoming.entries()) {
        if (images.length + added.length >= maxFiles) {
          errors.push(`${incoming.length - index} remaining files skipped. You can add up to ${maxFiles} images.`);
          break;
        }

        try {
          const inspected = await inspectImageFile(file, selection);
          if (!mounted.current) {
            URL.revokeObjectURL(inspected.previewUrl);
            return;
          }
          urls.current.add(inspected.previewUrl);
          added.push({ ...inspected, rotation: 0 });
          selection.fingerprints.add(inspected.fingerprint);
          selection.remainingBytes -= file.size;
          selection.remainingPixels -= inspected.width * inspected.height;
        } catch (error) {
          if (!mounted.current) return;
          errors.push(`“${file.name}” — ${error instanceof Error ? error.message : "Could not read this image."}`);
        }
      }

      if (added.length) {
        clearResult();
        setImages([...images, ...added]);
      }
      setUploadErrors(errors);
      setAnnouncement(`${added.length} ${added.length === 1 ? "image" : "images"} added.`);
    } finally {
      operation.current = false;
      if (mounted.current) setReading(false);
    }
  }

  function updateImages(updated: ImagePage[], message: string) {
    if (operation.current) return;
    clearResult();
    setImages(updated);
    setAnnouncement(message);
  }

  function movePage(id: string, to: number) {
    const from = images.findIndex(({ fingerprint }) => fingerprint === id);
    if (from < 0 || to < 0 || to >= images.length || from === to) return;
    const reordered = [...images];
    const [image] = reordered.splice(from, 1);
    reordered.splice(to, 0, image);
    updateImages(reordered, `Moved ${image.file.name} to page ${to + 1}.`);
  }

  function rotatePage(id: string, direction: number) {
    updateImages(images.map((image) => image.fingerprint === id
      ? { ...image, rotation: (image.rotation + direction + 360) % 360 }
      : image), direction < 0 ? "Rotated image left." : "Rotated image right.");
  }

  function removePage(image: ImagePage) {
    if (operation.current) return;
    releaseUrl(image.previewUrl);
    updateImages(images.filter(({ fingerprint }) => fingerprint !== image.fingerprint), `Removed ${image.file.name}.`);
    uploadSection.current?.querySelector("button")?.focus();
  }

  function clearAll() {
    if (operation.current) return;
    images.forEach(({ previewUrl }) => releaseUrl(previewUrl));
    updateImages([], "Cleared all images.");
    setUploadErrors([]);
    uploadSection.current?.querySelector("button")?.focus();
  }

  async function convert() {
    if (operation.current || images.length === 0) return;
    operation.current = true;
    clearResult();
    setProgress({ percent: 0, message: "Loading the PDF converter…" });
    const controller = new AbortController();
    activeConversion.current = controller;
    const tracking = beginToolOperation("convert", "pdf");
    try {
      const next = await convertImagesToPdf(images, {
        ...settings,
        onProgress: (percent, message) => {
          if (mounted.current) setProgress({ percent, message });
        },
      }, controller.signal);
      if (!mounted.current) {
        releaseUrl(next.downloadUrl);
        return;
      }
      if (next.downloadUrl) urls.current.add(next.downloadUrl);
      setResult(next);
      tracking.complete();
    } catch (error) {
      if (!controller.signal.aborted) tracking.error();
      if (mounted.current) setConversionError(error instanceof Error ? error.message : "Could not create the PDF.");
    } finally {
      operation.current = false;
      activeConversion.current = null;
      if (mounted.current) setProgress(null);
    }
  }

  const workspace = (
    <div className="min-w-0 space-y-5">
      <div ref={uploadSection}>
        <FileUpload
          accept={imagePdfAccept}
          maxSizeMB={maxFileMB}
          maxFiles={maxFiles}
          validateSelection={false}
          compact
          disabled={progress !== null}
          isReading={reading}
          onFilesSelected={addImages}
          title="Drop your images here"
          browseLabel={images.length ? "Add more images" : "Choose JPG, PNG or WebP images"}
          acceptedTypesLabel="JPG, JPEG, PNG, WebP"
          samples={images.length === 0 ? [applicationSamples.images] : undefined}
        />
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Up to {maxTotalMB} MB and {maxTotalPixels / 1_000_000} megapixels total. Each image must be no more than {maxImagePixels / 1_000_000} megapixels and {maxEdge.toLocaleString("en-US")} pixels per side.
      </p>
      <p className="sr-only" role="status">{announcement}</p>
      {uploadErrors.length > 0 && (
        <ToolError
          title="Some images were skipped"
          message={uploadErrors.slice(0, 4).join(" ") + (uploadErrors.length > 4 ? ` And ${uploadErrors.length - 4} more.` : "")}
          onDismiss={() => setUploadErrors([])}
        />
      )}

      {images.length > 0 && (
        <section aria-labelledby="image-page-order" className="space-y-3">
          <h2 id="image-page-order" className="text-base font-semibold">Page order</h2>
          <p className="text-sm text-muted-foreground">{images.length} of {maxFiles} images · {formatBytes(totalBytes)}</p>
          <p className="text-sm text-muted-foreground">Page 1 appears first in the PDF. Use the arrow buttons on a phone or sort the numbered sample files by name.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={toolbarButton} disabled={busy || images.length < 2} onClick={() => {
              updateImages([...images].sort((a, b) => byFilename.compare(a.file.name, b.file.name)), "Sorted images by filename.");
            }}>Sort by filename</button>
            <button type="button" className={toolbarButton} disabled={busy || images.length < 2} onClick={() => {
              updateImages([...images].reverse(), "Reversed the page order.");
            }}>Reverse order</button>
            <button type="button" className={toolbarButton} disabled={busy} onClick={clearAll}>Clear all</button>
          </div>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {images.map((image, index) => {
              const id = image.fingerprint;
              const sideways = image.rotation % 180 !== 0;
              const { name, size } = image.file;
              return (
                <li
                  key={id}
                  className={`min-w-0 overflow-hidden rounded-2xl border bg-background ${dropTarget === id ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
                  onDragOver={(event) => {
                    if (busy || !event.dataTransfer.types.includes(reorderType)) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    setDropTarget(id);
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(undefined);
                  }}
                  onDrop={(event) => {
                    if (!event.dataTransfer.types.includes(reorderType)) return;
                    event.preventDefault();
                    setDropTarget(undefined);
                    movePage(event.dataTransfer.getData(reorderType), index);
                  }}
                >
                  <div className="flex min-h-11 items-center justify-between border-b border-border px-3">
                    <span className="text-xs font-semibold">Page {index + 1}</span>
                    <span
                      draggable={!busy && images.length > 1}
                      title="Drag to reorder"
                      aria-hidden="true"
                      className="grid size-11 place-items-center text-muted-foreground sm:cursor-grab sm:active:cursor-grabbing"
                      onDragStart={(event) => {
                        event.dataTransfer.setData(reorderType, id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => setDropTarget(undefined)}
                    >
                      <GripVertical className="size-4" />
                    </span>
                  </div>
                  <div className="flex h-32 items-center justify-center overflow-hidden bg-muted p-2">
                    <Image
                      src={image.previewUrl}
                      alt=""
                      width={320}
                      height={320}
                      unoptimized
                      className={`${sideways ? "h-[min(100%,12rem)] w-28" : "h-full w-full"} object-contain`}
                      style={{ transform: `rotate(${image.rotation}deg)` }}
                    />
                  </div>
                  <div className="space-y-1 px-3 pt-3">
                    <p className="truncate text-sm font-medium" title={name}>{name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(size)} · {sideways ? image.height : image.width} × {sideways ? image.width : image.height} px
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-between px-2 py-1">
                    <PageAction label={`Move up page ${index + 1}`} disabled={busy || index === 0} onClick={() => movePage(id, index - 1)}><ArrowUp aria-hidden="true" className="size-4" /></PageAction>
                    <PageAction label={`Move down page ${index + 1}`} disabled={busy || index === images.length - 1} onClick={() => movePage(id, index + 1)}><ArrowDown aria-hidden="true" className="size-4" /></PageAction>
                    <PageAction label={`Rotate left page ${index + 1}`} disabled={busy} onClick={() => rotatePage(id, -90)}><RotateCcw aria-hidden="true" className="size-4" /></PageAction>
                    <PageAction label={`Rotate right page ${index + 1}`} disabled={busy} onClick={() => rotatePage(id, 90)}><RotateCw aria-hidden="true" className="size-4" /></PageAction>
                    <PageAction label={`Remove page ${index + 1}`} disabled={busy} onClick={() => removePage(image)}><Trash2 aria-hidden="true" className="size-4" /></PageAction>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );

  const sidebar = (
    <ToolSidebar title="PDF settings">
      <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 disabled:opacity-60 md:col-span-full md:grid-cols-2 lg:grid-cols-3">
        <legend className="sr-only">PDF settings</legend>
        <SettingSelect label="Page size" value={settings.pageSize} onChange={(v) => updateSetting("pageSize", v)} options={[
          ["a4", "A4"], ["a3", "A3"], ["a5", "A5"], ["letter", "US Letter"], ["legal", "US Legal"], ["original", "Original image dimensions"],
        ]} />
        <SettingSelect label="Orientation" value={settings.orientation} onChange={(v) => updateSetting("orientation", v)} options={[
          ["auto", "Auto (per image)"], ["portrait", "Portrait"], ["landscape", "Landscape"],
        ]} />
        <SettingSelect label="Page margins" value={settings.margin} onChange={(v) => updateSetting("margin", v)} options={[
          ["none", `None (${imagePdfMargins.none} mm)`], ["small", `Small (${imagePdfMargins.small} mm)`],
          ["medium", `Medium (${imagePdfMargins.medium} mm)`], ["large", `Large (${imagePdfMargins.large} mm)`],
        ]} />
        <SettingSelect label="Image fitting" value={settings.fit} onChange={(v) => updateSetting("fit", v)} options={[
          ["contain", "Fit to page"], ["cover", "Fill page (crop)"], ["original", "Original size (no upscaling)"],
        ]} />
        <div className="space-y-2">
          <SettingSelect label="Image quality" value={settings.quality} onChange={(v) => updateSetting("quality", v)} options={[
            ["original", "Original quality"], ["high", "High quality"], ["medium", "Medium quality"], ["low", "Low quality"],
          ]} />
          <p className="text-xs leading-relaxed text-muted-foreground">
            {settings.quality === "original"
              ? "Keeps full resolution. WebP and some images with camera orientation data are re-encoded. Page fitting and manual rotation use PDF layout."
              : `Limits the longest edge to ${imagePdfQuality[settings.quality].edge.toLocaleString("en-US")} px. Opaque images use JPEG and transparent images keep their alpha channel.`}
          </p>
        </div>
        <label className="block text-sm font-medium">
          PDF filename
          <input
            className={selectClass}
            type="text"
            maxLength={160}
            value={settings.outputFilename}
            onChange={(event) => updateSetting("outputFilename", event.target.value)}
            placeholder={defaultImagePdfFilename}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
      </fieldset>
      <div className="space-y-3 border-t border-border pt-6 md:col-span-full">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {images.length
              ? `${images.length} ${images.length === 1 ? "image" : "images"} · ${formatBytes(totalBytes)} → one PDF`
              : "Add images above to create your PDF."}
          </p>
          <div ref={convertAction} tabIndex={-1} className="w-full sm:w-72">
            <ProcessingButton
              label="Convert to PDF"
              loadingLabel="Creating PDF"
              isProcessing={progress !== null}
              progress={progress?.percent}
              disabled={busy || images.length === 0}
              onClick={convert}
              icon={FilePlus}
            />
          </div>
        </div>
        {progress && <p role="status" className="text-sm text-muted-foreground">{progress.message}</p>}
        {conversionError && <ToolError message={conversionError} onRetry={convert} onDismiss={() => setConversionError(undefined)} />}
      </div>
    </ToolSidebar>
  );

  return (
    <ToolPageLayout
      tool={metadata}
      layout="stacked"
      compactWorkspace
      workspaceContent={workspace}
      sidebarContent={sidebar}
      resultContent={result && (
        <section ref={resultSection} tabIndex={-1} aria-label="PDF conversion result">
          <ResultPanel
            result={result}
            title="Your PDF is ready"
            subtitle={`${result.itemCount} ${result.itemCount === 1 ? "image converted" : "images converted"} into ${result.pageCount} ${result.pageCount === 1 ? "page" : "pages"}. Open the PDF to verify page order and readability, then compare the file size with your upload limit.`}
            downloadLabel="Download PDF"
            previewLabel={navigator.pdfViewerEnabled ? "Preview PDF (new tab)" : undefined}
            resetLabel="Convert again"
            onReset={() => {
              clearResult();
              convertAction.current?.querySelector("button")?.focus();
            }}
          />
        </section>
      )}
    />
  );
}
