"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo } from "react";
import {
  FileText,
  Copy,
  Check,
  Download,
  Trash2,
  ClipboardPaste,
  ShieldCheck,
  Hash,
  AlignLeft,
  Share2,
  Layers,
  BarChart2,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  analyzeCharacters,
} from "@/src/components/tools/processors/text/character-count";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const characterCounterMetadata: ToolMetadata = {
  id: "character-counter",
  name: "Character Counter",
  description:
    "Free online character counter. Count characters with and without spaces, words, sentences, lines, and UTF-8 bytes. Includes live social media length meters for X/Twitter, Instagram, LinkedIn, and SMS.",
  category: "Text",
  categoryHref: "/tools?category=Text",
  icon: FileText,
  badge: "Free",
  privacyNote:
    "Your text is analyzed locally in your browser. It is not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Type or paste your text",
      description:
        "Input your text into the editor, click Paste from clipboard, or load sample text.",
    },
    {
      step: 2,
      title: "View live character counts",
      description:
        "Instantly track characters with spaces, characters without spaces, word count, and byte volume.",
    },
    {
      step: 3,
      title: "Check social media limits",
      description:
        "Review visual progress meters for X/Twitter, SMS, LinkedIn, Instagram, and Facebook character limits.",
    },
  ],
  features: [
    {
      title: "Accurate Unicode Counting",
      description:
        "Correctly handles multi-byte characters, emojis, and surrogate pairs with zero truncation.",
      icon: Hash,
    },
    {
      title: "Social Media Limits",
      description:
        "Live progress bars for X (280 chars), SMS (160 chars), Instagram, and LinkedIn post limits.",
      icon: Share2,
    },
    {
      title: "Character Breakdown",
      description:
        "Detailed breakdowns for uppercase, lowercase, numbers, punctuation, spaces, and UTF-8 bytes.",
      icon: BarChart2,
    },
    {
      title: "Browser-Based Processing",
      description:
        "Your text remains entirely in local browser memory. Nothing is sent to any server.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "What is the difference between characters with and without spaces?",
      answer:
        "Characters with spaces counts every visible symbol, letter, number, and whitespace character (spaces, tabs, newlines). Characters without spaces ignores all whitespace, which is standard for academic assignments and certain publishing guidelines.",
    },
    {
      question: "How are emojis counted?",
      answer:
        "We use modern Unicode grapheme cluster segmentation (Intl.Segmenter) where supported, ensuring compound emojis and modifiers (like 👋🏽) count as one perceived character.",
    },
    {
      question: "What are standard social media character limits?",
      answer:
        "X (Twitter) allows 280 characters for standard accounts, a single SMS segment is 160 characters, Instagram captions support up to 2,200 characters, and LinkedIn updates support up to 3,000 characters.",
    },
    { question: "Why does the destination show a different total?", answer: "It may count bytes, Unicode code points or visible characters differently. Emoji, accents and line breaks make useful test cases." },
    { question: "Should I include spaces when preparing a character-limited caption?", answer: "Use the total with spaces unless the destination says otherwise. Also check the submitted text in the destination field." },
    { question: "Can I compare the length of two drafts?", answer: "Measure each version separately, then compare the total that matches the destination’s counting rules." },
    { question: "What is the difference between characters and bytes?", answer: "Characters are text units, while bytes are the storage units of an encoding. A character may take multiple bytes in UTF-8." },
    { question: "Why did the count change when I pasted from a rich text editor?", answer: "The pasted text can contain extra line breaks, nonbreaking spaces or invisible characters. Inspect a plain-text copy." },
    { question: "Will the counter change the text I paste?", answer: "It measures the input as entered. Edit the draft yourself and verify the new totals before publishing." },
    { question: "Is the text sent to a server?", answer: "The counter calculates the totals in your browser rather than sending the content to a processing server." },
  ],
};

