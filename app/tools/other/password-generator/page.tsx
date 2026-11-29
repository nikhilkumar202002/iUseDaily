"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  ShieldCheck,
  KeyRound,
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
  Info,
  Hash,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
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
      title: "Select length & presets",
      description:
        "Choose your desired password length (8 to 128 characters) or pick a quick preset like Simple, Strong, Very Strong, or PIN.",
    },
    {
      step: 2,
      title: "Customize character pools",
      description:
        "Toggle uppercase, lowercase, numbers, and symbols. Optionally exclude ambiguous characters (such as 0, O, 1, l, I) or custom symbols.",
    },
    {
      step: 3,
      title: "Copy single or bulk passwords",
      description:
        "Review the estimated entropy and strength score, then copy the password to your clipboard or batch-generate up to 50 passwords at once.",
    },
  ],
  features: [
    {
      title: "Cryptographically Secure",
      description:
        "Uses the Web Crypto API (crypto.getRandomValues()) with rejection sampling to eliminate modulo bias and guarantee genuine randomness.",
      icon: ShieldCheck,
    },
    {
      title: "Live Entropy & Strength Meter",
      description:
        "Evaluates mathematical entropy (bits = L × log₂(R)) and character diversity to deliver realistic strength assessments.",
      icon: Sparkles,
    },
    {
      title: "Smart Exclusion Controls",
      description:
        "Easily filter out confusing characters like '0' vs 'O' and '1' vs 'l', or define custom characters required by legacy systems.",
      icon: Sliders,
    },
    {
      title: "100% Client-Side Privacy",
      description:
        "Passwords are generated entirely inside your browser memory. Nothing is ever sent to servers, logged in telemetry, or cached.",
      icon: Lock,
    },
  ],
  faqs: [
    {
      question: "How does iUseDaily generate secure passwords?",
      answer:
        "We utilize the browser's native Web Crypto API (crypto.getRandomValues()), which gathers entropy directly from your operating system's kernel entropy pool (such as /dev/urandom). We use unbiased rejection sampling to prevent modulo bias and ensure every character has an equal probability.",
    },
    {
      question: "What makes a password strong?",
      answer:
        "Length is the most significant factor in brute-force resistance. A 16-character password combining letters, numbers, and symbols provides over 100 bits of entropy, which would take millions of years to crack with current supercomputers.",
    },
    {
      question: "What does the entropy estimate mean?",
      answer:
        "Entropy (measured in bits) represents the mathematical unpredictability of the password based on its length and character pool size (Entropy = Length × log₂(Pool Size)). It assumes the attacker knows the generator rules and uses automated brute-force attacks.",
    },
    {
      question: "Are my passwords stored or transmitted?",
      answer:
        "Never. Generation happens strictly in your browser's local JavaScript memory. No passwords are sent over the network, saved in localStorage, or tracked in analytics. When you refresh or close this tab, the memory is cleared.",
    },
    {
      question: "What are ambiguous characters?",
      answer:
        "Ambiguous characters are letters and numbers that look almost identical in many fonts: uppercase 'O' and digit '0', or lowercase 'l', uppercase 'I', and digit '1'. Excluding them prevents transcription errors on paper or mobile devices.",
    },
  ],
};

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export default function PasswordGeneratorPage() {
  // Generation Options State
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS);
  const [selectedPreset, setSelectedPreset] = useState<PasswordPresetId | "custom">("very-strong");

  // Output Mode & Results State
  const [bulkCount, setBulkCount] = useState<number>(1);
  const [passwords, setPasswords] = useState<PasswordGenerationResult[]>([]);
  const [activePasswordIndex, setActivePasswordIndex] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // UI Display Controls
  const [showPassword, setShowPassword] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);

  // Check Web Crypto API availability
  const hasSecureCrypto = useMemo(() => isSecureRandomAvailable(), []);

  // Check character pool validity
  const poolValidation = useMemo(() => {
    return buildCharacterPools(options);
  }, [options]);

  // Entropy calculation for the current settings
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
  // Password Generation Handlers
  // ---------------------------------------------------------------------------

  const triggerGenerate = useCallback(
    (opts: PasswordOptions, count: number) => {
      if (!isSecureRandomAvailable()) {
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
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to generate password.";
        setErrorMessage(msg);
      }
    },
    []
  );

  // Generate initial client-side password on mount (async to satisfy React 19 and Next.js SSR)
  useEffect(() => {
    const timer = setTimeout(() => {
      triggerGenerate(DEFAULT_PASSWORD_OPTIONS, 1);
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

    // Ensure at least one category remains selected
    const activeCount =
      (nextOptions.includeUppercase ? 1 : 0) +
      (nextOptions.includeLowercase ? 1 : 0) +
      (nextOptions.includeNumbers ? 1 : 0) +
      (nextOptions.includeSymbols ? 1 : 0);

    if (activeCount === 0) {
      setErrorMessage("At least one character category must be enabled.");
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
    const newLength = preset.defaultLength && presetId === "pin" ? preset.defaultLength : options.length;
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
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setCopyFeedback("Password copied to clipboard!");
      setTimeout(() => {
        setCopiedId(null);
        setCopyFeedback(null);
      }, 2000);
    } catch {
      setCopyFeedback("Failed to copy password. Please grant clipboard permissions.");
      setTimeout(() => setCopyFeedback(null), 3000);
    }
  };

  const handleCopyAll = async () => {
    if (passwords.length === 0) return;
    try {
      const allText = passwords.map((p) => p.password).join("\n");
      await navigator.clipboard.writeText(allText);
      setCopiedId("all");
      setCopyFeedback(`All ${passwords.length} passwords copied to clipboard!`);
      setTimeout(() => {
        setCopiedId(null);
        setCopyFeedback(null);
      }, 2000);
    } catch {
      setCopyFeedback("Failed to copy passwords. Please grant clipboard permissions.");
      setTimeout(() => setCopyFeedback(null), 3000);
    }
  };

  const primaryPasswordResult = passwords[activePasswordIndex] || passwords[0];
  const primaryPassword = primaryPasswordResult?.password || "";

  // ---------------------------------------------------------------------------
  // Sidebar Content: Presets & Reference
  // ---------------------------------------------------------------------------

  const sidebarContent = (
    <ToolSidebar title="Presets & Security Tips">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* Quick Presets */}
        <div className="space-y-3">
          <label className="font-semibold text-foreground flex items-center justify-between">
            <span>Quick Presets</span>
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Standard</span>
          </label>
          <div className="grid grid-cols-1 gap-2">
            {(Object.keys(PASSWORD_PRESETS) as PasswordPresetId[]).map((key) => {
              const preset = PASSWORD_PRESETS[key];
              const isActive = selectedPreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleApplyPreset(key)}
                  className={`flex items-start justify-between rounded-xl border p-2.5 text-left transition-all ${
                    isActive
                      ? "border-primary bg-primary/5 text-primary shadow-xs dark:bg-primary/10"
                      : "border-border bg-card text-foreground hover:bg-muted/60"
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="font-semibold block text-xs">{preset.name}</span>
                    <span className="text-[11px] text-muted-foreground block leading-tight">
                      {preset.description}
                    </span>
                  </div>
                  {isActive && <Check className="h-4 w-4 shrink-0 text-primary mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Security Best Practices */}
        <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Password Best Practices</span>
          </div>
          <ul className="space-y-1.5 text-[11px] text-muted-foreground leading-relaxed list-disc list-inside">
            <li>
              <strong>Length beats complexity:</strong> A 16+ character password is exponentially harder to crack than an 8-character one.
            </li>
            <li>
              <strong>Never reuse passwords:</strong> Use a dedicated password manager to store distinct passwords for each account.
            </li>
            <li>
              <strong>Enable Multi-Factor Authentication:</strong> MFA adds a crucial second layer of security even if credentials leak.
            </li>
          </ul>
        </div>

        {/* Quick Reset Settings */}
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset to Default Settings</span>
        </button>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content: Interactive Generator & Results
  // ---------------------------------------------------------------------------

  const workspaceContent = (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* ── Left Column: Generator Controls (7 cols) ── */}
      <div className="space-y-6 lg:col-span-7">
        {/* Warning if Web Crypto API is missing */}
        {!hasSecureCrypto && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <p className="font-semibold">Web Crypto API Unavailable</p>
              <p className="mt-0.5">
                Your browser environment does not support `crypto.getRandomValues()`. Insecure pseudo-random generation is disabled for your safety.
              </p>
            </div>
          </div>
        )}

        {/* Validation or Error Message */}
        {errorMessage && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-semibold">Adjustment Needed</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Password Length Configuration Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Password Length
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Chars:</span>
              <input
                type="number"
                min={8}
                max={128}
                value={options.length}
                onChange={(e) => handleLengthChange(parseInt(e.target.value, 10) || 8)}
                className="h-8 w-16 rounded-lg border border-border bg-background px-2 text-center text-xs font-mono font-bold text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <input
              type="range"
              min={8}
              max={128}
              value={options.length}
              onChange={(e) => handleLengthChange(parseInt(e.target.value, 10))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-muted accent-primary"
            />

            {/* Quick length presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-muted-foreground mr-1">Quick pick:</span>
              {[8, 12, 16, 20, 24, 32, 64].map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => handleLengthChange(len)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                    options.length === len
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Character Categories Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Character Variety
            </span>
            <span className="text-[11px] text-muted-foreground">Select one or more</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Uppercase */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-all ${
                options.includeUppercase
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={options.includeUppercase}
                  onChange={() => handleToggleCategory("includeUppercase")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Uppercase (A–Z)</span>
                  <span className="text-[10px] font-mono text-muted-foreground block">ABC...XYZ</span>
                </div>
              </div>
            </label>

            {/* Lowercase */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-all ${
                options.includeLowercase
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={options.includeLowercase}
                  onChange={() => handleToggleCategory("includeLowercase")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Lowercase (a–z)</span>
                  <span className="text-[10px] font-mono text-muted-foreground block">abc...xyz</span>
                </div>
              </div>
            </label>

            {/* Numbers */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-all ${
                options.includeNumbers
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={options.includeNumbers}
                  onChange={() => handleToggleCategory("includeNumbers")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Numbers (0–9)</span>
                  <span className="text-[10px] font-mono text-muted-foreground block">0123456789</span>
                </div>
              </div>
            </label>

            {/* Symbols */}
            <label
              className={`flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-all ${
                options.includeSymbols
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={options.includeSymbols}
                  onChange={() => handleToggleCategory("includeSymbols")}
                  className="h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">Symbols (!@#$%)</span>
                  <span className="text-[10px] font-mono text-muted-foreground block">!@#$%^&*()_+</span>
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Exclusion & Custom Rules Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Exclusion Rules
            </span>
            <span className="text-[11px] text-muted-foreground">Readability & compatibility</span>
          </div>

          <div className="space-y-4">
            {/* Exclude Ambiguous Characters */}
            <label
              className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-all ${
                options.excludeAmbiguous
                  ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <input
                type="checkbox"
                checked={options.excludeAmbiguous}
                onChange={handleToggleAmbiguous}
                className="h-4 w-4 mt-0.5 rounded border-border text-primary accent-primary cursor-pointer"
              />
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-foreground block">
                  Exclude ambiguous characters
                </span>
                <span className="text-[11px] text-muted-foreground block leading-tight">
                  Omits visually similar characters: <code className="font-mono font-bold text-foreground">0</code> and <code className="font-mono font-bold text-foreground">O</code>, <code className="font-mono font-bold text-foreground">1</code>, <code className="font-mono font-bold text-foreground">l</code>, and <code className="font-mono font-bold text-foreground">I</code>.
                </span>
              </div>
            </label>

            {/* Custom Excluded Characters Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Exclude specific characters</span>
                <span className="text-[10px] font-normal text-muted-foreground">Optional</span>
              </label>
              <input
                type="text"
                value={options.customExcludedChars}
                onChange={(e) => handleCustomExcludedChange(e.target.value)}
                placeholder='e.g. <>"{}|/\~'
                className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground focus:border-primary focus:outline-none placeholder:text-muted-foreground/60"
              />
              <span className="text-[11px] text-muted-foreground block">
                Any characters entered here will be removed from the active generation pool.
              </span>
            </div>
          </div>
        </div>

        {/* Bulk Generation Quantity Selector */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Generation Quantity
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground font-mono">
              {bulkCount === 1 ? "Single mode" : `${bulkCount} passwords`}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {[1, 5, 10, 20, 50].map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => handleBulkCountChange(count)}
                className={`flex flex-col items-center justify-center rounded-xl border py-2.5 transition-all text-xs ${
                  bulkCount === count
                    ? "border-primary bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "border-border bg-background text-foreground hover:bg-muted/60"
                }`}
              >
                <span className="font-mono font-bold text-sm">{count}</span>
                <span className="text-[10px] opacity-80">{count === 1 ? "Single" : "Batch"}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Column: Generated Password & Strength Meter (5 cols) ── */}
      <div className="space-y-6 lg:col-span-5">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5 sticky top-24">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {bulkCount > 1 ? "Generated Passwords" : "Generated Password"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? "Hide password characters" : "Show password characters"}
                className="flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Show</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Primary Prominent Password Card */}
          <div className="space-y-3">
            <div className="relative rounded-2xl border border-border/80 bg-muted/20 p-4 transition-all">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1 overflow-x-auto py-1">
                  <p className="font-mono text-base sm:text-lg font-bold tracking-wider text-foreground break-all select-all leading-relaxed">
                    {showPassword
                      ? primaryPassword || "Select settings"
                      : "•".repeat(Math.min(primaryPassword.length || 16, 32))}
                  </p>
                </div>
              </div>

              {/* Character Details Chips */}
              {primaryPasswordResult && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/40 pt-2.5 text-[10px] font-mono text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Hash className="h-3 w-3" />
                    {primaryPassword.length} chars
                  </span>
                  <span>•</span>
                  <span>Pool: {primaryPasswordResult.poolSize}</span>
                  <span>•</span>
                  <span className="text-primary font-semibold">
                    ~{primaryPasswordResult.entropy} bits entropy
                  </span>
                </div>
              )}
            </div>

            {/* Quick Actions: Copy and Regenerate */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCopySingle(primaryPassword, "primary")}
                disabled={!primaryPassword}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {copiedId === "primary" ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Password</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRegenerate}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
              >
                <RefreshCw className={`h-4 w-4 ${isRegenerating ? "animate-spin text-primary" : ""}`} />
                <span>Regenerate</span>
              </button>
            </div>

            {/* Clipboard Feedback Banner */}
            {copyFeedback && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{copyFeedback}</span>
              </div>
            )}
          </div>

          {/* Strength Analysis & Entropy Bar */}
          {liveStrength && (
            <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">Entropy & Strength</span>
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

              {/* Progress Bar */}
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

              <div className="space-y-1.5 text-[11px] text-muted-foreground leading-relaxed">
                <p className="text-foreground font-medium">{liveStrength.description}</p>
                <p className="flex items-center gap-1 text-[10px]">
                  <Info className="h-3 w-3 shrink-0" />
                  <span>
                    Estimated ~{liveStrength.entropyBits} bits based on {options.length} chars & pool of {liveStrength.poolSize}.
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Bulk Passwords List (Visible when bulkCount > 1) */}
          {bulkCount > 1 && passwords.length > 1 && (
            <div className="space-y-3 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Batch Output ({passwords.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted transition-colors"
                  >
                    {copiedId === "all" ? (
                      <>
                        <Check className="h-3 w-3 text-primary" />
                        <span className="text-primary">All Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy All</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1.5 rounded-xl border border-border/80 bg-muted/20 p-2 text-xs">
                {passwords.map((res, index) => {
                  const isCopied = copiedId === `bulk-${index}`;
                  const isSelected = activePasswordIndex === index;
                  return (
                    <div
                      key={index}
                      className={`flex items-center justify-between gap-2 rounded-lg p-2 transition-all ${
                        isSelected
                          ? "bg-primary/10 border border-primary/30"
                          : "hover:bg-muted/60"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePasswordIndex(index)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        <span className="font-mono text-[10px] text-muted-foreground w-4 shrink-0">
                          {index + 1}.
                        </span>
                        <span className="font-mono text-xs font-medium text-foreground truncate">
                          {showPassword ? res.password : "•".repeat(Math.min(res.password.length, 20))}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopySingle(res.password, `bulk-${index}`)}
                        title="Copy this password"
                        className="p-1.5 rounded-md hover:bg-background text-muted-foreground hover:text-foreground transition-colors shrink-0"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Privacy Note Guarantee */}
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 text-[11px] text-muted-foreground flex items-center gap-2.5">
            <Lock className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Generated locally in your browser. Passwords are never sent, stored or tracked.
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={passwordGeneratorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
