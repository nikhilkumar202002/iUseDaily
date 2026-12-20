"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
} from "react";
import {
  Type,
  Copy,
  Check,
  Download,
  Trash2,
  ClipboardPaste,
  FileText,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  BookOpen,
  Mic,
  BarChart3,
  Hash,
  AlignLeft,
  MessageSquare,
  Layers,
  RefreshCw,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  analyzeText,
  formatDuration,
  type TextAnalysis,
} from "@/src/components/tools/processors/text/word-count";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

const wordCounterMetadata: ToolMetadata = {
  id: "word-counter",
  name: "Word Counter",
  description:
    "Count words, characters and sentences in real time. Includes reading time, speaking time and advanced text analysis.",
  category: "Text",
  categoryHref: "/tools?category=Text",
  icon: Type,
  badge: "Popular",
  privacyNote:
    "Your text is analyzed locally in your browser. It is not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Type or paste your text",
      description:
        "Enter your text directly in the editor, paste from your clipboard, or load a sample to try it out.",
    },
    {
      step: 2,
      title: "Read live statistics",
      description:
        "Words, characters, sentences, paragraphs and reading time update instantly as you type.",
    },
    {
      step: 3,
      title: "Explore analysis",
      description:
        "Expand the analysis panel to see your most frequent words, longest word and average sentence length.",
    },
  ],
  features: [
    {
      title: "Unicode-aware counting",
      description:
        "Characters are counted by grapheme cluster so emoji, accented letters and CJK characters are each counted as one character.",
      icon: Hash,
    },
    {
      title: "Reading and speaking time",
      description:
        "Estimated at 200 WPM for reading and 130 WPM for speaking — configurable constants, not hardcoded.",
      icon: BookOpen,
    },
    {
      title: "Word frequency analysis",
      description:
        "Top content words are highlighted, filtered through a configurable stop-word list that excludes common filler words.",
      icon: BarChart3,
    },
    {
      title: "100% private",
      description:
        "All analysis runs in your browser. Your text never leaves your device.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "How are words counted?",
      answer:
        "Text is split on Unicode whitespace. Each non-empty token that contains at least one letter or number is counted as a word. Leading and trailing punctuation is stripped from tokens, but internal apostrophes and hyphens are preserved so contractions and hyphenated words each count as one word.",
    },
    {
      question: "How are sentences counted?",
      answer:
        "Sentence boundaries are estimated by scanning for terminal punctuation (period, exclamation mark, question mark). Text with no terminal punctuation is counted as one sentence.",
    },
    {
      question: "How are characters counted?",
      answer:
        "Characters are counted by Unicode grapheme cluster using Intl.Segmenter where available. This means emoji and multi-codepoint characters each count as one character, matching what you would visually perceive.",
    },
    {
      question: "What are stop words?",
      answer:
        "Stop words are common words like 'the', 'is', and 'and' that carry little meaning on their own. They are excluded from the word frequency chart so only meaningful content words appear.",
    },
    {
      question: "Is my text saved anywhere?",
      answer:
        "No. Text analysis is performed entirely in JavaScript running in your browser tab. Nothing is sent to any server.",
    },
    { question: "How should I count an assignment with excluded references?", answer: "Paste the body separately from the bibliography and captions if your institution excludes those sections." },
    { question: "Why does another editor show a different count?", answer: "Word boundaries can differ for hyphenated words, punctuation and languages without spaces. Follow the submission system’s count for strict limits." },
    { question: "Does Word Counter measure words or character limits for a caption?", answer: "It provides both. If the publishing site counts characters differently, compare the final text in that site’s editor." },
    { question: "Why do abbreviations affect sentence totals?", answer: "A period in an abbreviation can look like the end of a sentence. Check the source text if you need an exact sentence count." },
    { question: "Can I count a PDF without copying all its formatting?", answer: "Use PDF to Text if the PDF has selectable text, then paste just the passage you want to count." },
  ],
};

// ---------------------------------------------------------------------------
// Sample text
// ---------------------------------------------------------------------------

const SAMPLE_TEXT = `The quick brown fox jumps over the lazy dog. This classic pangram contains every letter of the English alphabet at least once.

Word counters are surprisingly complex to implement correctly. Consider contractions like don't and it's, hyphenated terms like well-known, or emoji that span multiple UTF-16 code units.

A good word counter handles all of these cases gracefully, counts Unicode grapheme clusters for characters, and distinguishes between words, sentences, paragraphs and lines.`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function downloadTextFile(text: string, filename = "text.txt"): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------------
// Stat card
// ---------------------------------------------------------------------------

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  sub?: string;
  highlight?: boolean;
}