const SAMPLE_TEXT = `The quick brown fox jumps over the lazy dog. 🦊
Character counting tools help writers, students, and social media managers ensure their content fits within strict platform constraints.

Try typing or pasting your own text to see live statistics, platform meters, and character breakdowns!`;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CharacterCounterPage() {
  const [text, setText] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  // Live Analysis
  const characterAnalysisObservation = useMemo(() => measureToolResult(() => {
    return analyzeCharacters(text);
  }), [text]);
  const { breakdown, platforms } = characterAnalysisObservation.value;
  useToolResult("analyze", characterAnalysisObservation, text.length > 0 ? "complete" : false);

  // Handlers
  const handleCopy = async () => {
    if (!text) return;
    try {
      await copyToolText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handlePaste = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        setText(clipText);
      }
    } catch {
      // Ignore clipboard error
    }
  };

  const handleClear = () => {
    setText("");
  };

  const handleLoadSample = () => {
    setText(SAMPLE_TEXT);
  };

  const handleDownload = () => {
    if (!text) return;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, "character-counter-export.txt");
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  // ---------------------------------------------------------------------------
  // Sidebar Content: Platform Limits
  // ---------------------------------------------------------------------------

  const sidebarContent = (
    <ToolSidebar title="Platform Limits">
      <div className="flex flex-1 flex-col gap-5 text-xs">
        <div className="space-y-3">
          <label className="font-semibold text-foreground flex items-center justify-between">
            <span>Character Constraints</span>
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Live</span>
          </label>

          <div className="space-y-3">
            {platforms.map((p) => (
              <div key={p.name} className="space-y-1 rounded-xl border border-border/80 bg-card p-3 shadow-2xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground truncate">{p.name}</span>
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      p.isExceeded
                        ? "text-rose-600 dark:text-rose-400"
                        : p.remaining < 20
                        ? "text-amber-700 dark:text-amber-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {p.isExceeded
                      ? `${Math.abs(p.remaining)} over`
                      : `${p.remaining} left`}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full transition-all duration-200 ${
                      p.isExceeded
                        ? "bg-rose-500"
                        : p.percent > 90
                        ? "bg-amber-500"
                        : "bg-primary"
                    }`}
                    style={{ width: `${Math.min(100, p.percent)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5">
                  <span>{breakdown.total} / {p.max}</span>
                  <span>{p.percent}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Clear */}
        <button
          type="button"
          onClick={handleClear}
          disabled={!text}
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear All Text</span>
        </button>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content
  // ---------------------------------------------------------------------------

  const workspaceContent = (
    <div className="space-y-6">
      {/* ── Key Stat Metric Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Characters (with spaces) */}
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 shadow-2xs dark:bg-primary/10">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Characters
          </span>
          <span className="text-3xl font-extrabold font-mono text-primary block mt-1">
            {breakdown.total.toLocaleString()}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">With whitespace</span>
        </div>

        {/* Characters (no spaces) */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            No Spaces
          </span>
          <span className="text-3xl font-extrabold font-mono text-foreground block mt-1">
            {breakdown.noSpaces.toLocaleString()}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">Without whitespace</span>
        </div>

        {/* Words */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Words
          </span>
          <span className="text-3xl font-extrabold font-mono text-foreground block mt-1">
            {breakdown.words.toLocaleString()}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">Whitespace-separated</span>
        </div>

        {/* Sentences */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Sentences
          </span>
          <span className="text-3xl font-extrabold font-mono text-foreground block mt-1">
            {breakdown.sentences.toLocaleString()}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">Punctuation delimited</span>
        </div>
      </div>

      {/* ── Text Editor Panel ── */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        {/* Editor Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/20 px-4 py-2.5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <AlignLeft className="h-4 w-4 text-primary" />
            <span>Text Input</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              Sample Text
            </button>

            <button
              type="button"
              onClick={handlePaste}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>Paste</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!text}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-primary" />
                  <span className="text-primary font-semibold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!text}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!text}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Textarea */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing or paste your content here to count characters..."
          rows={10}
          className="w-full resize-y border-none bg-background p-4 text-sm font-sans leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
        />

        {/* Footer info bar */}
        <div className="flex flex-wrap items-center justify-between border-t border-border/60 bg-muted/10 px-4 py-2 text-xs font-mono text-muted-foreground">
          <span>{breakdown.lines} lines • {breakdown.paragraphs} paragraphs</span>
          <span>{breakdown.utf8Bytes.toLocaleString()} UTF-8 bytes</span>
        </div>
      </div>

      {/* ── Character Category Density Breakdown ── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Character Density & Composition
            </span>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground">
            {breakdown.total > 0 ? `${breakdown.total} total` : "Empty text"}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground block">Letters (A–Z)</span>
            <span className="font-mono text-lg font-bold text-foreground block">
              {breakdown.letters.toLocaleString()}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {breakdown.uppercase} upper • {breakdown.lowercase} lower
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground block">Digits (0–9)</span>
            <span className="font-mono text-lg font-bold text-foreground block">
              {breakdown.digits.toLocaleString()}
            </span>
            <span className="text-[10px] text-muted-foreground">Numeric characters</span>
          </div>

          <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground block">Punctuation & Symbols</span>
            <span className="font-mono text-lg font-bold text-foreground block">
              {breakdown.punctuation.toLocaleString()}
            </span>
            <span className="text-[10px] text-muted-foreground">Special & terminal marks</span>
          </div>

          <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground block">Whitespace</span>
            <span className="font-mono text-lg font-bold text-foreground block">
              {(breakdown.spaces + breakdown.newlines + breakdown.tabs).toLocaleString()}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {breakdown.spaces} spaces • {breakdown.newlines} newlines
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={characterCounterMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
