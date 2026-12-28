"use client";

import { beginToolOperation, copyToolText } from "@/src/lib/analytics";
import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  ShieldCheck,
  RefreshCw,
  Copy,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Layers,
  Sparkles,
  Hash,
  Download,
  ChevronDown,
  ChevronUp,
  Zap,
  ShieldAlert,
  Settings2,
} from "lucide-react";
import {
  ToolPageLayout,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  generatePassword,
  generateMultiplePasswords,
  DEFAULT_PASSWORD_OPTIONS,
  PASSWORD_PRESETS,
  isSecureRandomAvailable,
  buildCharacterPools,
  calculateEntropy,
  assessStrength,
  type PasswordOptions,
  type PasswordPresetId,
  type PasswordGenerationResult,
} from "@/src/components/tools/processors/other/password-generator";

// -----------------------------------------------------------------------------
// Tool Metadata
// -----------------------------------------------------------------------------

const passwordGeneratorMetadata: ToolMetadata = {
  id: "password-generator",
  name: "Password Generator",
  description:
    "Free online secure password generator. Create cryptographically strong, random passwords and PINs with custom lengths, character pools, ambiguous character exclusion, and live entropy strength analysis.",
  category: "Other",
  categoryHref: "/tools?category=Other",
  icon: ShieldCheck,
  badge: "Free & Secure",
  privacyNote:
    "Passwords are generated locally in your browser. iUseDaily does not upload, store or track your generated passwords.",
  instructions: [
    {
      step: 1,
      title: "Choose a preset or customize",
      description:
        "Select a quick preset (Very Strong, Strong, Simple, PIN) or drag the length slider between 8 and 128 characters.",
    },
    {
      step: 2,
      title: "Fine-tune character pools",
      description:
        "Toggle uppercase, lowercase, numbers, or symbols. Optionally filter out ambiguous characters like 0/O and 1/l/I.",
    },
    {
      step: 3,
      title: "One-click copy or batch export",
      description:
        "Click the password or the Copy button to immediately copy it to your clipboard, or batch-generate up to 50 passwords at once.",
    },
  ],
  features: [
    {
      title: "Cryptographically Secure",
      description:
        "Powered by the browser's native Web Crypto API (crypto.getRandomValues()) with rejection sampling to eliminate modulo bias.",
      icon: ShieldCheck,
    },
    {
      title: "Live Entropy & Strength Meter",
      description:
        "Calculates mathematical entropy (bits = L × log₂(R)) and evaluates character diversity to assess resistance to brute-force attacks.",
      icon: Sparkles,
    },
    {
      title: "Smart Exclusion Controls",
      description:
        "Omit visually ambiguous characters like '0' vs 'O' and '1' vs 'l', or define custom characters required by legacy enterprise policies.",
      icon: Sliders,
    },
    {
      title: "Browser-Based Processing",
      description:
        "All calculations occur entirely inside your browser memory. No data is ever sent across the network or stored in cookies.",
      icon: Lock,
    },
  ],
  faqs: [
    {
      question: "How does iUseDaily generate secure passwords?",
      answer:
        "Generation uses the browser’s Web Crypto API (crypto.getRandomValues()). Rejection sampling avoids modulo bias when selecting from a character pool. Active rules can constrain the available characters.",
    },
    {
      question: "What makes a password strong?",
      answer:
        "Length is the most significant factor in brute-force resistance. A 16-character password combining letters, numbers, and symbols provides about 105 bits of entropy when every character is chosen at random. That is far beyond practical guessing, but it does not protect a password that is reused or phished.",
    },
    {
      question: "What does the entropy estimate mean?",
      answer:
        "Entropy (measured in bits) represents the mathematical unpredictability of the password based on its length and character pool size (Entropy = Length × log₂(Pool Size)). Higher entropy means exponential resistance against automated cracking algorithms.",
    },
    {
      question: "Are my passwords stored or transmitted?",
      answer:
        "The generator keeps its results in the page. Copying or downloading a result creates a separate copy managed by your browser or device.",
    },
    {
      question: "What are ambiguous characters?",
      answer:
        "Ambiguous characters are letters and numbers that look nearly identical in many fonts: uppercase 'O' and digit '0', or lowercase 'l', uppercase 'I', and digit '1'. Excluding them prevents transcription errors on paper, mobile keyboards, or terminal screens.",
    },
    { question: "Why might a generated password be rejected?", answer: "Check the site’s maximum length and accepted symbols. Select allowed characters and generate a fresh password." },
    { question: "Can I use one generated password for several accounts?", answer: "Use a unique password for each account so a compromise of one account does not affect the others." },
    { question: "Where should I keep the password I copy?", answer: "Save it in a password manager. Avoid keeping it in a shared clipboard, unprotected notes or screenshots." },
    { question: "Does a generated password replace multifactor authentication?", answer: "Use multifactor authentication where offered. It provides an additional check during sign-in." },
    { question: "Can iUseDaily recover a generated password I forgot to save?", answer: "The tool does not retain generated passwords for account recovery. Use the destination service’s recovery process if needed." },
  ],
};