function StatCard({
  label,
  value,
  icon: Icon,
  sub,
  highlight = false,
}: StatCardProps) {
  return (
    <div
      className={`flex flex-col gap-1.5 rounded-2xl border p-4 transition-colors ${
        highlight
          ? "border-primary/30 bg-primary/5"
          : "border-border bg-muted/30"
      }`}
    >
      <div className="flex items-center gap-1.5">
        <Icon
          className={`h-3.5 w-3.5 shrink-0 ${
            highlight ? "text-primary" : "text-muted-foreground"
          }`}
        />
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
      </div>
      <span
        className={`text-2xl font-bold leading-none tracking-tight ${
          highlight ? "text-primary" : "text-foreground"
        }`}
      >
        {typeof value === "number" ? value.toLocaleString() : value}
      </span>
      {sub && (
        <span className="text-[10px] leading-tight text-muted-foreground">
          {sub}
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Frequency bar
// ---------------------------------------------------------------------------

function FrequencyBar({
  word,
  count,
  max,
  rank,
}: {
  word: string;
  count: number;
  max: number;
  rank: number;
}) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="w-5 shrink-0 text-right text-[10px] font-semibold text-muted-foreground">
        {rank}.
      </span>
      <span className="w-28 shrink-0 truncate text-xs font-medium text-foreground">
        {word}
      </span>
      <div className="relative flex-1 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="absolute left-0 top-0 h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-7 shrink-0 text-right text-[10px] font-semibold text-foreground">
        {count}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function WordCounterPage() {
  const [text, setText] = useState("");
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [topN, setTopN] = useState<5 | 10>(10);
  const [ignoreStopWords, setIgnoreStopWords] = useState(true);
  const [copiedText, setCopiedText] = useState(false);
  const [pasteFailed, setPasteFailed] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Live analysis — recomputed on every change via useMemo
  const analysisObservation = useMemo(
    () => measureToolResult(() => analyzeText(text, { topN, ignoreStopWords })),
    [text, topN, ignoreStopWords]
  );
  const analysis: TextAnalysis = analysisObservation.value;
  useToolResult("analyze", analysisObservation, text.length > 0 ? "complete" : false);

  const { stats, longestWord, averageWordLength, averageWordsPerSentence, topWords } =
    analysis;

  const isEmpty = text === "";

  // Cleanup on unmount (nothing to revoke for a pure-text tool)
  useEffect(() => {}, []);

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleClear = useCallback(() => {
    if (
      text.length > 200 &&
      !window.confirm(
        "Are you sure you want to clear all text? This cannot be undone."
      )
    ) {
      return;
    }
    setText("");
    textareaRef.current?.focus();
  }, [text]);

  const handlePaste = useCallback(async () => {
    try {
      const clip = await navigator.clipboard.readText();
      setText((prev) => prev + clip);
      textareaRef.current?.focus();
    } catch {
      setPasteFailed(true);
      setTimeout(() => setPasteFailed(false), 3000);
    }
  }, []);

  const handleCopyText = useCallback(async () => {
    if (!text) return;
    try {
      await copyToolText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // ignore clipboard permission failure
    }
  }, [text]);

  const handleDownload = useCallback(() => {
    if (!text) return;
    downloadTextFile(text, "word-counter-text.txt");
  }, [text]);

  const handleSample = useCallback(() => {
    setText(SAMPLE_TEXT);
    textareaRef.current?.focus();
  }, []);

  // ---------------------------------------------------------------------------
  // Sidebar: statistics panel
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Live Statistics">
      <div className="flex flex-1 flex-col gap-3">
        {/* Primary stat grid */}
        <div className="grid grid-cols-2 gap-2">
          <StatCard label="Words" value={stats.words} icon={Type} highlight />
          <StatCard
            label="Characters"
            value={stats.characters}
            icon={Hash}
            sub="incl. spaces"
          />
          <StatCard
            label="No spaces"
            value={stats.charactersNoSpaces}
            icon={Hash}
            sub="excl. spaces"
          />
          <StatCard
            label="Sentences"
            value={stats.sentences}
            icon={MessageSquare}
          />
          <StatCard
            label="Paragraphs"
            value={stats.paragraphs}
            icon={Layers}
          />
          <StatCard
            label="Lines"
            value={stats.lines}
            icon={AlignLeft}
            sub="incl. blank"
          />
        </div>

        {/* Reading / speaking time */}
        <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Time estimates
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              Reading
              <span className="text-[10px]">200 wpm</span>
            </span>
            <span className="text-xs font-bold text-foreground">
              {isEmpty ? "—" : formatDuration(stats.readingTimeSeconds)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mic className="h-3.5 w-3.5 shrink-0" />
              Speaking
              <span className="text-[10px]">130 wpm</span>
            </span>
            <span className="text-xs font-bold text-foreground">
              {isEmpty ? "—" : formatDuration(stats.speakingTimeSeconds)}
            </span>
          </div>
        </div>

        {/* Privacy notice */}
        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Analyzed locally in your browser. Never uploaded to iUseDaily.
          </span>
        </div>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace: editor + analysis
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="flex flex-1 flex-col gap-4">
      {/* Action toolbar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleSample}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <FileText className="h-3.5 w-3.5 shrink-0" />
          Sample
        </button>
        <button
          type="button"
          onClick={handlePaste}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ClipboardPaste className="h-3.5 w-3.5 shrink-0" />
          {pasteFailed ? "Access denied" : "Paste"}
        </button>

        <div className="flex-1" />

        <button
          type="button"
          onClick={handleCopyText}
          disabled={isEmpty}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${
            copiedText
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          {copiedText ? (
            <Check className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Copy className="h-3.5 w-3.5 shrink-0" />
          )}
          {copiedText ? "Copied!" : "Copy"}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={isEmpty}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          Download
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={isEmpty}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" />
          Clear
        </button>
      </div>

      {/* Textarea */}
      <div className="relative flex-1">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here..."
          aria-label="Text input for word counting"
          spellCheck
          className="min-h-[320px] w-full resize-none rounded-2xl border border-border bg-background p-4 font-sans text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-shadow"
        />
        {/* Live badge */}
        {!isEmpty && (
          <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg border border-border bg-card/80 px-2 py-1 shadow-sm backdrop-blur-sm">
            <Type className="h-3 w-3 text-primary" />
            <span className="text-[11px] font-semibold text-foreground">
              {stats.words.toLocaleString()}{" "}
              {stats.words === 1 ? "word" : "words"}
            </span>
            <span className="text-[10px] text-muted-foreground">
              &middot; {stats.characters.toLocaleString()} chars
            </span>
          </div>
        )}
      </div>

      {/* Mobile stats strip (hidden on lg where sidebar shows) */}
      {!isEmpty && (
        <div className="grid grid-cols-3 gap-2 lg:hidden">
          <StatCard label="Words" value={stats.words} icon={Type} highlight />
          <StatCard label="Characters" value={stats.characters} icon={Hash} />
          <StatCard label="Sentences" value={stats.sentences} icon={MessageSquare} />
          <StatCard label="Paragraphs" value={stats.paragraphs} icon={Layers} />
          <StatCard label="Lines" value={stats.lines} icon={AlignLeft} />
          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-muted/30 p-3">
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5" />
              Reading
            </span>
            <span className="text-sm font-bold text-foreground">
              {formatDuration(stats.readingTimeSeconds)}
            </span>
          </div>
        </div>
      )}

      {/* Expandable text analysis */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <button
          type="button"
          onClick={() => setShowAnalysis((v) => !v)}
          aria-expanded={showAnalysis}
          className="flex w-full items-center justify-between gap-2 px-5 py-4 text-left transition-colors hover:bg-muted/30"
        >
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">
              Text Analysis
            </span>
            {!isEmpty && topWords.length > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary-text">
                {topWords.length} words
              </span>
            )}
          </div>
          {showAnalysis ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {showAnalysis && (
          <div className="border-t border-border px-5 py-4 space-y-5">
            {isEmpty ? (
              <p className="text-sm text-muted-foreground">
                Enter some text above to see detailed analysis.
              </p>
            ) : (
              <>
                {/* Summary row */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Longest word
                    </p>
                    <p className="mt-0.5 break-all font-mono text-sm font-semibold text-foreground">
                      {longestWord || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Avg. word length
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                      {averageWordLength > 0
                        ? `${averageWordLength.toFixed(1)} chars`
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Avg. words / sentence
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                      {averageWordsPerSentence > 0
                        ? averageWordsPerSentence.toFixed(1)
                        : "—"}
                    </p>
                  </div>
                </div>

                {/* Word frequency */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Most frequent words
                    </p>
                    <div className="flex items-center gap-1.5">
                      {/* Top 5 / Top 10 Toggle */}
                      <div className="flex rounded-lg border border-border bg-muted/40 p-0.5">
                        <button
                          type="button"
                          onClick={() => setTopN(5)}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                            topN === 5
                              ? "bg-card text-foreground shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          Top 5
                        </button>
                        <button
                          type="button"
                          onClick={() => setTopN(10)}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                            topN === 10
                              ? "bg-card text-foreground shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          Top 10
                        </button>
                      </div>

                      {/* Ignore Stop Words Toggle */}
                      <button
                        type="button"
                        onClick={() => setIgnoreStopWords((prev) => !prev)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors ${
                          ignoreStopWords
                            ? "border-primary/30 bg-primary/10 text-primary-text"
                            : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {ignoreStopWords ? "Filter stop words" : "Include all words"}
                      </button>
                    </div>
                  </div>

                  {topWords.length > 0 ? (
                    <div className="space-y-1.5">
                      {topWords.map((item, idx) => (
                        <FrequencyBar
                          key={item.word}
                          word={item.word}
                          count={item.count}
                          max={topWords[0]?.count ?? 1}
                          rank={idx + 1}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No significant content words found — all tokens matched the
                      stop-word filter.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Reset shortcut */}
      {!isEmpty && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-destructive"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={wordCounterMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
