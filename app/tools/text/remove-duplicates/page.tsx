"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Copy,
  Check,
  Download,
  Trash2,
  ClipboardPaste,
  FileText,
  ShieldCheck,
  RotateCcw,
  Undo2,
  ArrowLeftRight,
  Filter,
  ListFilter,
  ArrowDownAZ,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  removeDuplicateLines,
  DEFAULT_OPTIONS,
  type DuplicateRemovalOptions,
  type MatchingMode,
  type RemovalStrategy,
  type EmptyLinesHandling,
  type SortOrder,
} from "@/src/components/tools/processors/text/duplicate-lines";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

const removeDuplicatesMetadata: ToolMetadata = {
  id: "duplicate-lines",
  name: "Remove Duplicate Lines",
  description:
    "Instantly detect and remove duplicate lines from lists and text documents. Configure matching sensitivity, retention order, and line sorting.",
  category: "Text",
  categoryHref: "/tools?category=Text",
  icon: Copy,
  badge: "Popular",
  privacyNote:
    "Your text is processed locally in your browser. It is not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Paste or enter your list",
      description:
        "Enter your text into the input panel on the left, paste from your clipboard, or load a sample list to test.",
    },
    {
      step: 2,
      title: "Customize matching & removal rules",
      description:
        "Select exact or case-insensitive matching, choose whether to keep the first or last occurrence, and configure empty lines handling.",
    },
    {
      step: 3,
      title: "Copy, download or reuse",
      description:
        "Copy your deduplicated list to clipboard, download it as a .txt file, or replace your input to chain further edits.",
    },
  ],
  features: [
    {
      title: "Flexible Matching",
      description:
        "Choose between strict exact matching or case-insensitive matching, with options to trim whitespace and collapse internal spacing.",
      icon: Filter,
    },
    {
      title: "3 Retention Strategies",
      description:
        "Keep the first occurrence, keep the last occurrence, or remove all duplicated lines to isolate truly unique entries.",
      icon: ListFilter,
    },
    {
      title: "Optional Sorting",
      description:
        "Preserve your document's original sequence or sort lines alphabetically in ascending (A–Z) or descending (Z–A) order.",
      icon: ArrowDownAZ,
    },
    {
      title: "Browser-Based Processing",
      description:
        "Deduplication executes entirely on your device with high-speed Set/Map indexing. Your text is never transmitted to any server.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "What is the difference between Keep First and Keep Last?",
      answer:
        "Keep First preserves the earliest occurrence of a line and discards any later duplicates. Keep Last discards earlier occurrences and keeps only the final occurrence, while maintaining the overall document flow.",
    },
    {
      question: "What does 'Remove all duplicates' do?",
      answer:
        "Remove all duplicates discards any line that appears more than once across your entire document, retaining only lines that are completely unique (singletons).",
    },
    {
      question: "Does trimming whitespace affect the output?",
      answer:
        "By default, trimming whitespace is used only for duplicate comparison, preserving your original indentation and spacing in the output. You can enable 'Output normalized lines' if you prefer cleaned, trimmed lines.",
    },
    {
      question: "Can I handle large lists with thousands of items?",
      answer:
        "Yes! The deduplication engine uses high-performance O(N) hash indexing capable of processing tens of thousands of lines in milliseconds directly inside your browser.",
    },
    {
      question: "Is my data stored or sent to a server?",
      answer:
        "No. All processing happens entirely in your local browser memory using JavaScript. Nothing is saved or sent to any server.",
    },
    { question: "Can I ignore case when matching repeated lines?", answer: "Use the case-insensitive matching option if differently capitalized entries should count as the same line." },
    { question: "Can I keep the original order?", answer: "Keep the original ordering option enabled. Review which occurrence will remain before copying the result." },
    { question: "Does it remove similar but differently spelled lines?", answer: "It matches lines using the selected settings. Review near-matches manually if they should refer to the same item." },
    { question: "Can I deduplicate a CSV by its email column?", answer: "Use Excel & CSV Data Cleaner when the matching key is a column rather than an entire line." },
    { question: "What should I check before replacing a source list?", answer: "Review examples that differ only in spaces or capitalization, and keep the original until you confirm no distinct entries were removed." },
  ],
};

// ---------------------------------------------------------------------------
// Sample text
// ---------------------------------------------------------------------------

