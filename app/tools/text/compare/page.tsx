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
  GitCompare,
  Copy,
  Check,
  Download,
  Trash2,
  ClipboardPaste,
  FileText,
  ShieldCheck,
  RotateCcw,
  ArrowLeftRight,
  SlidersHorizontal,
  FileCode,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  compareTexts,
  buildComparisonReport,
  DEFAULT_COMPARE_SETTINGS,
  EMPTY_COMPARE_RESULT,
  type CompareSettings,
  type DiffMode,
  type CompareResult,
} from "@/src/components/tools/processors/text/text-compare";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

const textCompareMetadata: ToolMetadata = {
  id: "text-compare",
  name: "Text Compare",
  description:
    "Compare two text documents side by side. Inspect line, word, and character differences with real-time statistics, similarity scoring, and unified patch generation.",
  category: "Text",
  categoryHref: "/tools?category=Text",
  icon: GitCompare,
  badge: "Popular",
  privacyNote:
    "Your text is compared locally in your browser. It is not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Paste or enter your texts",
      description:
        "Input your original document on the left and your modified document on the right, or click Sample to see an example.",
    },
    {
      step: 2,
      title: "Select comparison mode & settings",
      description:
        "Switch between line-by-line, word-level, or character-level comparison, and toggle case sensitivity or whitespace rules.",
    },
    {
      step: 3,
      title: "Review diff & export results",
      description:
        "Inspect highlighted additions and removals, check similarity percentage, copy diff reports, or download unified patches.",
    },
  ],
  features: [
    {
      title: "3 Comparison Modes",
      description:
        "Side-by-side aligned line diff, inline word-level diff, and fine-grained character-by-character comparison.",
      icon: GitCompare,
    },
    {
      title: "Sørensen-Dice Similarity",
      description:
        "Calculates an exact mathematical similarity percentage based on character overlap, not an opaque AI estimate.",
      icon: SlidersHorizontal,
    },
    {
      title: "Unified Diff & Patch Export",
      description:
        "Download standard unified diff patch files (.patch) compatible with Git and command-line patch utilities.",
      icon: FileCode,
    },
    {
      title: "Browser-Based Processing",
      description:
        "All text comparison executes locally inside your browser memory using Myers' algorithm. Zero data leaves your device.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "How is the similarity score calculated?",
      answer:
        "Similarity is calculated mathematically using the Sørensen–Dice coefficient on character matches: 2 × (Matched Characters) / (Original Characters + Modified Characters) × 100%. It measures exact character overlap and is not an arbitrary or AI-generated score.",
    },
    {
      question: "What is the difference between Line, Word, and Character modes?",
      answer:
        "Line mode displays a familiar side-by-side view with aligned line numbers, ideal for documents, prose, and source code. Word mode highlights replaced or modified words inline. Character mode compares text down to individual letters and punctuation marks.",
    },
    {
      question: "Does ignoring case change my text?",
      answer:
        "No. Comparison settings only affect how differences are matched by the algorithm. The original casing and formatting of your text is preserved in the view.",
    },
    {
      question: "Can I download a standard Git patch?",
      answer:
        "Yes! Click 'Download .patch' to download a standard unified diff file that can be applied using Git or the command-line 'patch' tool.",
    },
    {
      question: "Is there a limit on text size?",
      answer:
        "The comparison engine runs on high-performance native JavaScript structures, easily processing documents with thousands of lines directly inside your browser memory.",
    },
    { question: "Can I check only the paragraphs that matter?", answer: "Yes. Paste the same section from both versions so unrelated changes elsewhere do not clutter the view." },
    { question: "Which comparison mode is best for a typo inside a word?", answer: "Character mode highlights individual letters. Word mode works better when you want to scan phrase changes." },
    { question: "Why do copied lines appear changed when they look the same?", answer: "Text can contain different line endings, tabs, nonbreaking spaces or punctuation. Inspect a character-level view or adjust your whitespace settings." },
    { question: "Does a high similarity score mean both versions say the same thing?", answer: "No. Even one word can change meaning. Review highlighted changes in context before approving a revision." },
    { question: "Are pasted drafts uploaded?", answer: "The comparison runs in your browser. Only share a copy or patch when you choose to export or send it." },
  ],
};

