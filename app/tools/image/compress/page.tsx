"use client";

import { analyticsFileFormat, beginToolOperation } from "@/src/lib/analytics";
import React, { useState, useRef, useEffect, useMemo } from "react";
import Image from "next/image";
import {
  FileImage,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Download,
  RotateCcw,
  AlertTriangle,
  Archive,
  Eye,
  Settings2,
  FileArchive,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  FileUpload,
  FileList,
  FilePreview,
  ProcessingButton,
  ToolError,
  type ToolFile,
  type ProcessingStatus,
} from "@/src/components/tools/shared";
import {
  compressImageBatch,
  inspectImageFile,
  type ImageCompressionBatchResult,
  type ImageInspection,
} from "@/src/components/tools/processors/image/compress-image";
import { formatBytes, triggerDownload } from "@/src/components/tools/processors/other/other-utils";

const imageCompressMetadata: ToolMetadata = {
  id: "image-compress",
  name: "Image Compressor",
  heading: "Compress Images Online",
  description:
    "Reduce JPG, PNG and WebP file sizes in your browser. Set a target size or adjust the image quality.",
  category: "Image",
  categoryHref: "/tools?category=Image",
  icon: FileImage,
  accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
  maxFiles: 30,
  maxFileSizeMB: 25,
  instructions: [
    {
      step: 1,
      title: "Upload your images",
      description:
        "Select one or multiple JPG, PNG, or WebP images from your device or drop them into the workspace.",
    },
    {
      step: 2,
      title: "Configure compression & format",
      description:
        "Select your desired compression quality, optional target file size in KB, output format, and max dimensions.",
    },
    {
      step: 3,
      title: "Compress and download",
      description:
        "Click Compress Images. Inspect before-and-after sizes and download individual files or a consolidated ZIP archive.",
    },
  ],
  features: [
    {
      title: "Browser-Based Processing",
      description:
        "Your photos and graphics are processed locally within your device browser memory. Nothing is ever sent to a remote server.",
      icon: ShieldCheck,
    },
    {
      title: "Transparency Support",
      description:
        "Preserves alpha channel transparency for PNG and WebP, and protects transparent images with clean background handling if converted to JPEG.",
      icon: Sparkles,
    },
    {
      title: "Batch Compression & ZIP Download",
      description:
        "Compress up to 30 images and download them together as a ZIP.",
      icon: Archive,
    },
  ],
  faqs: [
    {
      question: "How does PNG compression differ from JPEG and WebP?",
      answer:
        "PNG is a lossless raster format often used for screenshots and transparency. The quality slider applies to JPEG and WebP. Choose smaller dimensions or another supported format when a PNG is too large.",
    },
    {
      question: "What happens to transparent backgrounds if I select JPEG?",
      answer:
        "Because the JPEG specification has no concept of alpha transparency, transparent pixels will naturally be filled with a solid white background. If you want to keep transparency, keep the format as WebP or PNG.",
    },
    {
      question: "Can I compress images without changing their pixel dimensions?",
      answer:
        "Keep original dimensions enabled to preserve width and height. File size may stay the same or increase depending on the original and the output format.",
    },
    {
      question: "Is there a limit to how many images I can compress at once?",
      answer:
        "You can upload up to 30 images (up to 25 MB each) in a single session. They are processed efficiently one-by-one to avoid freezing your browser tab.",
    },
    { question: "How do I aim for a 50 KB upload cap?", answer: "Choose an output format accepted by the form, enable the target size limit and compare the actual download size. Reduce dimensions if needed." },
    { question: "Should I resize or compress first?", answer: "Set the required pixel dimensions first. Adjust compression afterward and inspect the result at full size." },
    { question: "Why is an attempted export bigger than the original?", answer: "The original may already be tightly compressed, or the selected output format may use more bytes. Keep the smaller version that meets the destination rules." },
    { question: "Which image details should I inspect after compression?", answer: "Look at small text, faces, edges and color gradients at full size. Compression artifacts are easiest to miss in a thumbnail." },
    { question: "Can I guarantee an exact number of bytes?", answer: "No. The target size option aims for a maximum rather than an exact byte count. The result depends on image content, dimensions and format." },
    { question: "Are my images sent for compression?", answer: "The browser decodes and encodes images locally. The download is created on your device." },
  ],
  privacyNote:
    "iUseDaily compresses images entirely in local browser memory. No photos, files, or metadata are ever transmitted to any external server.",
};

