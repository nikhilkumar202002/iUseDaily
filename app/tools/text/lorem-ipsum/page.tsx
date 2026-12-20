"use client";

import { beginToolOperation, copyToolText } from "@/src/lib/analytics";
import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  FilePenLine,
  Copy,
  Check,
  Download,
  Trash2,
  RotateCw,
  ShieldCheck,
  CheckSquare,
  Code2,
  LayoutTemplate,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  generateLoremIpsum,
  getUseCasePresetOptions,
  DEFAULT_LOREM_OPTIONS,
  type LoremUnit,
  type TextLength,
  type ParagraphSeparator,
  type GenerationPreset,
  type UseCasePreset,
  type LoremIpsumOptions,
} from "@/src/components/tools/processors/text/lorem-ipsum";
import {
  countWords,
  countSentences,
  countParagraphs,
} from "@/src/components/tools/processors/text/word-count";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

const loremIpsumMetadata: ToolMetadata = {
  id: "lorem-ipsum",
  name: "Lorem Ipsum Generator",
  description:
    "Generate authentic classical Latin placeholder text by paragraphs, sentences, or words. Includes presets for blogs, hero sections, cards, and HTML wrapping.",
  category: "Text",
  categoryHref: "/tools?category=Text",
  icon: FilePenLine,
  badge: "Free",
  privacyNote:
    "Placeholder text is generated locally in your browser. No data is uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Choose quantity & unit",
      description:
        "Select whether to generate paragraphs, sentences, or words, and adjust the quantity or choose a quick preset.",
    },
    {
      step: 2,
      title: "Configure generation settings",
      description:
        "Customize sentence length, paragraph length, random variation, and separator formatting (plain text or HTML tags).",
    },
    {
      step: 3,
      title: "Copy, download or edit",
      description:
        "Copy your generated placeholder text to clipboard, download it as a .txt file, or edit it directly in the workspace.",
    },
  ],
  features: [
    {
      title: "Authentic Latin Vocabulary",
      description:
        "Constructed from classical Latin drawn from Cicero's 45 BC treatise De finibus bonorum et malorum.",
      icon: FilePenLine,
    },
    {
      title: "UI & Layout Presets",
      description:
        "One-click configurations tailored for Website Hero sections, Blog Articles, Product Descriptions, UI Cards, and Mockups.",
      icon: LayoutTemplate,
    },
    {
      title: "HTML Wrapping & Separators",
      description:
        "Easily format paragraphs with blank lines, single breaks, or standard <p>...</p> HTML markup for web design.",
      icon: Code2,
    },
    {
      title: "Browser-Based Processing",
      description:
        "Generates placeholder content locally using fast deterministic and pseudo-random algorithms. Zero external network calls.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "What is the origin of Lorem Ipsum?",
      answer:
        "Lorem Ipsum has been the printing and typesetting industry's standard dummy text since the 1500s. Its words are derived from sections 1.10.32 and 1.10.33 of Cicero's 'De finibus bonorum et malorum' (The Extremes of Good and Evil), written in 45 BC.",
    },
    {
      question: "Why use placeholder text instead of real text?",
      answer:
        "Using readable English text during layout design distracts viewers into reading the content instead of focusing on typography, alignment, visual balance, and user interface architecture.",
    },
    {
      question: "Can I generate HTML tags like <p>?",
      answer:
        "Yes! Select 'HTML <p>' in the paragraph separator settings to automatically wrap each generated paragraph in semantic <p>...</p> tags ready to paste into web templates.",
    },
    {
      question: "Does clicking Regenerate create new text?",
      answer:
        "Yes! When 'Randomized text' is enabled, clicking Regenerate produces a fresh combination of Latin sentences and vocabulary.",
    },
    {
      question: "Is any data sent to an AI service or external server?",
      answer:
        "No. All placeholder text is generated locally in your browser memory. iUseDaily does not transmit your text or settings to external servers.",
    },
    { question: "Should I use real sample copy before launching?", answer: "Yes. Test long headings, names, URLs and translations with representative text before publishing a layout." },
    { question: "How many paragraphs should I generate for a design mockup?", answer: "Match the rough length of the expected content and include a mobile example to check where it wraps." },
    { question: "Can I use placeholder text to test a short button label?", answer: "Yes, but use a representative final label too. Real button text needs to remain readable and fit at narrow widths." },
    { question: "Why is my layout fine with placeholder text but broken with real text?", answer: "Placeholder text may lack very long words, links or multi-line headings. A representative content sample exposes those cases." },
    { question: "Is Lorem Ipsum meant to be a translation or a message users should read?", answer: "It is sample text for layout work. Replace it with meaningful copy before publishing." },
  ],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function downloadTextFile(text: string, filename = "lorem-ipsum.txt"): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function LoremIpsumPage() {
  // ── Generator Options State ───────────────────────────────────────────────
  const [unit, setUnit] = useState<LoremUnit>("paragraphs");
  const [quantity, setQuantity] = useState<number>(3);
  const [startWithLorem, setStartWithLorem] = useState<boolean>(true);
  const [randomized, setRandomized] = useState<boolean>(true);
  const [paragraphLength, setParagraphLength] = useState<TextLength>("medium");
  const [sentenceLength, setSentenceLength] = useState<TextLength>("medium");
  const [separator, setSeparator] = useState<ParagraphSeparator>("blank-line");
  const [customSeparator, setCustomSeparator] = useState<string>("\n\n");

  const [activePreset, setActivePreset] = useState<GenerationPreset>("medium");
  const [activeUseCase, setActiveUseCase] = useState<UseCasePreset | null>(null);

  // ── Output State ──────────────────────────────────────────────────────────
  const [outputText, setOutputText] = useState<string>(() =>
    generateLoremIpsum({ ...DEFAULT_LOREM_OPTIONS, randomized: false })
  );
  const [copied, setCopied] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Build Current Options ─────────────────────────────────────────────────
  const currentOptions: LoremIpsumOptions = useMemo(
    () => ({
      unit,
      quantity,
      startWithLorem,
      randomized,
      paragraphLength,
      sentenceLength,
      separator,
      customSeparator,
    }),
    [
      unit,
      quantity,
      startWithLorem,
      randomized,
      paragraphLength,
      sentenceLength,
      separator,
      customSeparator,
    ]
  );

  // ── Generation Action ─────────────────────────────────────────────────────
  const handleGenerate = useCallback(
    (overrideOpts?: Partial<LoremIpsumOptions>) => {
      const merged = { ...currentOptions, ...overrideOpts };
      const tracking = beginToolOperation("generate");
      try {
        const generated = generateLoremIpsum(merged);
        setOutputText(generated);
        setCopied(false);
        tracking.complete();
      } catch (error) {
        tracking.error();
        throw error;
      }
    },
    [currentOptions]
  );

  // ── Preset Selection ──────────────────────────────────────────────────────
  const handlePresetChange = useCallback(
    (preset: GenerationPreset) => {
      setActivePreset(preset);
      setActiveUseCase(null);

      if (preset === "short") {
        setUnit("paragraphs");
        setQuantity(1);
        handleGenerate({ unit: "paragraphs", quantity: 1 });
      } else if (preset === "medium") {
        setUnit("paragraphs");
        setQuantity(3);
        handleGenerate({ unit: "paragraphs", quantity: 3 });
      } else if (preset === "long") {
        setUnit("paragraphs");
        setQuantity(5);
        handleGenerate({ unit: "paragraphs", quantity: 5 });
      }
    },
    [handleGenerate]
  );

  const handleUseCasePreset = useCallback(
    (preset: UseCasePreset) => {
      setActiveUseCase(preset);
      setActivePreset("custom");

      const opts = getUseCasePresetOptions(preset);
      if (opts.unit) setUnit(opts.unit);
      if (opts.quantity !== undefined) setQuantity(opts.quantity);
      if (opts.paragraphLength) setParagraphLength(opts.paragraphLength);
      if (opts.sentenceLength) setSentenceLength(opts.sentenceLength);
      if (opts.separator) setSeparator(opts.separator);
      if (opts.startWithLorem !== undefined) setStartWithLorem(opts.startWithLorem);

      handleGenerate(opts);
    },
    [handleGenerate]
  );

  // ── Unit change handler ───────────────────────────────────────────────────
  const handleUnitChange = useCallback(
    (newUnit: LoremUnit) => {
      setUnit(newUnit);
      setActivePreset("custom");
      setActiveUseCase(null);

      let newQty = quantity;
      if (newUnit === "paragraphs" && quantity > 50) newQty = 3;
      if (newUnit === "sentences" && quantity > 100) newQty = 5;
      if (newUnit === "words" && quantity < 10) newQty = 50;
      setQuantity(newQty);

      handleGenerate({ unit: newUnit, quantity: newQty });
    },
    [quantity, handleGenerate]
  );

  // ── Quantity change handler ───────────────────────────────────────────────
  const handleQuantityChange = useCallback(
    (val: number) => {
      const clamped = Math.max(1, Math.min(val, unit === "words" ? 1000 : unit === "sentences" ? 100 : 50));
      setQuantity(clamped);
      setActivePreset("custom");
      handleGenerate({ quantity: clamped });
    },
    [unit, handleGenerate]
  );

  // ── Output Actions ────────────────────────────────────────────────────────
  const handleCopy = useCallback(async () => {
    if (!outputText) return;
    try {
      await copyToolText(outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }, [outputText]);

  const handleDownload = useCallback(() => {
    if (!outputText) return;
    downloadTextFile(outputText, "lorem-ipsum.txt");
  }, [outputText]);

  const handleSelectAll = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.select();
      textareaRef.current.focus();
    }
  }, []);

  const handleClear = useCallback(() => {
    setOutputText("");
  }, []);

  // ── Real-Time Calculated Metrics ──────────────────────────────────────────
  const stats = useMemo(() => {
    if (!outputText) {
      return { words: 0, characters: 0, sentences: 0, paragraphs: 0 };
    }
    return {
      words: countWords(outputText),
      characters: outputText.length,
      sentences: countSentences(outputText),
      paragraphs: countParagraphs(outputText),
    };
  }, [outputText]);

  // ---------------------------------------------------------------------------
  // Sidebar Content: Configuration Panel
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Generator Options">
      <div className="flex flex-1 flex-col gap-5 text-xs">
        {/* Quantity Presets */}
        <div className="space-y-1.5">
          <label className="font-semibold text-foreground">Quick Presets</label>
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-muted/40 p-1">
            {[
              { id: "short", label: "Short" },
              { id: "medium", label: "Medium" },
              { id: "long", label: "Long" },
              { id: "custom", label: "Custom" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id as GenerationPreset)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  activePreset === p.id
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Use-Case Presets */}
        <div className="space-y-1.5">
          <label className="font-semibold text-foreground">Use-Case Presets</label>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: "hero", label: "Hero Section", desc: "Headline & subtitle" },
              { id: "blog", label: "Blog Article", desc: "5 full paragraphs" },
              { id: "product", label: "Product Info", desc: "2 short paragraphs" },
              { id: "card", label: "UI Card", desc: "25 words summary" },
              { id: "form", label: "Placeholder", desc: "Short 8 words" },
              { id: "mockup", label: "Page Mockup", desc: "3 standard blocks" },
            ].map((uc) => (
              <button
                key={uc.id}
                type="button"
                onClick={() => handleUseCasePreset(uc.id as UseCasePreset)}
                className={`flex flex-col text-left rounded-xl border p-2 transition-all ${
                  activeUseCase === uc.id
                    ? "border-primary/40 bg-primary/10 text-primary-text shadow-xs"
                    : "border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                <span className="font-semibold text-[11px]">{uc.label}</span>
                <span className="text-[10px] text-muted-foreground">{uc.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Unit & Quantity */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground">Unit & Amount</label>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/40 p-1">
            {[
              { id: "paragraphs", label: "Paragraphs" },
              { id: "sentences", label: "Sentences" },
              { id: "words", label: "Words" },
            ].map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleUnitChange(u.id as LoremUnit)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  unit === u.id
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>

          {/* Stepper / Input */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleQuantityChange(quantity - (unit === "words" ? 10 : 1))}
              disabled={quantity <= 1}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-base font-bold text-foreground hover:bg-muted disabled:opacity-30"
            >
              -
            </button>
            <input
              type="number"
              aria-label="Quantity to generate"
              value={quantity}
              min={1}
              max={unit === "words" ? 1000 : unit === "sentences" ? 100 : 50}
              onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
              className="h-9 flex-1 rounded-lg border border-border bg-card px-3 text-center text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={() => handleQuantityChange(quantity + (unit === "words" ? 10 : 1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-base font-bold text-foreground hover:bg-muted"
            >
              +
            </button>
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={startWithLorem}
              onChange={(e) => {
                setStartWithLorem(e.target.checked);
                handleGenerate({ startWithLorem: e.target.checked });
              }}
              className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
            />
            <span className="text-foreground">Start with traditional &quot;Lorem ipsum&quot;</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={randomized}
              onChange={(e) => {
                setRandomized(e.target.checked);
                handleGenerate({ randomized: e.target.checked });
              }}
              className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/30"
            />
            <span className="text-foreground">Randomized text variation</span>
          </label>
        </div>

        {/* Length Controls */}
        {unit === "paragraphs" && (
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Paragraph Length</label>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/40 p-1">
              {(["short", "medium", "long"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => {
                    setParagraphLength(l);
                    handleGenerate({ paragraphLength: l });
                  }}
                  className={`rounded-lg py-1.5 text-center capitalize font-medium transition-all ${
                    paragraphLength === l
                      ? "bg-card text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}

        {unit !== "words" && (
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Sentence Length</label>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/40 p-1">
              {(["short", "medium", "long"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => {
                    setSentenceLength(l);
                    handleGenerate({ sentenceLength: l });
                  }}
                  className={`rounded-lg py-1.5 text-center capitalize font-medium transition-all ${
                    sentenceLength === l
                      ? "bg-card text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Paragraph Separator */}
        {unit === "paragraphs" && (
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Paragraph Format</label>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted/40 p-1">
              {[
                { id: "blank-line", label: "Blank line" },
                { id: "single-line", label: "Single line" },
                { id: "html-p", label: "HTML <p>" },
                { id: "custom", label: "Custom" },
              ].map((sep) => (
                <button
                  key={sep.id}
                  type="button"
                  onClick={() => {
                    setSeparator(sep.id as ParagraphSeparator);
                    handleGenerate({ separator: sep.id as ParagraphSeparator });
                  }}
                  className={`rounded-lg py-1 text-center font-medium transition-all ${
                    separator === sep.id
                      ? "bg-card text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sep.label}
                </button>
              ))}
            </div>

            {separator === "custom" && (
              <input
                type="text"
                value={customSeparator}
                onChange={(e) => {
                  setCustomSeparator(e.target.value);
                  handleGenerate({ customSeparator: e.target.value });
                }}
                placeholder="Enter custom separator (e.g. ---)"
                className="mt-1 w-full rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-foreground focus:outline-none"
              />
            )}
          </div>
        )}

        {/* Generate / Regenerate Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => handleGenerate()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:opacity-95"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Regenerate Text</span>
          </button>
        </div>

        {/* Privacy notice */}
        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Placeholder text is generated locally in your browser. No data is uploaded to iUseDaily.
          </span>
        </div>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content: Output Area & Statistics
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="flex flex-1 flex-col gap-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleGenerate()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:opacity-95"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Regenerate</span>
          </button>
          <button
            type="button"
            onClick={handleSelectAll}
            disabled={!outputText}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
          >
            <CheckSquare className="h-3.5 w-3.5 shrink-0" />
            <span>Select all</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={!outputText}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>Clear</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!outputText}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors disabled:opacity-40 ${
              copied
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold"
                : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied!" : "Copy all"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!outputText}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Download .txt</span>
          </button>
        </div>
      </div>

      {/* Output Display / Editor Area */}
      <div className="flex flex-col flex-1 rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              Generated Placeholder Text
            </span>
            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary-text capitalize">
              {unit} mode
            </span>
          </div>

          <span className="text-[10px] text-muted-foreground">
            Click inside to edit or customize
          </span>
        </div>

        <div className="relative flex-1 p-4 bg-muted/10">
          <textarea
            ref={textareaRef}
            value={outputText}
            onChange={(e) => setOutputText(e.target.value)}
            placeholder="Generated placeholder text will appear here..."
            aria-label="Generated Lorem Ipsum placeholder text"
            spellCheck={false}
            className="h-full min-h-[400px] w-full resize-none bg-transparent font-sans text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
          />
        </div>
      </div>

      {/* Real-Time Calculated Statistics Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="flex flex-col gap-0.5 rounded-xl border border-primary/20 bg-primary/5 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
            Words
          </span>
          <span className="text-xl font-bold text-primary">
            {stats.words.toLocaleString()}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/20 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Characters
          </span>
          <span className="text-xl font-bold text-foreground">
            {stats.characters.toLocaleString()}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/20 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Sentences
          </span>
          <span className="text-xl font-bold text-foreground">
            {stats.sentences.toLocaleString()}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/20 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Paragraphs
          </span>
          <span className="text-xl font-bold text-foreground">
            {stats.paragraphs.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={loremIpsumMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
