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
  CaseSensitive,
  Copy,
  Check,
  Download,
  Trash2,
  ClipboardPaste,
  FileText,
  ShieldCheck,
  ArrowLeftRight,
  RotateCcw,
  Code2,
  Type,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  convertCase,
  CASE_OPTIONS,
  type CaseMode,
} from "@/src/components/tools/processors/text/case-converter";
import { countWords } from "@/src/components/tools/processors/text/word-count";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

const caseConverterMetadata: ToolMetadata = {
  id: "case-converter",
  name: "Case Converter",
  description:
    "Transform text into UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case and 6 other formats in real time.",
  category: "Text",
  categoryHref: "/tools?category=Text",
  icon: CaseSensitive,
  badge: "Free",
  privacyNote:
    "Your text is converted locally in your browser. It is not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Enter or paste your text",
      description:
        "Type or paste your text into the input panel on the left, or click Sample text to try an example.",
    },
    {
      step: 2,
      title: "Choose a conversion case",
      description:
        "Select from 12 casing styles in the sidebar or toolbar. The output updates instantly from your original input.",
    },
    {
      step: 3,
      title: "Copy, download or reuse",
      description:
        "Copy converted text to your clipboard, download it as a .txt file, or use it as input for another transformation.",
    },
  ],
  features: [
    {
      title: "12 Casing Styles",
      description:
        "Standard prose styles, code identifiers (camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE), and alternating/inverse casing.",
      icon: CaseSensitive,
    },
    {
      title: "Unicode & Accent Safe",
      description:
        "Preserves accents, umlauts, non-Latin alphabets and emojis without character corruption.",
      icon: Type,
    },
    {
      title: "Developer Friendly",
      description:
        "Code cases cleanly strip punctuation and split compound words, supporting multi-line variable lists.",
      icon: Code2,
    },
    {
      title: "Browser-Based Processing",
      description:
        "All transformations execute entirely in JavaScript on your device. Text is never sent to any server.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "What is the difference between Title Case and Capitalized Case?",
      answer:
        "Title Case capitalizes major words while keeping short articles and prepositions (like 'a', 'an', 'the', 'of', 'in') lowercase in the middle of sentences. Capitalized Case capitalizes the first letter of every single word regardless of its grammatical role.",
    },
    {
      question: "How does the tool handle programming identifiers?",
      answer:
        "For camelCase, PascalCase, snake_case, kebab-case and CONSTANT_CASE, the tool normalizes separators, strips extraneous punctuation, and respects line breaks so you can convert multiple variable names at once.",
    },
    {
      question: "Are line breaks and paragraphs preserved?",
      answer:
        "Yes! Standard case options (UPPERCASE, lowercase, Sentence case, Title Case, Capitalized Case, alternating, inverse) preserve all original line breaks and paragraph spacing. Code cases process each line independently.",
    },
    {
      question: "Can I use the converted output as new input?",
      answer:
        "Yes! Click the 'Use as input' button to swap your converted text into the input field for chained transformations.",
    },
    {
      question: "Is my text uploaded or stored anywhere?",
      answer:
        "No. All casing conversions happen locally in your browser memory. Nothing is transmitted to external servers or saved in browser storage.",
    },
    { question: "Which case should I use for a variable name?", answer: "Follow the conventions of your project. camelCase, snake_case and PascalCase serve different language and style rules." },
    { question: "Can title case preserve abbreviations and brand names automatically?", answer: "Check abbreviations and names by hand. Their preferred spelling can depend on context." },
    { question: "How should I handle a name with accents or special casing?", answer: "Compare that word with the intended spelling after conversion. Some languages use capitalization rules specific to their locale." },
    { question: "Will converting to uppercase and back recover the original text?", answer: "No. A conversion can discard information about which letters were capitalized. Keep a copy first." },
    { question: "Can I use this to change case inside a URL or file path?", answer: "Only change a copy if you intend to change the destination. Server paths and some filesystems distinguish uppercase from lowercase." },
  ],
};

// ---------------------------------------------------------------------------
// Sample text
// ---------------------------------------------------------------------------