const SAMPLE_TEXT = `apple
banana
orange
apple
grapes
banana
mango
pineapple
Orange
apple
strawberry
watermelon
grapes
kiwi
mango`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function downloadTextFile(text: string, filename = "deduplicated-lines.txt"): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function RemoveDuplicatesPage() {
  const [inputText, setInputText] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [pasteFailed, setPasteFailed] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // ── Configuration State ───────────────────────────────────────────────────
  const [matchingMode, setMatchingMode] = useState<MatchingMode>("exact");
  const [trimWhitespace, setTrimWhitespace] = useState(true);
  const [ignoreInternalSpaces, setIgnoreInternalSpaces] = useState(false);
  const [removalStrategy, setRemovalStrategy] = useState<RemovalStrategy>("keep-first");
  const [emptyLinesHandling, setEmptyLinesHandling] = useState<EmptyLinesHandling>("preserve");
  const [sortOrder, setSortOrder] = useState<SortOrder>("original");
  const [outputNormalizedLines, setOutputNormalizedLines] = useState(false);

  // ── Deduplication Processing ──────────────────────────────────────────────
  const options: DuplicateRemovalOptions = useMemo(
    () => ({
      matchingMode,
      trimWhitespace,
      ignoreInternalSpaces,
      removalStrategy,
      emptyLinesHandling,
      sortOrder,
      outputNormalizedLines,
    }),
    [
      matchingMode,
      trimWhitespace,
      ignoreInternalSpaces,
      removalStrategy,
      emptyLinesHandling,
      sortOrder,
      outputNormalizedLines,
    ]
  );

  const resultObservation = useMemo(
    () => measureToolResult(() => removeDuplicateLines(inputText, options)),
    [inputText, options]
  );
  const result = resultObservation.value;
  useToolResult("clean", resultObservation, inputText.length > 0 ? "complete" : false);

  const { output: outputText, stats } = result;
  const isEmpty = inputText === "";

  // ── Input line count ──────────────────────────────────────────────────────
  const inputLinesCount = useMemo(() => {
    if (!inputText) return 0;
    return inputText.split(/\r?\n/).length;
  }, [inputText]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const updateInputWithHistory = useCallback(
    (newText: string) => {
      setHistory((prev) => [...prev.slice(-10), inputText]);
      setInputText(newText);
    },
    [inputText]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setInputText(previous);
    inputRef.current?.focus();
  }, [history]);

  const handleSample = useCallback(() => {
    updateInputWithHistory(SAMPLE_TEXT);
    inputRef.current?.focus();
  }, [updateInputWithHistory]);

  const handlePaste = useCallback(async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      updateInputWithHistory(inputText + clipText);
      inputRef.current?.focus();
    } catch {
      setPasteFailed(true);
      setTimeout(() => setPasteFailed(false), 3000);
      inputRef.current?.focus();
    }
  }, [inputText, updateInputWithHistory]);

  const handleClear = useCallback(() => {
    if (
      inputText.length > 200 &&
      !window.confirm("Are you sure you want to clear all input text?")
    ) {
      return;
    }
    updateInputWithHistory("");
    inputRef.current?.focus();
  }, [inputText, updateInputWithHistory]);

  const handleReplaceInputWithOutput = useCallback(() => {
    if (!outputText || outputText === inputText) return;
    updateInputWithHistory(outputText);
    inputRef.current?.focus();
  }, [outputText, inputText, updateInputWithHistory]);

  const handleResetSettings = useCallback(() => {
    setMatchingMode(DEFAULT_OPTIONS.matchingMode);
    setTrimWhitespace(DEFAULT_OPTIONS.trimWhitespace);
    setIgnoreInternalSpaces(DEFAULT_OPTIONS.ignoreInternalSpaces);
    setRemovalStrategy(DEFAULT_OPTIONS.removalStrategy);
    setEmptyLinesHandling(DEFAULT_OPTIONS.emptyLinesHandling);
    setSortOrder(DEFAULT_OPTIONS.sortOrder);
    setOutputNormalizedLines(false);
  }, []);

  const handleCopy = useCallback(async () => {
    if (!outputText) return;
    try {
      await copyToolText(outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard permission failure
    }
  }, [outputText]);

  const handleDownload = useCallback(() => {
    if (!outputText) return;
    downloadTextFile(outputText, "cleaned-lines.txt");
  }, [outputText]);

  // ---------------------------------------------------------------------------
  // Sidebar Content: Configuration Panel
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Deduplication Options">
      <div className="flex flex-1 flex-col gap-5 text-xs">
        {/* Matching Mode */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Matching Sensitivity</label>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => setMatchingMode("exact")}
              className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                matchingMode === "exact"
                  ? "bg-card text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Exact Match
            </button>
            <button
              type="button"
              onClick={() => setMatchingMode("case-insensitive")}
              className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                matchingMode === "case-insensitive"
                  ? "bg-card text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Case-Insensitive
            </button>
          </div>
        </div>

        {/* Whitespace Normalization */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Whitespace Rules</label>
          <div className="space-y-1.5 rounded-xl border border-border bg-muted/20 p-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={trimWhitespace}
                onChange={(e) => setTrimWhitespace(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Trim leading & trailing spaces</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreInternalSpaces}
                onChange={(e) => setIgnoreInternalSpaces(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Collapse repeated internal spaces</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer pt-1 border-t border-border/50">
              <input
                type="checkbox"
                checked={outputNormalizedLines}
                onChange={(e) => setOutputNormalizedLines(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Output trimmed/normalized lines</span>
            </label>
          </div>
        </div>

        {/* Removal Strategy */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Removal Strategy</label>
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/20 p-1.5">
            {[
              { id: "keep-first", label: "Keep first occurrence", desc: "Drop subsequent duplicates" },
              { id: "keep-last", label: "Keep last occurrence", desc: "Drop earlier duplicates" },
              { id: "remove-all", label: "Remove all duplicates", desc: "Keep only unique lines" },
            ].map((strat) => (
              <label
                key={strat.id}
                className={`flex items-start gap-2.5 rounded-lg p-2 cursor-pointer transition-colors ${
                  removalStrategy === strat.id
                    ? "bg-card shadow-xs text-foreground font-medium"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                <input
                  type="radio"
                  name="removalStrategy"
                  checked={removalStrategy === strat.id}
                  onChange={() => setRemovalStrategy(strat.id as RemovalStrategy)}
                  className="mt-0.5 h-3.5 w-3.5 border-border text-primary focus:ring-primary/30"
                />
                <div className="flex flex-col">
                  <span>{strat.label}</span>
                  <span className="text-[10px] text-muted-foreground font-normal">
                    {strat.desc}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Empty Lines Handling */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Empty Lines</label>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/40 p-1">
            {[
              { id: "preserve", label: "Preserve" },
              { id: "remove", label: "Remove" },
              { id: "deduplicate", label: "Keep 1" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEmptyLinesHandling(opt.id as EmptyLinesHandling)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  emptyLinesHandling === opt.id
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sorting */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Sort Order</label>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/40 p-1">
            {[
              { id: "original", label: "Original" },
              { id: "asc", label: "A → Z" },
              { id: "desc", label: "Z → A" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortOrder(opt.id as SortOrder)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  sortOrder === opt.id
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reset Settings Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleResetSettings}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Settings</span>
          </button>
        </div>

        {/* Privacy notice */}
        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Your text is processed locally in your browser. It is not uploaded to iUseDaily.
          </span>
        </div>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace: Side-by-Side Input and Output
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="flex flex-1 flex-col gap-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleSample}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>Sample list</span>
          </button>
          <button
            type="button"
            onClick={handlePaste}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ClipboardPaste className="h-3.5 w-3.5 shrink-0" />
            <span>{pasteFailed ? "Denied" : "Paste"}</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={isEmpty}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>Clear</span>
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              title="Undo previous text change"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Undo2 className="h-3.5 w-3.5 shrink-0" />
              <span>Undo</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleReplaceInputWithOutput}
            disabled={!outputText || outputText === inputText}
            title="Replace input list with deduplicated output"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
            <span>Use as input</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Editor Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
        {/* Left: Input List */}
        <div className="flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
            <span className="text-xs font-semibold text-foreground">
              Input Lines
            </span>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <span>{inputLinesCount.toLocaleString()} lines</span>
              <span>&middot;</span>
              <span>{inputText.length.toLocaleString()} chars</span>
            </div>
          </div>
          <div className="relative flex-1 p-3">
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste or enter your list of lines here..."
              aria-label="Input lines for duplicate removal"
              spellCheck={false}
              className="h-full min-h-[360px] w-full resize-none bg-transparent font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Deduplicated Output */}
        <div className="flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-foreground">
                Deduplicated Output
              </span>
              {stats.removedLineCount > 0 && (
                <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                  -{stats.removedLineCount} lines
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <span>{stats.finalLineCount.toLocaleString()} lines</span>
              <span>&middot;</span>
              <span>{outputText.length.toLocaleString()} chars</span>
            </div>
          </div>
          <div className="relative flex-1 p-3 bg-muted/10">
            <textarea
              value={outputText}
              readOnly
              placeholder="Deduplicated output will appear here..."
              aria-label="Deduplicated lines output"
              spellCheck={false}
              className="h-full min-h-[360px] w-full resize-none bg-transparent font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
            />
          </div>

          {/* Output Bottom Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/20 px-4 py-2.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!outputText}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${
                copied
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!outputText}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Download .txt</span>
            </button>
          </div>
        </div>
      </div>

      {/* Results Statistics Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/20 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Original Lines
          </span>
          <span className="text-lg font-bold text-foreground">
            {stats.originalLineCount.toLocaleString()}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-primary/20 bg-primary/5 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
            Final Lines
          </span>
          <span className="text-lg font-bold text-primary">
            {stats.finalLineCount.toLocaleString()}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/20 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Removed Lines
          </span>
          <span className="text-lg font-bold text-foreground">
            {stats.removedLineCount.toLocaleString()}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/20 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Unique Lines
          </span>
          <span className="text-lg font-bold text-foreground">
            {stats.uniqueLineCount.toLocaleString()}
          </span>
        </div>
        <div className="col-span-2 sm:col-span-1 flex flex-col gap-0.5 rounded-xl border border-border bg-muted/20 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Duplicate Count
          </span>
          <span className="text-lg font-bold text-foreground">
            {stats.duplicateCount.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={removeDuplicatesMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