// ---------------------------------------------------------------------------
// Sample texts
// ---------------------------------------------------------------------------

const SAMPLE_ORIGINAL = `The quick brown fox jumps over the lazy dog.
It was a bright, cold day in April, and the clocks were striking thirteen.
Far out in the uncharted backwaters of the Galaxy lies a small yellow sun.
This paragraph contains an extra line that will be deleted.
Thank you for using iUseDaily text tools!`;

const SAMPLE_MODIFIED = `The fast brown fox jumps over the sleepy dog.
It was a bright, cold day in April, and the clocks were striking thirteen.
Far out in the uncharted backwaters of the Galaxy lies a small, unregarded yellow sun.
Thank you for using iUseDaily text tools!
Enjoy clean, private, and instant in-browser document processing.`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function downloadText(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function TextComparePage() {
  const [originalText, setOriginalText] = useState("");
  const [modifiedText, setModifiedText] = useState("");

  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const [copiedModified, setCopiedModified] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const [origPasteFailed, setOrigPasteFailed] = useState(false);
  const [modPasteFailed, setModPasteFailed] = useState(false);

  const origInputRef = useRef<HTMLTextAreaElement>(null);
  const modInputRef = useRef<HTMLTextAreaElement>(null);

  // ── Settings State ────────────────────────────────────────────────────────
  const [mode, setMode] = useState<DiffMode>("lines");
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreBlankLines, setIgnoreBlankLines] = useState(false);
  const [trimWhitespace, setTrimWhitespace] = useState(false);
  const [normalizeLineEndings, setNormalizeLineEndings] = useState(true);
  const [ignorePunctuation, setIgnorePunctuation] = useState(false);

  const settings: CompareSettings = useMemo(
    () => ({
      mode,
      caseSensitive,
      ignoreWhitespace,
      ignoreBlankLines,
      trimWhitespace,
      normalizeLineEndings,
      ignorePunctuation,
    }),
    [
      mode,
      caseSensitive,
      ignoreWhitespace,
      ignoreBlankLines,
      trimWhitespace,
      normalizeLineEndings,
      ignorePunctuation,
    ]
  );

  // ── Comparison Execution ──────────────────────────────────────────────────
  const resultObservation = useMemo(() => measureToolResult(() => {
    if (!originalText && !modifiedText) {
      return EMPTY_COMPARE_RESULT;
    }
    return compareTexts(originalText, modifiedText, settings);
  }), [originalText, modifiedText, settings]);
  const result: CompareResult = resultObservation.value;
  useToolResult("compare", resultObservation, originalText.length > 0 || modifiedText.length > 0 ? "complete" : false);

  const { stats, alignedRows, inlineChunks, unifiedPatch } = result;

  // ── Actions ────────────────────────────────----------------───────────────
  const handleLoadSample = useCallback(() => {
    setOriginalText(SAMPLE_ORIGINAL);
    setModifiedText(SAMPLE_MODIFIED);
  }, []);

  const handleSwap = useCallback(() => {
    setOriginalText(modifiedText);
    setModifiedText(originalText);
  }, [originalText, modifiedText]);

  const handleClearAll = useCallback(() => {
    if (
      (originalText.length > 200 || modifiedText.length > 200) &&
      !window.confirm("Are you sure you want to clear both text editors?")
    ) {
      return;
    }
    setOriginalText("");
    setModifiedText("");
    origInputRef.current?.focus();
  }, [originalText, modifiedText]);

  const handleResetSettings = useCallback(() => {
    setMode(DEFAULT_COMPARE_SETTINGS.mode);
    setCaseSensitive(DEFAULT_COMPARE_SETTINGS.caseSensitive);
    setIgnoreWhitespace(DEFAULT_COMPARE_SETTINGS.ignoreWhitespace);
    setIgnoreBlankLines(DEFAULT_COMPARE_SETTINGS.ignoreBlankLines);
    setTrimWhitespace(DEFAULT_COMPARE_SETTINGS.trimWhitespace);
    setNormalizeLineEndings(DEFAULT_COMPARE_SETTINGS.normalizeLineEndings);
    setIgnorePunctuation(DEFAULT_COMPARE_SETTINGS.ignorePunctuation);
  }, []);

  const handlePasteOriginal = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      setOriginalText((prev) => prev + text);
    } catch {
      setOrigPasteFailed(true);
      setTimeout(() => setOrigPasteFailed(false), 3000);
      origInputRef.current?.focus();
    }
  }, []);

  const handlePasteModified = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      setModifiedText((prev) => prev + text);
    } catch {
      setModPasteFailed(true);
      setTimeout(() => setModPasteFailed(false), 3000);
      modInputRef.current?.focus();
    }
  }, []);

  const handleCopyOriginal = useCallback(async () => {
    if (!originalText) return;
    try {
      await navigator.clipboard.writeText(originalText);
      setCopiedOriginal(true);
      setTimeout(() => setCopiedOriginal(false), 2000);
    } catch {
      // ignore
    }
  }, [originalText]);

  const handleCopyModified = useCallback(async () => {
    if (!modifiedText) return;
    try {
      await navigator.clipboard.writeText(modifiedText);
      setCopiedModified(true);
      setTimeout(() => setCopiedModified(false), 2000);
    } catch {
      // ignore
    }
  }, [modifiedText]);

  const handleCopySummary = useCallback(async () => {
    const summary = `Text Comparison Summary:
Similarity: ${stats.similarityPercentage}%
Original: ${stats.originalWords} words, ${stats.originalChars} chars
Modified: ${stats.modifiedWords} words, ${stats.modifiedChars} chars
Additions: ${stats.addedCount}
Removals: ${stats.removedCount}
Changed Lines: ${stats.changedLines}`;
    try {
      await copyToolText(summary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore
    }
  }, [stats]);

  const handleDownloadPatch = useCallback(() => {
    if (!unifiedPatch) return;
    downloadText(unifiedPatch, "changes.patch");
  }, [unifiedPatch]);

  const handleDownloadReport = useCallback(() => {
    const report = buildComparisonReport(result, settings);
    downloadText(report, "comparison-report.txt");
  }, [result, settings]);

  const hasContent = originalText.length > 0 || modifiedText.length > 0;

  // ---------------------------------------------------------------------------
  // Sidebar Content: Configuration Panel
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Comparison Settings">
      <div className="flex flex-1 flex-col gap-5 text-xs">
        {/* Comparison Mode */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Comparison Mode</label>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/40 p-1">
            {[
              { id: "lines", label: "Lines" },
              { id: "words", label: "Words" },
              { id: "chars", label: "Chars" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id as DiffMode)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  mode === opt.id
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Comparison Rules */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Matching Options</label>
          <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Case sensitive</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreWhitespace}
                onChange={(e) => setIgnoreWhitespace(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Ignore all whitespace</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreBlankLines}
                onChange={(e) => setIgnoreBlankLines(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Ignore blank lines (lines mode)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={trimWhitespace}
                onChange={(e) => setTrimWhitespace(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Trim line whitespace</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignorePunctuation}
                onChange={(e) => setIgnorePunctuation(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Ignore punctuation</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={normalizeLineEndings}
                onChange={(e) => setNormalizeLineEndings(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground">Normalize line endings (CRLF $\to$ LF)</span>
            </label>
          </div>
        </div>

        {/* Legend */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Difference Legend</label>
          <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/20 p-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-[11px]">
                +
              </span>
              <span className="font-medium text-foreground">Added in Modified text</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-rose-500/20 text-rose-700 dark:text-rose-300 font-mono font-bold text-[11px]">
                -
              </span>
              <span className="font-medium text-foreground">Removed from Original text</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-muted text-muted-foreground font-mono font-bold text-[11px]">
                =
              </span>
              <span className="font-medium text-muted-foreground">Unchanged content</span>
            </div>
          </div>
        </div>

        {/* Reset Settings */}
        <div className="pt-1">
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
            Your text is compared locally in your browser. It is not uploaded to iUseDaily.
          </span>
        </div>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace: Dual Editors & Visual Diff Output
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="flex flex-1 flex-col gap-6">
      {/* Top Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>Sample text</span>
          </button>
          <button
            type="button"
            onClick={handleSwap}
            disabled={!hasContent}
            title="Swap Original and Modified texts"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
            <span>Swap texts</span>
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={!hasContent}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>Clear both</span>
          </button>
        </div>

        {/* Export buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopySummary}
            disabled={!hasContent}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${
              copiedSummary
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {copiedSummary ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Copy className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{copiedSummary ? "Copied Summary!" : "Copy Summary"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPatch}
            disabled={!hasContent}
            title="Download unified diff (.patch file)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <FileCode className="h-3.5 w-3.5 shrink-0" />
            <span>Download .patch</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={!hasContent}
            title="Download full comparison report"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      {/* Dual Input Text Editors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Original Text */}
        <div className="flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
            <span className="text-xs font-semibold text-foreground">
              Original Text
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground mr-1">
                {stats.originalWords} words &middot; {stats.originalChars} chars
              </span>
              <button
                type="button"
                onClick={handlePasteOriginal}
                className="inline-flex h-6 items-center gap-1 rounded border border-border bg-card px-1.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ClipboardPaste className="h-2.5 w-2.5" />
                <span>{origPasteFailed ? "Denied" : "Paste"}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyOriginal}
                disabled={!originalText}
                className="inline-flex h-6 items-center gap-1 rounded border border-border bg-card px-1.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                {copiedOriginal ? <Check className="h-2.5 w-2.5 text-emerald-500" /> : <Copy className="h-2.5 w-2.5" />}
                <span>{copiedOriginal ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                aria-label="Clear original text"
                onClick={() => setOriginalText("")}
                disabled={!originalText}
                className="inline-flex h-6 items-center rounded border border-border bg-card px-1.5 text-[10px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
              >
                <Trash2 className="h-2.5 w-2.5" />
              </button>
            </div>
          </div>
          <div className="relative p-3">
            <textarea
              ref={origInputRef}
              value={originalText}
              onChange={(e) => setOriginalText(e.target.value)}
              placeholder="Paste or type original text here..."
              aria-label="Original text input"
              spellCheck={false}
              className="h-48 w-full resize-y bg-transparent font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Modified Text */}
        <div className="flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
            <span className="text-xs font-semibold text-foreground">
              Modified Text
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground mr-1">
                {stats.modifiedWords} words &middot; {stats.modifiedChars} chars
              </span>
              <button
                type="button"
                onClick={handlePasteModified}
                className="inline-flex h-6 items-center gap-1 rounded border border-border bg-card px-1.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ClipboardPaste className="h-2.5 w-2.5" />
                <span>{modPasteFailed ? "Denied" : "Paste"}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyModified}
                disabled={!modifiedText}
                className="inline-flex h-6 items-center gap-1 rounded border border-border bg-card px-1.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                {copiedModified ? <Check className="h-2.5 w-2.5 text-emerald-500" /> : <Copy className="h-2.5 w-2.5" />}
                <span>{copiedModified ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                aria-label="Clear modified text"
                onClick={() => setModifiedText("")}
                disabled={!modifiedText}
                className="inline-flex h-6 items-center rounded border border-border bg-card px-1.5 text-[10px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
              >
                <Trash2 className="h-2.5 w-2.5" />
              </button>
            </div>
          </div>
          <div className="relative p-3">
            <textarea
              ref={modInputRef}
              value={modifiedText}
              onChange={(e) => setModifiedText(e.target.value)}
              placeholder="Paste or type modified text here..."
              aria-label="Modified text input"
              spellCheck={false}
              className="h-48 w-full resize-y bg-transparent font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Summary Statistics Strip */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              Similarity Score:
            </span>
            <span className="text-base font-bold text-primary">
              {stats.similarityPercentage}%
            </span>
            <span className="text-[10px] text-muted-foreground">
              (Sørensen–Dice character overlap: 2 &times; Matched / (Original + Modified))
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              +{stats.addedCount} {mode === "lines" ? "added lines" : "additions"}
            </span>
            <span className="text-muted-foreground">&middot;</span>
            <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              -{stats.removedCount} {mode === "lines" ? "removed lines" : "removals"}
            </span>
            {mode === "lines" && (
              <>
                <span className="text-muted-foreground">&middot;</span>
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  {stats.changedLines} changed lines
                </span>
              </>
            )}
          </div>
        </div>

        {/* Similarity Progress Bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${stats.similarityPercentage}%` }}
          />
        </div>
      </div>

      {/* Visual Difference Viewer */}
      <div className="flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              Visual Difference
            </span>
            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary-text uppercase">
              {mode} mode
            </span>
          </div>

          {/* Inline Legend */}
          <div className="flex items-center gap-3 text-[10px]">
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>[+] Added</span>
            </span>
            <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              <span>[-] Removed</span>
            </span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
              <span>Unchanged</span>
            </span>
          </div>
        </div>

        {/* View Mode 1: Line-by-Line Side-by-Side View */}
        {mode === "lines" && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-[10px] text-muted-foreground text-left">
                  <th className="w-10 px-2 py-1 text-center font-normal">#</th>
                  <th className="w-1/2 px-3 py-1 font-semibold">Original Text</th>
                  <th className="w-10 px-2 py-1 text-center font-normal">#</th>
                  <th className="w-1/2 px-3 py-1 font-semibold">Modified Text</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {alignedRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-muted-foreground">
                      No text to compare. Enter text in both editors above to see differences.
                    </td>
                  </tr>
                ) : (
                  alignedRows.map((row) => {
                    const isOrigRemoved = row.origType === "removed";
                    const isModAdded = row.modType === "added";

                    return (
                      <tr key={row.id} className="hover:bg-muted/10 transition-colors">
                        {/* Original Line Number */}
                        <td className="w-10 select-none px-2 py-1 text-center text-[10px] text-muted-foreground/60 border-r border-border/40">
                          {row.origLineNum ?? ""}
                        </td>

                        {/* Original Content */}
                        <td
                          className={`w-1/2 px-3 py-1 border-r border-border break-all whitespace-pre-wrap ${
                            isOrigRemoved
                              ? "bg-rose-500/10 text-rose-800 dark:text-rose-200"
                              : "text-foreground"
                          }`}
                        >
                          {row.origContent !== undefined ? (
                            <span className="flex items-start gap-1.5">
                              {isOrigRemoved && (
                                <span className="select-none font-bold text-rose-600 dark:text-rose-400">
                                  -
                                </span>
                              )}
                              <span>{row.origContent || "\u00A0"}</span>
                            </span>
                          ) : (
                            <span className="select-none text-muted-foreground/20">&middot;</span>
                          )}
                        </td>

                        {/* Modified Line Number */}
                        <td className="w-10 select-none px-2 py-1 text-center text-[10px] text-muted-foreground/60 border-r border-border/40">
                          {row.modLineNum ?? ""}
                        </td>

                        {/* Modified Content */}
                        <td
                          className={`w-1/2 px-3 py-1 break-all whitespace-pre-wrap ${
                            isModAdded
                              ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                              : "text-foreground"
                          }`}
                        >
                          {row.modContent !== undefined ? (
                            <span className="flex items-start gap-1.5">
                              {isModAdded && (
                                <span className="select-none font-bold text-emerald-700 dark:text-emerald-400">
                                  +
                                </span>
                              )}
                              <span>{row.modContent || "\u00A0"}</span>
                            </span>
                          ) : (
                            <span className="select-none text-muted-foreground/20">&middot;</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* View Mode 2 & 3: Word-Level & Character-Level Inline Highlighting */}
        {(mode === "words" || mode === "chars") && (
          <div className="p-4 font-mono text-xs leading-relaxed max-h-[500px] overflow-y-auto whitespace-pre-wrap break-all">
            {inlineChunks.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-6">
                No text to compare. Enter text in both editors above.
              </p>
            ) : (
              inlineChunks.map((chunk, idx) => {
                if (chunk.added) {
                  return (
                    <mark
                      key={idx}
                      aria-label="Added text"
                      className="rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 px-1 py-0.5 border border-emerald-500/30 font-semibold inline"
                    >
                      <span className="sr-only">[+ Added: ]</span>
                      {chunk.value}
                    </mark>
                  );
                }
                if (chunk.removed) {
                  return (
                    <del
                      key={idx}
                      aria-label="Removed text"
                      className="rounded bg-rose-500/20 text-rose-800 dark:text-rose-200 px-1 py-0.5 border border-rose-500/30 line-through inline opacity-80"
                    >
                      <span className="sr-only">[- Removed: ]</span>
                      {chunk.value}
                    </del>
                  );
                }
                return (
                  <span key={idx} className="text-foreground">
                    {chunk.value}
                  </span>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={textCompareMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
