"use client";

import { beginToolOperation, copyToolText } from "@/src/lib/analytics";
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import Image from "next/image";
import {
  FileInput,
  Copy,
  Check,
  Download,
  ChevronDown,
  ChevronUp,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Code2,
  FileText,
  RefreshCw,
  AlertTriangle,
  Loader2,
  ImageIcon,
  Layers,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  FileUpload,
  FilePreview,
  ProcessingButton,
  ToolError,
  type ToolFile,
  type ProcessingStatus,
} from "@/src/components/tools/shared";
import {
  convertImageBatch,
  type Base64Result,
  type Base64BatchResult,
} from "@/src/components/tools/processors/image/base64-image";
import {
  formatBytes,
  triggerDownload,
} from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

const imageBase64Metadata: ToolMetadata = {
  id: "image-base64",
  name: "Image to Base64",
  description:
    "Convert images into Base64 encoded text — perfect for embedding in HTML, CSS, or JSON.",
  category: "Image",
  categoryHref: "/tools?category=Image",
  icon: FileInput,
  badge: "Free",
  accept: "image/jpeg,image/png,image/webp,image/gif,image/svg+xml,.jpg,.jpeg,.png,.webp,.gif,.svg",
  maxFiles: 20,
  maxFileSizeMB: 10,
  privacyNote:
    "Your images are converted entirely in your browser. Files are never uploaded to iUseDaily servers.",
  instructions: [
    {
      step: 1,
      title: "Upload images",
      description:
        "Drop your JPG, PNG, WebP, GIF or SVG files onto the upload area, or click to browse. Up to 20 files, 10 MB each.",
    },
    {
      step: 2,
      title: "Convert",
      description:
        "Click 'Convert to Base64'. Each file is encoded locally using the browser's native APIs — your pixels never leave your device.",
    },
    {
      step: 3,
      title: "Copy or download",
      description:
        "Switch between Base64 and Data URL tabs for each image. Copy to clipboard or download as a .txt file. Use the HTML and CSS snippets to embed straight into your project.",
    },
  ],
  features: [
    {
      title: "Chunk-safe encoding",
      description:
        "Large files are encoded in 8 KB chunks, preventing stack-overflow errors that plague naive implementations.",
      icon: Code2,
    },
    {
      title: "SVG validation",
      description:
        "SVG files are parsed as XML and checked for <script> tags before acceptance. Markup is never injected into the page.",
      icon: ShieldCheck,
    },
    {
      title: "Magic-byte verification",
      description:
        "File headers are inspected beyond the filename extension so corrupted or misnamed files are caught early.",
      icon: FileText,
    },
    {
      title: "HTML & CSS snippets",
      description:
        "Ready-to-paste <img> and background-image snippets are generated alongside every Base64 output.",
      icon: Layers,
    },
  ],
  faqs: [
    {
      question: "What is Base64?",
      answer:
        "Base64 is a text encoding scheme that converts binary data (such as image bytes) into a string of printable ASCII characters. It is widely used to embed images directly inside HTML, CSS, JSON or email bodies without requiring separate network requests.",
    },
    {
      question: "What is the difference between Base64 and a Data URL?",
      answer:
        "A Data URL combines the MIME type prefix with the Base64 payload: `data:image/png;base64,<string>`. The Base64 string alone is just the encoded payload without the prefix. Use the Data URL when setting an `src` attribute; use the raw Base64 string when storing in a JSON field or passing to an API.",
    },
    {
      question: "Why is the encoded file larger than the original?",
      answer:
        "Base64 encoding increases file size by approximately 33% because every 3 bytes of binary data become 4 ASCII characters. This is an inherent property of the encoding scheme.",
    },
    {
      question: "Is it safe to use SVG files?",
      answer:
        "SVG files are XML documents that can embed JavaScript. This tool validates that uploaded SVGs are well-formed XML, have an <svg> root element, and contain no <script> tags before accepting them. SVG previews are served through isolated Blob URLs and are never injected as raw markup.",
    },
    {
      question: "Are my images uploaded anywhere?",
      answer:
        "No. All conversion happens in your browser using the FileReader and ArrayBuffer APIs. Nothing is sent to any server.",
    },
    { question: "When should I copy raw Base64 instead of a data URL?", answer: "Use raw Base64 when the receiving field already supplies the MIME type or data URL prefix. Use a full data URL where an image source expects one." },
    { question: "Why will an encoded image not display in my HTML?", answer: "Check for the correct MIME prefix and make sure the complete output was copied. A truncated string cannot decode correctly." },
    { question: "Is Base64 suitable for protecting a private image?", answer: "No. Anyone who receives the encoded text can decode it. Treat it as a copy of the image." },
    { question: "When is a separate image file preferable?", answer: "Use a separate file for large images or assets shared across several pages. The browser can cache the asset without repeating its encoded contents." },
    { question: "Will decoding restore quality lost earlier?", answer: "Base64 preserves bytes as supplied. It cannot improve the quality of an image that was already compressed." },
  ],
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type OutputTab = "base64" | "dataurl" | "html" | "css";

interface FileConversionState {
  status: "pending" | "converting" | "done" | "error";
  result?: Base64Result;
  error?: string;
}

type CopiedKey = string; // `${fileId}-${tab}`

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatFileId(id: string): string {
  return id;
}

function downloadText(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/** Scrollable monospace output box */
function CodeBox({
  content,
  maxLines = 6,
  expanded,
}: {
  content: string;
  maxLines?: number;
  expanded: boolean;
}) {
  const lineHeight = 1.5; // rem
  const style = expanded
    ? { maxHeight: "none" }
    : { maxHeight: `${maxLines * lineHeight}rem`, overflow: "hidden" };

  return (
    <div
      className="relative rounded-lg border border-border bg-muted/40 p-3"
      style={style}
    >
      <pre className="whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-foreground/80 select-all">
        {content}
      </pre>
    </div>
  );
}

/** Copy button with two-second confirmation tick */
function CopyButton({
  copied,
  onClick,
  label = "Copy",
  className = "",
}: {
  copied: boolean;
  onClick: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium transition-colors hover:bg-muted ${copied ? "text-emerald-500 border-emerald-500/40" : "text-muted-foreground"} ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{copied ? "Copied!" : label}</span>
    </button>
  );
}

/** Per-file result card */
function Base64Card({
  file,
  convState,
}: {
  file: ToolFile;
  convState: FileConversionState;
}) {
  const [tab, setTab] = useState<OutputTab>("base64");
  const [expanded, setExpanded] = useState(false);
  const [copiedKey, setCopiedKey] = useState<CopiedKey | null>(null);

  const result = convState.result;

  const copy = useCallback(
    async (content: string, key: CopiedKey) => {
      try {
        await copyToolText(content);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
      } catch {
        // Clipboard API blocked — fallback: select text
      }
    },
    []
  );

  const tabContent = useMemo((): string => {
    if (!result) return "";
    switch (tab) {
      case "base64":
        return result.base64;
      case "dataurl":
        return result.dataUrl;
      case "html":
        return result.htmlSnippet;
      case "css":
        return result.cssSnippet;
    }
  }, [result, tab]);

  const tabLabel = useMemo((): string => {
    switch (tab) {
      case "base64":
        return "Base64";
      case "dataurl":
        return "Data URL";
      case "html":
        return "HTML";
      case "css":
        return "CSS";
    }
  }, [tab]);

  const downloadFilename = useMemo((): string => {
    const base = file.name.replace(/\.[^/.]+$/, "");
    switch (tab) {
      case "base64":
        return `${base}.base64.txt`;
      case "dataurl":
        return `${base}.dataurl.txt`;
      case "html":
        return `${base}.html.txt`;
      case "css":
        return `${base}.css.txt`;
    }
  }, [file.name, tab]);

  const isCopied = (key: CopiedKey) => copiedKey === key;

  const TABS: { id: OutputTab; label: string }[] = [
    { id: "base64", label: "Base64" },
    { id: "dataurl", label: "Data URL" },
    { id: "html", label: "HTML" },
    { id: "css", label: "CSS" },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Card header */}
      <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-3">
        {/* Thumbnail */}
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-neutral-100 dark:bg-neutral-800">
          {file.previewUrl ? (
            <Image
              src={file.previewUrl}
              alt=""
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ImageIcon className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* File metadata */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-foreground">
            {file.name}
          </p>
          <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
            <span>{file.type || result?.mimeType || "—"}</span>
            {result?.dimensions && (
              <span>
                {result.dimensions.width} × {result.dimensions.height}
              </span>
            )}
            <span>{file.formattedSize}</span>
            {result && (
              <span className="text-amber-700 dark:text-amber-400">
                → {result.encodedFormattedSize} encoded
              </span>
            )}
          </div>
        </div>

        {/* Status badge */}
        <div className="shrink-0">
          {convState.status === "converting" && (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          )}
          {convState.status === "done" && !convState.error && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-emerald-500/10 px-2 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              Done
            </span>
          )}
          {(convState.status === "error" || convState.error) && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-destructive/10 px-2 text-[10px] font-semibold text-destructive">
              <AlertTriangle className="h-3 w-3" />
              Error
            </span>
          )}
        </div>
      </div>

      {/* Error state */}
      {(convState.status === "error" || convState.error) && (
        <div className="flex items-start gap-2 p-4 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {convState.error || result?.svgError || "Conversion failed."}
          </span>
        </div>
      )}

      {/* Success output */}
      {convState.status === "done" && result && !convState.error && result.base64 && (
        <div className="space-y-3 p-4">
          {/* Tab selector */}
          <div className="flex flex-wrap gap-1">
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`h-7 rounded-lg px-3 text-[11px] font-medium transition-colors ${
                  tab === id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "border border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
            {(tab === "base64" || tab === "dataurl") && (
              <>
                <span>
                  <strong className="text-foreground">
                    {tabContent.length.toLocaleString()}
                  </strong>{" "}
                  characters
                </span>
                <span>
                  <strong className="text-foreground">
                    {result.encodedFormattedSize}
                  </strong>{" "}
                  encoded size
                </span>
                <span>MIME: {result.mimeType}</span>
              </>
            )}
            {tab === "html" && (
              <span className="text-muted-foreground">
                Paste inside any HTML file to embed without a network request.
              </span>
            )}
            {tab === "css" && (
              <span className="text-muted-foreground">
                Replace <code>.element</code> with your actual selector.
              </span>
            )}
          </div>

          {/* Code output */}
          <CodeBox content={tabContent} expanded={expanded} />

          {/* Show more / less */}
          {tabContent.length > 500 && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="flex items-center gap-1 text-[11px] text-primary hover:underline"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-3 w-3" /> Show less
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" /> Show all{" "}
                  {tabContent.length.toLocaleString()} characters
                </>
              )}
            </button>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2">
            <CopyButton
              copied={isCopied(`${formatFileId(file.id)}-${tab}`)}
              onClick={() =>
                copy(
                  tabContent,
                  `${formatFileId(file.id)}-${tab}`
                )
              }
              label={`Copy ${tabLabel}`}
            />
            <button
              type="button"
              onClick={() => downloadText(tabContent, downloadFilename)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Download .txt</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page component
// ---------------------------------------------------------------------------

export default function ImageBase64Page() {
  // ── State ─────────────────────────────────────────────────────────────────
  const [files, setFiles] = useState<ToolFile[]>([]);
  const [isReadingFiles, setIsReadingFiles] = useState(false);
  const [status, setStatus] = useState<ProcessingStatus>("idle");
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [batchResult, setBatchResult] = useState<Base64BatchResult | null>(null);
  const [convStates, setConvStates] = useState<Record<string, FileConversionState>>({});
  const [previewFile, setPreviewFile] = useState<ToolFile | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const activeUrlsRef = useRef<string[]>([]);

  // ── URL lifecycle ─────────────────────────────────────────────────────────
  const registerUrl = (url: string) => {
    activeUrlsRef.current.push(url);
    return url;
  };

  const revokeAllUrls = useCallback(() => {
    activeUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    });
    activeUrlsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      revokeAllUrls();
    };
  }, [revokeAllUrls]);

  // ── File upload ───────────────────────────────────────────────────────────
  const handleFilesSelected = async (newIncomingFiles: File[]) => {
    if (newIncomingFiles.length === 0) return;
    setIsReadingFiles(true);
    setErrorMessage(null);

    const newToolFiles: ToolFile[] = [];

    for (const file of newIncomingFiles) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
      const previewUrl = registerUrl(URL.createObjectURL(file));
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      newToolFiles.push({
        id,
        file,
        name: file.name,
        size: file.size,
        formattedSize: formatBytes(file.size),
        extension: ext,
        type: file.type || `image/${ext}`,
        status: "ready",
        previewUrl,
      });
    }

    setFiles((prev) => [...prev, ...newToolFiles]);
    setIsReadingFiles(false);
  };

  // ── Remove file ───────────────────────────────────────────────────────────
  const handleRemoveFile = (id: string) => {
    setFiles((prev) => {
      const fileToRemove = prev.find((f) => f.id === id);
      if (fileToRemove?.previewUrl) {
        try {
          URL.revokeObjectURL(fileToRemove.previewUrl);
        } catch {
          // ignore
        }
        activeUrlsRef.current = activeUrlsRef.current.filter(
          (u) => u !== fileToRemove.previewUrl
        );
      }
      const remaining = prev.filter((f) => f.id !== id);
      if (remaining.length === 0) handleReset();
      return remaining;
    });

    // Also remove from convStates
    setConvStates((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  // ── Clear all ─────────────────────────────────────────────────────────────
  const handleClearAll = () => {
    revokeAllUrls();
    setFiles([]);
    setConvStates({});
    setBatchResult(null);
    setStatus("idle");
    setProgress(undefined);
    setStatusMessage("");
    setErrorMessage(null);
    setCopiedAll(false);
  };

  // ── Reset ─────────────────────────────────────────────────────────────────
  const handleReset = () => {
    revokeAllUrls();
    setFiles([]);
    setConvStates({});
    setBatchResult(null);
    setStatus("idle");
    setProgress(undefined);
    setStatusMessage("");
    setErrorMessage(null);
    setCopiedAll(false);
  };

  // ── Conversion ────────────────────────────────────────────────────────────
  const handleConvert = async () => {
    const validFiles = files.filter((f) => f.status !== "error");
    if (validFiles.length === 0) return;

    setStatus("processing");
    setProgress(0);
    setErrorMessage(null);
    setBatchResult(null);

    // Initialise states
    const initialStates: Record<string, FileConversionState> = {};
    validFiles.forEach((f) => {
      initialStates[f.id] = { status: "converting" };
    });
    setConvStates(initialStates);

    const tracking = beginToolOperation("encode");
    try {
      const result = await convertImageBatch(
        validFiles.map((f) => ({ id: f.id, file: f.file })),
        {
          onProgress: (percent, _idx, _total, msg) => {
            setProgress(percent);
            setStatusMessage(msg);
          },
        }
      );

      // Build per-file states
      const nextStates: Record<string, FileConversionState> = {};
      for (const item of result.items) {
        if (item.svgError || item.base64 === "") {
          nextStates[item.id] = {
            status: "error",
            error: item.svgError ?? "Conversion failed.",
            result: item,
          };
        } else {
          nextStates[item.id] = {
            status: "done",
            result: item,
          };
        }
      }
      setConvStates(nextStates);
      setBatchResult(result);
      setStatus("success");
      const hasFailures = result.items.some(({ base64, svgError }) => svgError || base64 === "");
      if (!hasFailures) tracking.complete();
      else tracking.error(result.items.some(({ base64, svgError }) => base64 && !svgError) ? "partial_failure" : "processing_failed");
      setProgress(100);
    } catch (err) {
      tracking.error();
      setStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Conversion failed unexpectedly."
      );
    }
  };

  // ── Copy-all Base64 ───────────────────────────────────────────────────────
  const handleCopyAll = async () => {
    if (!batchResult) return;
    const lines = batchResult.items
      .filter((it) => it.base64)
      .map((it) => `/* ${it.name} */\n${it.base64}`)
      .join("\n\n");
    try {
      await copyToolText(lines);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // ignore
    }
  };

  // ── Derived ───────────────────────────────────────────────────────────────
  const validFiles = useMemo(() => files.filter((f) => f.status !== "error"), [files]);
  const isProcessing = status === "processing";
  const hasResults = status === "success" && batchResult !== null;
  const successCount = batchResult
    ? batchResult.items.filter((it) => it.base64).length
    : 0;

  // ---------------------------------------------------------------------------
  // Sidebar
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Conversion Options">
      {/* Privacy notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-emerald-700 dark:text-emerald-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong>100% local.</strong> Your images are converted in your browser
          and are never uploaded to our servers.
        </span>
      </div>

      {/* File summary */}
      {files.length > 0 && (
        <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs space-y-2">
          <p className="font-semibold text-foreground">Summary</p>
          <div className="flex justify-between text-muted-foreground">
            <span>Files selected</span>
            <span className="font-medium text-foreground">{files.length}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Total size</span>
            <span className="font-medium text-foreground">
              {formatBytes(files.reduce((acc, f) => acc + f.size, 0))}
            </span>
          </div>
          {hasResults && (
            <>
              <div className="flex justify-between text-muted-foreground">
                <span>Converted</span>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {successCount} / {batchResult!.items.length}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Encoded size</span>
                <span className="font-medium text-foreground">
                  {formatBytes(batchResult!.totalEncodedSize)}
                </span>
              </div>
            </>
          )}
        </div>
      )}

      {/* What you get */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-foreground">Output per image</p>
        {[
          { label: "Base64 string", desc: "Raw encoded payload" },
          { label: "Data URL", desc: "data:<mime>;base64,…" },
          { label: "HTML snippet", desc: "<img src='…' />" },
          { label: "CSS snippet", desc: "background-image: url(…)" },
        ].map(({ label, desc }) => (
          <div key={label} className="flex items-start gap-2 text-xs">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              <strong className="text-foreground">{label}</strong>
              <span className="ml-1 text-muted-foreground">{desc}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Convert button */}
      <ProcessingButton
        label="Convert to Base64"
        loadingLabel="Converting"
        isProcessing={isProcessing}
        progress={progress}
        disabled={validFiles.length === 0 || isProcessing}
        onClick={handleConvert}
        icon={FileInput}
      />

      {/* Copy-all (shown after success) */}
      {hasResults && successCount > 1 && (
        <button
          type="button"
          onClick={handleCopyAll}
          className={`flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors ${
            copiedAll
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          {copiedAll ? (
            <>
              <Check className="h-4 w-4" /> Copied all!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" /> Copy All Base64
            </>
          )}
        </button>
      )}

      {/* Reset */}
      {files.length > 0 && (
        <button
          type="button"
          onClick={handleReset}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-border text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Start over
        </button>
      )}
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="flex flex-1 flex-col gap-4">
      {/* Global error */}
      {errorMessage && (
        <ToolError message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      )}

      {/* Empty state: upload zone */}
      {files.length === 0 ? (
        <FileUpload
          accept={imageBase64Metadata.accept}
          multiple
          maxSizeMB={imageBase64Metadata.maxFileSizeMB}
          maxFiles={imageBase64Metadata.maxFiles}
          onFilesSelected={handleFilesSelected}
          disabled={isProcessing}
          isReading={isReadingFiles}
          title="Drop your images here"
          supportingText="or browse to select from your device"
          acceptedTypesLabel="JPG, PNG, WebP, GIF, SVG (up to 20 files, 10 MB each)"
          className="flex-1"
        />
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          {/* Uploaded file list */}
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">
                  {files.length} image{files.length !== 1 ? "s" : ""} selected
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatBytes(files.reduce((acc, f) => acc + f.size, 0))}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {files.length > 1 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-[11px] font-medium text-muted-foreground hover:text-destructive transition-colors"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>

            {/* File rows */}
            <div className="divide-y divide-border">
              {files.map((f, idx) => {
                const cs = convStates[f.id];
                return (
                  <div
                    key={f.id}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    {/* Thumbnail */}
                    <button
                      type="button"
                      onClick={() => setPreviewFile(f)}
                      aria-label={`Open preview for image ${idx + 1}`}
                      className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-neutral-100 dark:bg-neutral-800 hover:opacity-80 transition-opacity"
                    >
                      {f.previewUrl ? (
                        <Image
                          src={f.previewUrl}
                          alt=""
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </button>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">
                        {f.name}
                      </p>
                      <div className="flex flex-wrap gap-x-2 text-[10px] text-muted-foreground">
                        <span>{f.type || "image/*"}</span>
                        <span>{f.formattedSize}</span>
                        {f.dimensions && (
                          <span>
                            {f.dimensions.width} × {f.dimensions.height}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Status */}
                    <div className="shrink-0">
                      {!cs && (
                        <span className="text-[10px] text-muted-foreground">
                          Pending
                        </span>
                      )}
                      {cs?.status === "converting" && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                      )}
                      {cs?.status === "done" && !cs.error && (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      )}
                      {cs?.status === "error" && (
                        <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                      )}
                    </div>

                    {/* Remove */}
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(f.id)}
                      disabled={isProcessing}
                      title="Remove file"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Add more */}
            {files.length < (imageBase64Metadata.maxFiles ?? 20) && (
              <div className="border-t border-border px-4 py-2">
                <FileUpload
                  accept={imageBase64Metadata.accept}
                  multiple
                  maxSizeMB={imageBase64Metadata.maxFileSizeMB}
                  maxFiles={imageBase64Metadata.maxFiles ?? 20}
                  currentFileCount={files.length}
                  onFilesSelected={handleFilesSelected}
                  disabled={isProcessing}
                  isReading={isReadingFiles}
                  title="Add more images"
                  supportingText=""
                  acceptedTypesLabel=""
                  className="min-h-[72px]"
                />
              </div>
            )}
          </div>

          {/* Results: per-file Base64 cards */}
          {hasResults && (
            <div className="space-y-3">
              {/* Results header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-sm font-semibold text-foreground">
                    {successCount} image{successCount !== 1 ? "s" : ""} converted
                  </span>
                </div>
              </div>

              {/* Cards */}
              {batchResult!.items.map((item) => {
                const f = files.find((fl) => fl.id === item.id);
                if (!f) return null;
                const cs = convStates[item.id] ?? { status: "done", result: item };
                return (
                  <Base64Card key={item.id} file={f} convState={cs} />
                );
              })}
            </div>
          )}

          {/* Processing progress bar */}
          {isProcessing && progress !== undefined && (
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{statusMessage}</span>
                <span className="font-medium text-foreground">
                  {Math.round(progress)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* File Preview modal */}
      <FilePreview
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );

  return (
    <>
      <ToolPageLayout
        tool={imageBase64Metadata}
        workspaceContent={workspaceContent}
        sidebarContent={sidebarContent}
      />
    </>
  );
}