// -----------------------------------------------------------------------------
// Helper: Color-coded syntax highlighter for passwords
// -----------------------------------------------------------------------------

function renderHighlightedPassword(password: string) {
  return password.split("").map((char, index) => {
    let colorClass = "text-foreground";

    if (/[0-9]/.test(char)) {
      // Numbers in bright cyan/sky
      colorClass = "text-sky-700 dark:text-sky-400 font-bold";
    } else if (/[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/.test(char)) {
      // Symbols in amber/orange
      colorClass = "text-amber-700 dark:text-amber-400 font-bold";
    } else if (/[A-Z]/.test(char)) {
      // Uppercase in primary foreground bold
      colorClass = "text-foreground font-semibold";
    } else if (/[a-z]/.test(char)) {
      // Lowercase in softer foreground
      colorClass = "text-foreground/80 font-normal";
    }

    return (
      <span key={index} className={colorClass}>
        {char}
      </span>
    );
  });
}

// -----------------------------------------------------------------------------
// Component: Password Generator Page
// -----------------------------------------------------------------------------

export default function PasswordGeneratorPage() {
  // Generation Options State
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS);
  const [selectedPreset, setSelectedPreset] = useState<PasswordPresetId | "custom">("very-strong");

  // Output & Results State
  const [bulkCount, setBulkCount] = useState<number>(1);
  const [passwords, setPasswords] = useState<PasswordGenerationResult[]>([]);
  const [activePasswordIndex, setActivePasswordIndex] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // UI Display Controls
  const [showPassword, setShowPassword] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Check Web Crypto API availability
  const hasSecureCrypto = useMemo(() => isSecureRandomAvailable(), []);

  // Check character pool validity
  const poolValidation = useMemo(() => {
    return buildCharacterPools(options);
  }, [options]);

  // Entropy calculation for current settings
  const liveStrength = useMemo(() => {
    if (poolValidation.error || poolValidation.combinedPool.length === 0) {
      return null;
    }
    const entropy = calculateEntropy(options.length, poolValidation.combinedPool.length);
    const categoryCount = poolValidation.categoryPools.length;
    const strength = assessStrength(entropy, options.length, categoryCount);
    strength.poolSize = poolValidation.combinedPool.length;
    return strength;
  }, [options.length, poolValidation]);

  // ---------------------------------------------------------------------------
  // Generator Handlers
  // ---------------------------------------------------------------------------

  const triggerGenerate = useCallback(
    (opts: PasswordOptions, count: number, initial = false) => {
      const tracking = initial ? undefined : beginToolOperation("generate");
      if (!isSecureRandomAvailable()) {
        tracking?.error();
        setErrorMessage(
          "Cryptographically secure randomness is not supported in this browser. Generation aborted."
        );
        return;
      }

      try {
        if (count <= 1) {
          const single = generatePassword(opts);
          setPasswords([single]);
          setActivePasswordIndex(0);
        } else {
          const bulk = generateMultiplePasswords(opts, count);
          setPasswords(bulk.passwords);
          setActivePasswordIndex(0);
        }
        setErrorMessage(null);
        tracking?.complete();
      } catch (err: unknown) {
        tracking?.error();
        const msg = err instanceof Error ? err.message : "Failed to generate password.";
        setErrorMessage(msg);
      }
    },
    []
  );

  // Initial client generation on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      triggerGenerate(DEFAULT_PASSWORD_OPTIONS, 1, true);
    }, 0);
    return () => clearTimeout(timer);
  }, [triggerGenerate]);

  const handleRegenerate = useCallback(() => {
    setIsRegenerating(true);
    triggerGenerate(options, bulkCount);
    setTimeout(() => setIsRegenerating(false), 300);
  }, [options, bulkCount, triggerGenerate]);

  // ---------------------------------------------------------------------------
  // Option Change Handlers
  // ---------------------------------------------------------------------------

  const handleLengthChange = (newLength: number) => {
    const clamped = Math.max(8, Math.min(128, newLength));
    const nextOptions = { ...options, length: clamped };
    setOptions(nextOptions);
    setSelectedPreset("custom");
    triggerGenerate(nextOptions, bulkCount);
  };

  const handleToggleCategory = (
    key: "includeUppercase" | "includeLowercase" | "includeNumbers" | "includeSymbols"
  ) => {
    const nextOptions = {
      ...options,
      [key]: !options[key],
    };

    const activeCount =
      (nextOptions.includeUppercase ? 1 : 0) +
      (nextOptions.includeLowercase ? 1 : 0) +
      (nextOptions.includeNumbers ? 1 : 0) +
      (nextOptions.includeSymbols ? 1 : 0);

    if (activeCount === 0) {
      setErrorMessage("At least one character category must remain selected.");
      return;
    }

    setOptions(nextOptions);
    setSelectedPreset("custom");
    triggerGenerate(nextOptions, bulkCount);
  };

  const handleToggleAmbiguous = () => {
    const nextOptions = {
      ...options,
      excludeAmbiguous: !options.excludeAmbiguous,
    };
    setOptions(nextOptions);
    setSelectedPreset("custom");
    triggerGenerate(nextOptions, bulkCount);
  };

  const handleCustomExcludedChange = (val: string) => {
    const nextOptions = {
      ...options,
      customExcludedChars: val,
    };
    setOptions(nextOptions);
    setSelectedPreset("custom");
    triggerGenerate(nextOptions, bulkCount);
  };

  const handleApplyPreset = (presetId: PasswordPresetId) => {
    const preset = PASSWORD_PRESETS[presetId];
    const newLength =
      preset.defaultLength && presetId === "pin" ? preset.defaultLength : options.length;
    const nextOptions: PasswordOptions = {
      ...options,
      ...preset.options,
      length: newLength,
    };
    setOptions(nextOptions);
    setSelectedPreset(presetId);
    triggerGenerate(nextOptions, bulkCount);
  };

  const handleBulkCountChange = (count: number) => {
    setBulkCount(count);
    triggerGenerate(options, count);
  };

  const handleReset = () => {
    setOptions(DEFAULT_PASSWORD_OPTIONS);
    setSelectedPreset("very-strong");
    setBulkCount(1);
    setShowPassword(true);
    triggerGenerate(DEFAULT_PASSWORD_OPTIONS, 1);
  };

  // ---------------------------------------------------------------------------
  // Clipboard Operations
  // ---------------------------------------------------------------------------

  const handleCopySingle = async (text: string, id: string) => {
    if (!text) return;
    try {
      await copyToolText(text);
      setCopiedId(id);
      setCopyFeedback("Copied to clipboard!");
      setTimeout(() => {
        setCopiedId(null);
        setCopyFeedback(null);
      }, 2000);
    } catch {
      setCopyFeedback("Failed to copy. Grant clipboard permission.");
      setTimeout(() => setCopyFeedback(null), 3000);
    }
  };

  const handleCopyAll = async () => {
    if (passwords.length === 0) return;
    try {
      const allText = passwords.map((p) => p.password).join("\n");
      await copyToolText(allText);
      setCopiedId("all");
      setCopyFeedback(`All ${passwords.length} passwords copied!`);
      setTimeout(() => {
        setCopiedId(null);
        setCopyFeedback(null);
      }, 2000);
    } catch {
      setCopyFeedback("Failed to copy passwords.");
      setTimeout(() => setCopyFeedback(null), 3000);
    }
  };

  const handleDownloadTxt = () => {
    if (passwords.length === 0) return;
    const content = passwords.map((p) => p.password).join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iusedaily-passwords-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const primaryPasswordResult = passwords[activePasswordIndex] || passwords[0];
  const primaryPassword = primaryPasswordResult?.password || "";

  // ---------------------------------------------------------------------------
  // Keyboard Shortcuts (Space/R = Regenerate, C = Copy, H = Toggle Show)
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if focused in input or textarea
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "r" || e.key === "R" || e.code === "Space") {
        e.preventDefault();
        handleRegenerate();
      } else if ((e.key === "c" || e.key === "C") && !e.metaKey && !e.ctrlKey) {
        if (primaryPassword) {
          e.preventDefault();
          handleCopySingle(primaryPassword, "primary");
        }
      } else if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        setShowPassword((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleRegenerate, primaryPassword]);

  // Character breakdown counts
  const charStats = useMemo(() => {
    if (!primaryPassword) return null;
    let upper = 0;
    let lower = 0;
    let num = 0;
    let sym = 0;
    for (const ch of primaryPassword) {
      if (/[A-Z]/.test(ch)) upper++;
      else if (/[a-z]/.test(ch)) lower++;
      else if (/[0-9]/.test(ch)) num++;
      else sym++;
    }
    return { upper, lower, num, sym };
  }, [primaryPassword]);

  // ---------------------------------------------------------------------------
  // Render: Workspace Content
  // ---------------------------------------------------------------------------

  const workspaceContent = (
    <div ref={containerRef} className="mx-auto max-w-4xl space-y-6">
      {/* 1. Security Alert if Web Crypto is unavailable */}
      {!hasSecureCrypto && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <p className="font-semibold">Web Crypto API Unavailable</p>
            <p className="mt-0.5">
              Your browser environment does not support `crypto.getRandomValues()`. Insecure pseudo-random generation is disabled for your security.
            </p>
          </div>
        </div>
      )}

      {/* 2. Validation / Warning Banner */}
      {errorMessage && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">Adjustment Needed</p>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* 3. HERO PASSWORD DISPLAY CARD (Front & Center) */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-b from-card via-card to-muted/20 p-6 sm:p-8 shadow-sm transition-all">
        {/* Subtle decorative glow */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

        {/* Top Header of Display: Status & Quick Controls */}
        <div className="flex items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">
              {bulkCount > 1 ? `Password 1 of ${passwords.length}` : "Generated Password"}
            </span>
            <span className="hidden sm:inline-block rounded-md bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
              {options.length} Chars
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Show / Hide Toggle */}
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              title={showPassword ? "Mask password (Key: H)" : "Reveal password (Key: H)"}
              className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/80 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-xs transition-colors hover:bg-muted hover:text-foreground"
            >
              {showPassword ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Hide</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Show</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Primary Password Field with Interactive Click-to-Copy */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleCopySingle(primaryPassword, "hero")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleCopySingle(primaryPassword, "hero");
            }
          }}
          title="Click text to copy immediately"
          className="group relative mt-2 flex min-h-[84px] cursor-pointer items-center justify-between rounded-2xl border border-border/80 bg-background/90 p-4 sm:p-5 shadow-xs transition-all hover:border-primary/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/40"
        >
          <div className="min-w-0 flex-1 overflow-x-auto py-1">
            <p className="font-mono text-xl sm:text-2xl lg:text-3xl font-bold tracking-wider break-all select-all leading-relaxed">
              {showPassword ? (
                renderHighlightedPassword(primaryPassword || "Select settings")
              ) : (
                <span className="text-muted-foreground tracking-widest">
                  {"•".repeat(Math.min(primaryPassword.length || 16, 40))}
                </span>
              )}
            </p>
          </div>

          {/* Hover / Click Copy Badge Indicator */}
          <div className="ml-3 shrink-0 flex items-center">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-muted/80 px-3 py-1.5 text-xs font-medium text-muted-foreground opacity-70 transition-all group-hover:opacity-100 group-hover:bg-primary/10 group-hover:text-primary">
              {copiedId === "hero" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Click to copy</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Action Row: Big Copy Button + Regenerate Button */}
        <div className="mt-4 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={() => handleCopySingle(primaryPassword, "btn-main")}
            disabled={!primaryPassword}
            className="group relative flex h-12 w-full sm:flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-all hover:opacity-95 hover:shadow-lg hover:shadow-primary/30 active:scale-[0.99] disabled:opacity-50"
          >
            {copiedId === "btn-main" || copiedId === "hero" ? (
              <>
                <Check className="h-4 w-4 text-primary-foreground animate-in zoom-in" />
                <span>Password Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 transition-transform group-hover:scale-110" />
                <span>Copy Password</span>
                <kbd className="hidden md:inline-block ml-1 rounded bg-primary-foreground/20 px-1.5 py-0.5 text-[10px] font-mono">
                  C
                </kbd>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRegenerate}
            title="Generate a new password (Key: Space or R)"
            className="group flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-border bg-card px-6 text-sm font-semibold text-foreground shadow-xs transition-all hover:bg-muted hover:border-primary/40 active:scale-[0.99]"
          >
            <RefreshCw
              className={`h-4 w-4 transition-transform ${
                isRegenerating ? "animate-spin text-primary" : "group-hover:rotate-45"
              }`}
            />
            <span>Regenerate</span>
            <kbd className="hidden md:inline-block ml-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              Space
            </kbd>
          </button>
        </div>

        {/* Floating Copy Feedback Banner */}
        {copyFeedback && (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 animate-in fade-in duration-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{copyFeedback}</span>
          </div>
        )}

        {/* Character Breakdown & Entropy Details */}
        {primaryPasswordResult && charStats && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4 text-xs">
            {/* Syntax Breakdown Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">Composition:</span>
              {charStats.upper > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                  {charStats.upper} Upper
                </span>
              )}
              {charStats.lower > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground/80">
                  {charStats.lower} Lower
                </span>
              )}
              {charStats.num > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                  {charStats.num} Numbers
                </span>
              )}
              {charStats.sym > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  {charStats.sym} Symbols
                </span>
              )}
            </div>

            {/* Entropy & Pool Stats */}
            <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
              <span className="flex items-center gap-1">
                <Hash className="h-3 w-3" />
                Pool: {primaryPasswordResult.poolSize} chars
              </span>
              <span>•</span>
              <span className="text-primary font-semibold">
                ~{primaryPasswordResult.entropy} bits entropy
              </span>
            </div>
          </div>
        )}

        {/* Integrated Live Strength Bar */}
        {liveStrength && (
          <div className="mt-4 rounded-2xl border border-border/60 bg-muted/30 p-3 sm:p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span className="font-semibold text-foreground">Security Rating</span>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  liveStrength.score === 1
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400"
                    : liveStrength.score === 2
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                    : liveStrength.score === 3
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                }`}
              >
                {liveStrength.rating}
              </span>
            </div>

            {/* Segmented / Smooth Progress Bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full transition-all duration-300 ${
                  liveStrength.score === 1
                    ? "bg-rose-500"
                    : liveStrength.score === 2
                    ? "bg-amber-500"
                    : liveStrength.score === 3
                    ? "bg-blue-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${liveStrength.barWidthPercent}%` }}
              />
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed">
              <span className="text-foreground font-medium">{liveStrength.description}</span>
            </p>
          </div>
        )}
      </div>

      {/* 4. QUICK PRESETS ROW */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Security Presets
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">One-click configurations</span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(PASSWORD_PRESETS) as PasswordPresetId[]).map((key) => {
            const preset = PASSWORD_PRESETS[key];
            const isActive = selectedPreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleApplyPreset(key)}
                className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition-all ${
                  isActive
                    ? "border-primary bg-primary/10 text-primary-text shadow-xs font-semibold"
                    : "border-border bg-background text-foreground hover:bg-muted/60"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-bold">{preset.name}</span>
                  {isActive && <Check className="h-3.5 w-3.5 text-primary" />}
                </div>
                <span className="mt-1 line-clamp-1 text-[10px] text-muted-foreground">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. LENGTH & CHARACTER CUSTOMIZATION */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        {/* Length Control */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-primary" />
              <label htmlFor="length-slider" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Password Length
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="length-number"
                aria-label="Password length in characters"
                type="number"
                min={8}
                max={128}
                value={options.length}
                onChange={(e) => handleLengthChange(parseInt(e.target.value, 10) || 8)}
                className="h-8 w-16 rounded-xl border border-border bg-background px-2 text-center text-xs font-mono font-bold text-foreground focus:border-primary focus:outline-none"
              />
              <span className="text-xs text-muted-foreground font-medium">characters</span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <input
              id="length-slider"
              type="range"
              min={8}
              max={128}
              value={options.length}
              onChange={(e) => handleLengthChange(parseInt(e.target.value, 10))}
              className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-muted accent-primary"
            />

            {/* Quick Length Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-muted-foreground mr-1">Quick pick:</span>
              {[8, 12, 16, 20, 24, 32, 64].map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => handleLengthChange(len)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                    options.length === len
                      ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Character Categories Grid */}
        <div className="space-y-3 border-t border-border/60 pt-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Included Character Types
            </span>
            <span className="text-[11px] text-muted-foreground">Toggle to customize</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Uppercase */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                options.includeUppercase
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={options.includeUppercase}
                  onChange={() => handleToggleCategory("includeUppercase")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Uppercase (A–Z)</span>
                  <span className="text-[11px] font-mono text-muted-foreground block">ABC...XYZ</span>
                </div>
              </div>
              <span className="text-[10px] font-mono rounded bg-muted px-2 py-0.5 text-muted-foreground">
                26 chars
              </span>
            </label>

            {/* Lowercase */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                options.includeLowercase
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={options.includeLowercase}
                  onChange={() => handleToggleCategory("includeLowercase")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Lowercase (a–z)</span>
                  <span className="text-[11px] font-mono text-muted-foreground block">abc...xyz</span>
                </div>
              </div>
              <span className="text-[10px] font-mono rounded bg-muted px-2 py-0.5 text-muted-foreground">
                26 chars
              </span>
            </label>

            {/* Numbers */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                options.includeNumbers
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={options.includeNumbers}
                  onChange={() => handleToggleCategory("includeNumbers")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Numbers (0–9)</span>
                  <span className="text-[11px] font-mono text-sky-700 dark:text-sky-400 block font-semibold">
                    0123456789
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono rounded bg-sky-500/10 px-2 py-0.5 text-sky-700 dark:text-sky-400 font-semibold">
                10 chars
              </span>
            </label>

            {/* Symbols */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                options.includeSymbols
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={options.includeSymbols}
                  onChange={() => handleToggleCategory("includeSymbols")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Symbols (!@#$%)</span>
                  <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 block font-semibold">
                    !@#$%^&*()_+
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono rounded bg-amber-500/10 px-2 py-0.5 text-amber-800 dark:text-amber-400 font-semibold">
                26 chars
              </span>
            </label>
          </div>
        </div>

        {/* Advanced Accordion Toggle */}
        <div className="border-t border-border/60 pt-4">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex w-full items-center justify-between rounded-xl bg-muted/40 px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-primary" />
              <span>Advanced Exclusion & Batch Settings</span>
            </div>
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-4 space-y-4 rounded-2xl border border-border/80 bg-muted/20 p-4 animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Exclude Ambiguous */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.excludeAmbiguous}
                  onChange={handleToggleAmbiguous}
                  className="h-4 w-4 mt-0.5 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Exclude Ambiguous Characters (0, O, 1, l, I)
                  </span>
                  <span className="text-[11px] text-muted-foreground block leading-relaxed">
                    Prevents misreading characters on printed documents or mobile screens.
                  </span>
                </div>
              </label>

              {/* Custom Excluded Characters */}
              <div className="space-y-1.5 pt-2 border-t border-border/40">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Exclude Custom Characters</span>
                  <span className="text-[10px] text-muted-foreground">Optional</span>
                </label>
                <input
                  type="text"
                  value={options.customExcludedChars}
                  onChange={(e) => handleCustomExcludedChange(e.target.value)}
                  placeholder='e.g. <>"{}|/\~'
                  className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground focus:border-primary focus:outline-none placeholder:text-muted-foreground/60"
                />
              </div>

              {/* Batch Generation Control */}
              <div className="space-y-2 pt-2 border-t border-border/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-primary" />
                    <span className="text-xs font-semibold text-foreground">
                      Batch Quantity
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {bulkCount === 1 ? "1 (Single)" : `${bulkCount} passwords`}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {[1, 5, 10, 20, 50].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handleBulkCountChange(count)}
                      className={`rounded-xl border py-2 text-xs font-mono font-bold transition-all ${
                        bulkCount === count
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset to defaults button */}
              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset all settings</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 6. BATCH PASSWORDS LIST (Visible if bulkCount > 1) */}
      {bulkCount > 1 && passwords.length > 1 && (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Batch Passwords ({passwords.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Click any password to preview in the main hero display.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                className="flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {copiedId === "all" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-700 dark:text-emerald-400">All Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy All</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export TXT</span>
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 rounded-xl border border-border/80 bg-muted/20 p-2 text-xs">
            {passwords.map((res, index) => {
              const isCopied = copiedId === `bulk-${index}`;
              const isSelected = activePasswordIndex === index;
              return (
                <div
                  key={index}
                  className={`flex items-center justify-between gap-3 rounded-xl p-2.5 transition-all ${
                    isSelected
                      ? "bg-primary/10 border border-primary/30"
                      : "hover:bg-muted/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActivePasswordIndex(index)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <span className="font-mono text-[11px] text-muted-foreground w-6 shrink-0">
                      #{index + 1}
                    </span>
                    <span className="font-mono text-xs font-medium text-foreground truncate">
                      {showPassword
                        ? res.password
                        : "•".repeat(Math.min(res.password.length, 24))}
                    </span>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">
                      {res.entropy} bits
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopySingle(res.password, `bulk-${index}`)}
                      title="Copy this password"
                      className="p-1.5 rounded-lg border border-border/60 bg-background text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. Bottom Privacy Guarantee Banner */}
      <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 text-xs text-muted-foreground flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Lock className="h-4 w-4 shrink-0 text-primary" />
          <span>
            <strong>Browser-based generation:</strong> The generator uses Web Crypto. Copies and downloads are managed by your device.
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
          <span>Shortcuts:</span>
          <kbd className="rounded bg-muted px-1.5 py-0.5">Space</kbd>
          <kbd className="rounded bg-muted px-1.5 py-0.5">C</kbd>
          <kbd className="rounded bg-muted px-1.5 py-0.5">H</kbd>
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={passwordGeneratorMetadata}
      workspaceContent={workspaceContent}
    />
  );
}