export default function ImageCompressPage() {
  const [files, setFiles] = useState<ToolFile[]>([]);
  const [inspections, setInspections] = useState<Map<string, ImageInspection>>(new Map());

  // Compression Options
  const [quality, setQuality] = useState<number>(80);
  const [useTargetSize, setUseTargetSize] = useState<boolean>(false);
  const [targetMaxKB, setTargetMaxKB] = useState<number>(200);
  const [maintainDimensions, setMaintainDimensions] = useState<boolean>(true);
  const [maxWidth, setMaxWidth] = useState<number>(1920);
  const [maxHeight, setMaxHeight] = useState<number>(1080);
  const [outputFormat, setOutputFormat] = useState<"original" | "image/jpeg" | "image/png" | "image/webp">("original");

  // Processing & State
  const [status, setStatus] = useState<ProcessingStatus>("idle");
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [batchResult, setBatchResult] = useState<ImageCompressionBatchResult | null>(null);
  const [previewFile, setPreviewFile] = useState<ToolFile | null>(null);
  const [isReadingFiles, setIsReadingFiles] = useState<boolean>(false);
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status === "success") resultsHeading.current?.focus();
  }, [status]);

  // Lifecycle Object URL tracking
  const activeUrlsRef = useRef<string[]>([]);

  const registerUrl = (url: string) => {
    activeUrlsRef.current.push(url);
    return url;
  };

  const revokeAllUrls = () => {
    activeUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore revocation errors
      }
    });
    activeUrlsRef.current = [];
  };

  useEffect(() => {
    return () => {
      revokeAllUrls();
    };
  }, []);

  // Handle file uploads & asynchronous inspection
  const handleFilesSelected = async (newIncomingFiles: File[]) => {
    if (newIncomingFiles.length === 0) return;

    setIsReadingFiles(true);
    setErrorMessage(null);

    const newToolFiles: ToolFile[] = [];
    const newInspections = new Map(inspections);

    for (const file of newIncomingFiles) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const previewUrl = registerUrl(URL.createObjectURL(file));

      const inspection = await inspectImageFile(file);
      newInspections.set(file.name, inspection);

      newToolFiles.push({
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        file,
        name: file.name,
        size: file.size,
        formattedSize: formatBytes(file.size),
        extension: ext,
        type: file.type || `image/${ext}`,
        status: inspection.isValid ? "ready" : "error",
        error: inspection.error,
        previewUrl,
        dimensions: inspection.isValid
          ? { width: inspection.width, height: inspection.height }
          : undefined,
      });
    }

    setInspections(newInspections);
    setFiles((prev) => [...prev, ...newToolFiles]);
    setIsReadingFiles(false);
  };

  // Remove individual file
  const handleRemoveFile = (id: string) => {
    setFiles((prev) => {
      const fileToRemove = prev.find((f) => f.id === id);
      if (fileToRemove?.previewUrl) {
        try {
          URL.revokeObjectURL(fileToRemove.previewUrl);
        } catch {
          // Ignore
        }
      }
      return prev.filter((f) => f.id !== id);
    });

    if (files.length <= 1) {
      handleReset();
    }
  };

  // Reset tool
  const handleReset = () => {
    revokeAllUrls();
    setFiles([]);
    setInspections(new Map());
    setStatus("idle");
    setProgress(undefined);
    setStatusMessage("");
    setBatchResult(null);
    setErrorMessage(null);
  };

  // Re-compress (keep files, return to settings)
  const handleReconfigure = () => {
    setStatus("idle");
    setProgress(undefined);
    setStatusMessage("");
    setBatchResult(null);
    setErrorMessage(null);
  };

  // Detect if any uploaded image contains transparency
  const hasAnyTransparentImages = useMemo(() => {
    return Array.from(inspections.values()).some((info) => info.hasTransparency);
  }, [inspections]);

  const isConvertingTransparentToJpeg =
    hasAnyTransparentImages && outputFormat === "image/jpeg";

  // Reorder files
  const handleReorderFiles = (fromIndex: number, toIndex: number) => {
    setFiles((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return updated;
    });
  };

  // Valid files
  const validFiles = files.filter((f) => f.status === "ready");
  const isProcessing = status === "processing";
  const canCompress = validFiles.length > 0 && !isProcessing && !isReadingFiles;

  // Execute batch compression
  const handleCompressImages = async () => {
    if (!canCompress) return;

    setStatus("processing");
    setProgress(5);
    setStatusMessage(`Preparing ${validFiles.length} images for compression...`);
    setErrorMessage(null);

    const tracking = beginToolOperation("compress", analyticsFileFormat(outputFormat.replace("image/", "")));
    try {
      const rawFiles = validFiles.map((vf) => vf.file);
      const res = await compressImageBatch(
        rawFiles,
        {
          quality,
          targetMaxKB: useTargetSize ? targetMaxKB : undefined,
          maintainDimensions,
          maxWidth: !maintainDimensions ? maxWidth : undefined,
          maxHeight: !maintainDimensions ? maxHeight : undefined,
          outputFormat,
          onProgress: (pct, _current, _total, msg) => {
            setProgress(pct);
            setStatusMessage(msg);
          },
        },
        inspections
      );

      // Register generated URLs for lifecycle cleanup
      res.items.forEach((item) => {
        registerUrl(item.compressedPreviewUrl);
      });
      if (res.zipUrl) {
        registerUrl(res.zipUrl);
      }

      setBatchResult(res);
      setStatus("success");
      tracking.complete();
      setProgress(100);
    } catch (err: unknown) {
      tracking.error();
      const msg = err instanceof Error ? err.message : "Image compression failed.";
      setErrorMessage(msg);
      setStatus("error");
      setProgress(undefined);
    }
  };

  // Workspace Main Content (Left Card)
  const workspaceContent = (
    <div className="flex h-full flex-1 flex-col space-y-6">
      {status === "success" && batchResult ? (
        <section aria-labelledby="compression-results" className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 id="compression-results" ref={resultsHeading} tabIndex={-1} className="flex scroll-mt-24 items-center gap-2 text-base font-semibold">
                <CheckCircle2 aria-hidden="true" className="size-5 text-emerald-600 dark:text-emerald-400" />
                Compression complete
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {batchResult.items.length} {batchResult.items.length === 1 ? "image" : "images"} ready to download
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {batchResult.zipUrl && (
                <a
                  href={batchResult.zipUrl}
                  download={batchResult.zipFileName}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  <FileArchive aria-hidden="true" className="size-4" />
                  Download ZIP
                </a>
              )}
              <button
                type="button"
                onClick={handleReconfigure}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium hover:bg-muted"
              >
                <Settings2 aria-hidden="true" className="size-4" />
                Adjust settings
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium hover:bg-muted"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Start over
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-2 rounded-xl bg-muted px-3 py-3 sm:gap-4 sm:px-4">
            <div>
              <dt className="text-xs text-muted-foreground">Original</dt>
              <dd className="mt-1 text-sm font-semibold">{formatBytes(batchResult.totalOriginalSize)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Output</dt>
              <dd className="mt-1 text-sm font-semibold">{formatBytes(batchResult.totalCompressedSize)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Size change</dt>
              <dd className="mt-1 text-sm font-semibold">
                {batchResult.totalReductionPercentage > 0 ? "−" : batchResult.totalReductionPercentage < 0 ? "+" : ""}
                {Math.abs(batchResult.totalReductionPercentage)}%
              </dd>
            </div>
          </dl>

          {(() => {
            const missed = batchResult.items.filter((item) => item.targetMet === false);
            if (!missed.length) return null;
            const target = formatBytes(missed[0].targetBytes ?? 0);
            return (
              <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                {missed.length === 1 ? "1 image is" : `${missed.length} images are`} still larger than the {target} target, even at the lowest quality tried.
                Set a smaller maximum width and height, choose JPG or WebP output (PNG is lossless and has no quality setting), or use a larger target.
              </div>
            );
          })()}

          <ul aria-label="Compressed images" className="divide-y rounded-xl border">
            {batchResult.items.map((item, index) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
              >
                {/* Left: Thumbnail & comparison */}
                <div className="flex min-w-0 items-center gap-3.5">
                  {/* Thumbnail preview */}
                  <button
                    type="button"
                    aria-label={`Preview compressed image ${index + 1}`}
                    onClick={() =>
                      setPreviewFile({
                        id: item.id,
                        file: item.originalFile,
                        name: item.compressedName,
                        size: item.compressedSize,
                        formattedSize: item.compressedFormattedSize,
                        extension: item.outputFormat.toLowerCase(),
                        type: `image/${item.outputFormat.toLowerCase()}`,
                        status: "ready",
                        previewUrl: item.compressedPreviewUrl,
                        dimensions: {
                          width: item.compressedWidth,
                          height: item.compressedHeight,
                        },
                      })
                    }
                    className="group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    title="Preview compressed image"
                  >
                    <Image
                      src={item.compressedPreviewUrl}
                      alt=""
                      width={64}
                      height={64}
                      unoptimized
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <Eye className="h-4 w-4 text-white" />
                    </div>
                  </button>

                  {/* Metadata text */}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="min-w-0 truncate text-sm font-semibold" title={item.compressedName}>
                        {item.compressedName}
                      </p>
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-mono font-bold text-muted-foreground">
                        {item.outputFormat}
                      </span>
                      {item.targetMet !== undefined && (
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${item.targetMet ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/10 text-amber-700 dark:text-amber-400"}`}>
                          {item.targetMet ? `Within ${formatBytes(item.targetBytes ?? 0)} target` : `Above ${formatBytes(item.targetBytes ?? 0)} target`}
                        </span>
                      )}
                      {item.convertedFromTransparent && (
                        <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                          White background
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      <span>
                        Original: <span className="line-through">{item.originalFormattedSize}</span>
                      </span>
                      <span className="font-semibold text-foreground">
                        New: {item.compressedFormattedSize}
                      </span>
                      <span>•</span>
                      <span>
                        {item.compressedWidth} × {item.compressedHeight} px
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Savings badge & download */}
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div>
                    {item.isSmaller ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        -{item.reductionPercentage}%
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                        {item.reductionPercentage < 0
                          ? `+${Math.abs(item.reductionPercentage)}%`
                          : "0%"}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => triggerDownload(item.downloadUrl, item.compressedName)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : files.length === 0 ? (
        /* Empty Upload Zone */
        <FileUpload
          accept={imageCompressMetadata.accept}
          multiple={true}
          maxSizeMB={imageCompressMetadata.maxFileSizeMB}
          maxFiles={imageCompressMetadata.maxFiles}
          onFilesSelected={handleFilesSelected}
          disabled={isProcessing}
          isReading={isReadingFiles}
          title="Drop your images here"
          supportingText="or select files from your device"
          acceptedTypesLabel="JPG, PNG, WebP"
          browseLabel="Choose images"
          compact
          className="flex-1"
        />
      ) : (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold">Images</h2>
          <FileList
            files={files}
            onRemoveFile={handleRemoveFile}
            onClearAll={handleReset}
            onReorderFiles={handleReorderFiles}
            onPreviewFile={setPreviewFile}
            disabled={isProcessing || isReadingFiles}
          />

          {files.length < (imageCompressMetadata.maxFiles ?? 30) && (
            <FileUpload
              accept={imageCompressMetadata.accept}
              multiple
              maxSizeMB={imageCompressMetadata.maxFileSizeMB}
              maxFiles={imageCompressMetadata.maxFiles}
              currentFileCount={files.length}
              onFilesSelected={handleFilesSelected}
              disabled={isProcessing}
              isReading={isReadingFiles}
              title="Add more images"
              supportingText="Drop files or choose them from your device"
              acceptedTypesLabel="JPG, PNG, WebP"
              browseLabel="Add images"
              compact
            />
          )}

          {errorMessage && (
            <ToolError
              message={errorMessage}
              onRetry={handleCompressImages}
              onDismiss={() => setErrorMessage(null)}
            />
          )}
        </div>
      )}

      {/* Modal File Preview */}
      {previewFile && (
        <FilePreview file={previewFile} onClose={() => setPreviewFile(null)} />
      )}
    </div>
  );

  const inputClass = "min-h-10 w-full rounded-lg border bg-background px-3 text-sm disabled:opacity-50";
  const sidebarContent = status === "success" && batchResult ? undefined : (
    <ToolSidebar title="Compression settings" className="max-sm:p-4">
      <fieldset disabled={isProcessing} className="min-w-0 space-y-4">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Output format</span>
          <select
            value={outputFormat}
            onChange={(event) => setOutputFormat(event.target.value as typeof outputFormat)}
            className={inputClass}
          >
            <option value="original">Keep original format</option>
            <option value="image/jpeg">JPG</option>
            <option value="image/png">PNG</option>
            <option value="image/webp">WebP</option>
          </select>
        </label>
        {isConvertingTransparentToJpeg && (
          <p role="status" className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
            JPG fills transparent areas with white. Choose PNG or WebP to keep transparency.
          </p>
        )}

        {outputFormat === "image/png" ? (
          <p className="text-xs text-muted-foreground">PNG is lossless. Use smaller dimensions to reduce file size.</p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="compression-quality" className="text-sm font-medium">Quality</label>
              <output htmlFor="compression-quality" className="text-sm font-semibold tabular-nums">{quality}%</output>
            </div>
            <input
              id="compression-quality"
              type="range"
              min="10"
              max="100"
              step="1"
              value={quality}
              onChange={(event) => setQuality(Number(event.target.value))}
              className="w-full accent-primary"
            />
            <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Quality presets">
              {([[60, "Low"], [80, "Good"], [90, "High"], [98, "Max"]] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setQuality(value)}
                  aria-pressed={quality === value}
                  className="min-h-9 rounded-lg border px-1 text-xs font-medium hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2.5 border-t pt-4">
          <label className="flex min-h-8 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={useTargetSize}
              onChange={(event) => setUseTargetSize(event.target.checked)}
              className="size-4 accent-primary"
            />
            Target file size
          </label>
          {useTargetSize && (
            <>
              <label className="block space-y-1.5">
                <span className="text-xs text-muted-foreground">Maximum size in KB</span>
                <input type="number" min="5" max="50000" step="5" value={targetMaxKB}
                  onChange={(event) => setTargetMaxKB(Number(event.target.value))} className={inputClass} />
              </label>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Common target sizes">
                {[20, 50, 100, 200, 500].map((kb) => (
                  <button key={kb} type="button" onClick={() => setTargetMaxKB(kb)} aria-pressed={targetMaxKB === kb}
                    className="min-h-9 rounded-lg border px-2 text-xs font-medium hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary">
                    {kb} KB
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">If an image misses the target, try smaller dimensions.</p>
            </>
          )}
        </div>

        <div className="space-y-2.5 border-t pt-4">
          <label className="flex min-h-8 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={maintainDimensions}
              onChange={(event) => setMaintainDimensions(event.target.checked)}
              className="size-4 accent-primary"
            />
            Keep original dimensions
          </label>
          {!maintainDimensions && (
            <div className="grid grid-cols-2 gap-2">
              <label className="block min-w-0 space-y-1.5">
                <span className="text-xs text-muted-foreground">Max width (px)</span>
                <input type="number" min="100" max="8000" step="50" value={maxWidth}
                  onChange={(event) => setMaxWidth(Number(event.target.value))} className={inputClass} />
              </label>
              <label className="block min-w-0 space-y-1.5">
                <span className="text-xs text-muted-foreground">Max height (px)</span>
                <input type="number" min="100" max="8000" step="50" value={maxHeight}
                  onChange={(event) => setMaxHeight(Number(event.target.value))} className={inputClass} />
              </label>
            </div>
          )}
        </div>
      </fieldset>

      <div className="space-y-2 border-t pt-4">
        <ProcessingButton
          label={validFiles.length > 1 ? `Compress ${validFiles.length} images` : "Compress image"}
          loadingLabel="Compressing images"
          isProcessing={isProcessing}
          progress={progress}
          disabled={!canCompress}
          onClick={handleCompressImages}
          icon={FileImage}
        />
        {isProcessing && statusMessage && (
          <p role="status" className="text-xs text-muted-foreground">{statusMessage}</p>
        )}
      </div>
    </ToolSidebar>
  );

  return (
    <ToolPageLayout
      tool={imageCompressMetadata}
      compactWorkspace
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