const SAMPLE_TEXT = `The quick brown fox jumps over the lazy dog. It was a bright, cold day in April, and the clocks were striking thirteen.

Consider contractions like don't and it's, hyphenated terms like state-of-the-art, or variable names like user_profile_id and apiEndpoint.

A reliable case converter handles all 12 formats cleanly!`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function downloadText(text: string, filename: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function CaseConverterPage() {
  const [inputText, setInputText] = useState("");
  const [activeCase, setActiveCase] = useState<CaseMode>("sentence");
  const [preserveMinorWords, setPreserveMinorWords] = useState(true);
  const [copied, setCopied] = useState(false);
  const [pasteFailed, setPasteFailed] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // ── Always convert from original input ──────────────────────────────────
  const convertedTextObservation = useMemo(() => measureToolResult(() => {
    return convertCase(inputText, activeCase, { preserveMinorWords });
  }), [inputText, activeCase, preserveMinorWords]);
  const convertedText = convertedTextObservation.value;
  useToolResult("convert", convertedTextObservation, inputText.length > 0 ? "complete" : false);

  // ── Metrics ───────────────────────────────────────────────────────────────
  const inputWordCount = useMemo(() => countWords(inputText), [inputText]);
  const inputCharCount = inputText.length;

  const outputWordCount = useMemo(() => countWords(convertedText), [convertedText]);
  const outputCharCount = convertedText.length;

  const activeOption = useMemo(
    () => CASE_OPTIONS.find((c) => c.id === activeCase) ?? CASE_OPTIONS[0],
    [activeCase]
  );

  const isEmpty = inputText === "";

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleSample = useCallback(() => {
    setInputText(SAMPLE_TEXT);
    inputRef.current?.focus();
  }, []);

  const handlePaste = useCallback(async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      setInputText((prev) => prev + clipText);
      inputRef.current?.focus();
    } catch {
      setPasteFailed(true);
      setTimeout(() => setPasteFailed(false), 3000);
      inputRef.current?.focus();
    }
  }, []);

  const handleClear = useCallback(() => {
    if (
      inputText.length > 200 &&
      !window.confirm("Are you sure you want to clear your input text?")
    ) {
      return;
    }
    setInputText("");
    inputRef.current?.focus();
  }, [inputText]);

  const handleReset = useCallback(() => {
    setInputText("");
    setActiveCase("sentence");
    setPreserveMinorWords(true);
    inputRef.current?.focus();
  }, []);

  const handleReplaceInputWithOutput = useCallback(() => {
    if (!convertedText) return;
    setInputText(convertedText);
    inputRef.current?.focus();
  }, [convertedText]);

  const handleCopy = useCallback(async () => {
    if (!convertedText) return;
    try {
      await copyToolText(convertedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard permission failure
    }
  }, [convertedText]);

  const handleDownload = useCallback(() => {
    if (!convertedText) return;
    downloadText(convertedText, `${activeCase}-converted.txt`);
  }, [convertedText, activeCase]);

  // Grouped options for the sidebar
  const standardCases = useMemo(
    () => CASE_OPTIONS.filter((c) => c.category === "standard"),
    []
  );
  const codeCases = useMemo(
    () => CASE_OPTIONS.filter((c) => c.category === "code"),
    []
  );
  const stylizedCases = useMemo(
    () => CASE_OPTIONS.filter((c) => c.category === "stylized"),
    []
  );

  // ---------------------------------------------------------------------------
  // Sidebar: Conversion Options Panel
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Case Transformations">
      <div className="flex flex-1 flex-col gap-5">
        {/* Standard Cases */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Standard Cases
          </p>
          <div className="flex flex-col gap-1">
            {standardCases.map((opt) => {
              const isSelected = activeCase === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveCase(opt.id)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <span className="font-semibold">{opt.name}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      isSelected ? "text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {opt.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title Case Options */}
        {activeCase === "title" && (
          <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={preserveMinorWords}
                onChange={(e) => setPreserveMinorWords(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-foreground font-medium">
                Keep minor words lowercase
              </span>
            </label>
            <p className="text-[10px] text-muted-foreground leading-snug">
              Keeps words like &quot;a&quot;, &quot;the&quot;, &quot;in&quot;, &quot;of&quot; in lowercase when in the middle of sentences.
            </p>
          </div>
        )}

        {/* Programming Cases */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Code & Developer Cases
          </p>
          <div className="flex flex-col gap-1">
            {codeCases.map((opt) => {
              const isSelected = activeCase === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveCase(opt.id)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <span className="font-semibold">{opt.name}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      isSelected ? "text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {opt.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stylized Cases */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Stylized Cases
          </p>
          <div className="flex flex-col gap-1">
            {stylizedCases.map((opt) => {
              const isSelected = activeCase === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveCase(opt.id)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <span className="font-semibold">{opt.name}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      isSelected ? "text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {opt.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Privacy notice */}
        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Your text is converted locally in your browser. It is not uploaded to iUseDaily.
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
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleSample}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>Sample</span>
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
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleReplaceInputWithOutput}
            disabled={!convertedText || convertedText === inputText}
            title="Replace input text with converted output"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
            <span>Use as input</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Quick Case Pills (Horizontal strip for fast switching) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
          Quick Case:
        </span>
        {CASE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setActiveCase(opt.id)}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
              activeCase === opt.id
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {opt.name}
          </button>
        ))}
      </div>

      {/* Side-by-Side Editor Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
        {/* Left: Input Panel */}
        <div className="flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
            <span className="text-xs font-semibold text-foreground">
              Input Text
            </span>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <span>{inputCharCount.toLocaleString()} chars</span>
              <span>&middot;</span>
              <span>{inputWordCount.toLocaleString()} words</span>
            </div>
          </div>
          <div className="relative flex-1 p-3">
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type or paste your text here..."
              aria-label="Input text for case conversion"
              spellCheck
              className="h-full min-h-[340px] w-full resize-none bg-transparent font-sans text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Output Panel */}
        <div className="flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-foreground">
                Converted Output
              </span>
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary-text">
                {activeOption.name}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <span>{outputCharCount.toLocaleString()} chars</span>
              <span>&middot;</span>
              <span>{outputWordCount.toLocaleString()} words</span>
            </div>
          </div>
          <div className="relative flex-1 p-3 bg-muted/10">
            <textarea
              value={convertedText}
              readOnly
              placeholder="Converted output will appear here..."
              aria-label="Converted text output"
              className="h-full min-h-[340px] w-full resize-none bg-transparent font-sans text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
            />
          </div>

          {/* Output Bottom Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/20 px-4 py-2.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!convertedText}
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
              disabled={!convertedText}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Download .txt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={caseConverterMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
