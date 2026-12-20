"use client";

import React, { useEffect, useState, useRef } from "react";
import { UploadCloud, FolderOpen, AlertCircle, Loader2 } from "lucide-react";

export interface FileUploadProps {
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  maxFiles?: number;
  currentFileCount?: number;
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  isReading?: boolean;
  title?: string;
  supportingText?: string;
  acceptedTypesLabel?: string;
  className?: string;
  compact?: boolean;
  validateSelection?: boolean;
  browseLabel?: string;
  samples?: readonly { label: string; files: readonly { name: string; type: string }[] }[];
}

export function FileUpload({
  accept = "*",
  multiple = true,
  maxSizeMB = 50,
  maxFiles = 20,
  currentFileCount = 0,
  onFilesSelected,
  disabled = false,
  isReading = false,
  title = "Drag and drop your files here",
  supportingText = "or browse files from your device",
  acceptedTypesLabel,
  className = "",
  compact = false,
  validateSelection = true,
  browseLabel,
  samples,
}: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const sampleRequest = useRef<AbortController>(null);
  const blocked = disabled || isReading || isLoadingSample;
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => sampleRequest.current?.abort(), []);

  async function loadSample(sample: NonNullable<FileUploadProps["samples"]>[number]) {
    if (blocked || sampleRequest.current) return;
    const request = new AbortController();
    sampleRequest.current = request;
    setIsLoadingSample(true);
    setErrorMessage(null);
    try {
      const files = await Promise.all(sample.files.map(async ({ name, type }) => {
        const response = await fetch(`/samples/${name}`, { signal: request.signal });
        if (!response.ok) throw new Error("Sample file unavailable");
        return new File([await response.blob()], name, { type });
      }));
      if (request.signal.aborted) return;
      const valid = validateFiles(files);
      if (valid.length) onFilesSelected(valid);
    } catch {
      if (!request.signal.aborted) setErrorMessage("Could not load the sample. Try again or choose a file from your device.");
    } finally {
      sampleRequest.current = null;
      if (!request.signal.aborted) setIsLoadingSample(false);
    }
  }

  const validateFiles = (incomingList: FileList | File[]): File[] => {
    setErrorMessage(null);
    const valid: File[] = [];
    const incoming = Array.from(incomingList);
    if (!validateSelection) return incoming;
    const maxBytes = maxSizeMB * 1024 * 1024;

    // Check maximum files limit
    if (multiple && currentFileCount + incoming.length > maxFiles) {
      setErrorMessage(
        `You can only upload up to ${maxFiles} files in total. (${currentFileCount} already added, tried to add ${incoming.length}).`
      );
      return [];
    }

    if (!multiple && incoming.length > 1) {
      setErrorMessage("Only one file can be selected for this tool.");
      return [];
    }

    // Parse accepted extensions if provided (e.g. ".pdf, .png, image/*")
    const acceptedTokens = accept
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    for (const file of incoming) {
      // Validate file size
      if (file.size === 0) {
        setErrorMessage(`"${file.name}" is empty. Choose a file that contains data.`);
        return [];
      }
      if (file.size > maxBytes) {
        setErrorMessage(
          `"${file.name}" exceeds the maximum allowed size of ${maxSizeMB} MB.`
        );
        return [];
      }

      // Validate MIME/Extension if accept is not generic "*"
      if (accept !== "*" && acceptedTokens.length > 0) {
        const filename = file.name.toLowerCase();
        const fileType = file.type.toLowerCase();

        const matches = acceptedTokens.some((token) => {
          if (token.startsWith(".")) {
            return filename.endsWith(token);
          }
          if (token.endsWith("/*")) {
            return fileType.startsWith(token.slice(0, -1));
          }
          return fileType === token;
        });

        if (!matches) {
          setErrorMessage(
            `"${file.name}" is not an accepted file format (${accept}).`
          );
          return [];
        }
      }

      valid.push(file);
    }

    return valid;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (blocked) return;
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (blocked) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const validFiles = validateFiles(e.dataTransfer.files);
      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!blocked && e.target.files && e.target.files.length > 0) {
      const validFiles = validateFiles(e.target.files);
      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
      e.target.value = "";
    }
  };

  return (
    <div className={`flex h-full w-full flex-1 flex-col ${className}`}>
      <div
        className="flex flex-1"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept === "*" ? undefined : accept}
          multiple={multiple}
          onChange={handleInputChange}
          disabled={blocked}
          className="hidden"
        />
        <button
          type="button"
          disabled={blocked}
          onClick={() => fileInputRef.current?.click()}
          aria-busy={isReading}
          className={`group relative flex w-full flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${compact ? "min-h-40 p-4" : "min-h-[300px] p-8 sm:p-12"} ${
            disabled
              ? "cursor-not-allowed bg-muted/20 opacity-50"
              : isReading
              ? "cursor-wait bg-primary/5"
              : isDragOver
              ? "bg-primary/5 ring-4 ring-primary/10"
              : "cursor-pointer bg-card/50 hover:bg-muted/30"
          }`}
        >
          <span className={`grid place-items-center rounded-2xl bg-surface-blue text-primary shadow-sm dark:text-blue-300 ${compact ? "size-10" : "size-14"}`}>
            {isReading ? <Loader2 aria-hidden="true" className="size-7 motion-safe:animate-spin" /> :
              <UploadCloud aria-hidden="true" className="size-7" />}
          </span>
          <span className="mt-4 text-base font-semibold sm:text-lg">
            {isReading ? "Reading files…" : isDragOver ? "Drop your files here" : title}
          </span>
          <span className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
            {isReading ? "Checking file contents" : supportingText}
          </span>
          {!isReading && (
            <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-xs font-semibold text-white">
              <FolderOpen aria-hidden="true" className="size-4" />
              {browseLabel ?? "Browse Files"}
            </span>
          )}
          <span className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-muted-foreground">
            <span>{acceptedTypesLabel ?? (accept === "*" ? "All files" : accept.toUpperCase())}</span>
            <span aria-hidden="true">•</span>
            <span>Max {maxSizeMB} MB</span>
            {multiple && (
              <>
                <span aria-hidden="true">•</span>
                <span>Up to {maxFiles} files</span>
              </>
            )}
          </span>
        </button>
      </div>

      {samples?.length ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {samples.map((sample) => (
            <button key={sample.label} type="button" disabled={blocked} onClick={() => void loadSample(sample)}
              className="min-h-11 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50">
              {sample.label}
            </button>
          ))}
          {isLoadingSample && <span role="status" className="text-sm text-muted-foreground">Loading sample…</span>}
        </div>
      ) : null}

      {/* Error state message */}
      {errorMessage && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs font-medium text-destructive animate-in fade-in duration-200">
          <div role="alert" className="flex min-w-0 items-center gap-2.5">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            <span className="wrap-anywhere">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="shrink-0 text-destructive/80 hover:text-destructive hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}

export default FileUpload;
