"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  KeyRound,
  Eye,
  EyeOff,
  Trash2,
  Clipboard,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Hash,
  Layers,
  Sparkles,
  ArrowRight,
  Lock,
  Lightbulb,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  assessPasswordStrength,
} from "@/src/components/tools/processors/other/password-checker";

// -----------------------------------------------------------------------------
// Tool Metadata
// -----------------------------------------------------------------------------

const passwordCheckerMetadata: ToolMetadata = {
  id: "password-checker",
  name: "Password Strength Checker",
  description:
    "Free online password strength checker. Analyze password complexity, calculate theoretical entropy, detect sequential patterns and common credential breaches, and review actionable security recommendations in real-time.",
  category: "Other",
  categoryHref: "/tools?category=Other",
  icon: KeyRound,
  badge: "Free & Private",
  privacyNote:
    "Your password is analyzed locally in your browser. iUseDaily never uploads, stores or logs your password.",
  instructions: [
    {
      step: 1,
      title: "Enter or paste your password",
      description:
        "Type or paste your password into the secure input field. Toggle character visibility using the eye icon if needed.",
    },
    {
      step: 2,
      title: "Review live strength & entropy",
      description:
        "Instantly view the 5-tier strength meter, character pool variety, and theoretical vs practical entropy calculations.",
    },
    {
      step: 3,
      title: "Inspect patterns & recommendations",
      description:
        "Check for common credential vulnerabilities such as dictionary words, keyboard sequences, or repeated characters.",
    },
  ],
  features: [
    {
      title: "Browser-Based Processing",
      description:
        "Password evaluation runs entirely in your browser's local memory. Zero network calls, zero logs, and zero telemetry.",
      icon: Lock,
    },
    {
      title: "Multi-Factor Pattern Detection",
      description:
        "Identifies sequential digits (1234), keyboard walks (qwerty), repeated characters (aaaa), and common dictionary passwords.",
      icon: AlertTriangle,
    },
    {
      title: "Realistic Entropy Estimation",
      description:
        "Calculates both theoretical entropy (bits = L × log₂(R)) and practical entropy adjusted for real-world cracking heuristics.",
      icon: Sparkles,
    },
    {
      title: "Passphrase Guidance",
      description:
        "Learn how multi-word passphrases provide higher cryptographic entropy while being easier to remember.",
      icon: Lightbulb,
    },
  ],
  faqs: [
    {
      question: "Is it safe to test my real password here?",
      answer:
        "Use invented examples. The checker evaluates your entry in the browser and does not send it to a strength-checking service. Leave active account passwords out of the tool.",
    },
    {
      question: "How is the strength score calculated?",
      answer:
        "We evaluate five factors: total length (Unicode-aware), character variety (lower, upper, numbers, symbols, unicode), sequential sequences, keyboard walks, repeated patterns, and matches against local dictionary lists.",
    },
    {
      question: "What is the difference between theoretical and practical entropy?",
      answer:
        "Theoretical entropy assumes every character was chosen uniformly at random from the pool. Practical entropy penalizes predictable human choices like '123' at the end, dictionary words, or keyboard walks.",
    },
    {
      question: "Why are passphrases recommended over complex short passwords?",
      answer:
        "A 4-word random passphrase (like 'correct-horse-battery-staple') has ~77 bits of entropy, which is virtually uncrackable with current hardware, yet vastly easier for humans to type and remember without writing it down.",
    },
    { question: "Can the checker tell whether a password appeared in a breach?", answer: "No. A strength estimate is different from a breach history check." },
    { question: "Why can a long password still score poorly?", answer: "Common phrases, repeated characters or predictable patterns can make a long password easier to guess." },
    { question: "How can I test an idea without using a live password?", answer: "Use an invented example with a similar length and pattern. Do not reuse a tested example as a real password." },
    { question: "Is the displayed time to guess a prediction?", answer: "It is an estimate based on assumptions about the attack. A real guessing rate and the account’s protections can differ." },
    { question: "What is a useful next step after a weak result?", answer: "Generate a longer, unique password that the service accepts and save it in a password manager." },
    { question: "Will changing one character make an old password safe to reuse?", answer: "A small change can still leave a predictable pattern. Generate a fresh password for the account instead." },
  ],
};

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export default function PasswordCheckerPage() {
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(true);

  // Live assessment
  const assessmentObservation = useMemo(() => measureToolResult(() => {
    return assessPasswordStrength(password);
  }), [password]);
  const assessment = assessmentObservation.value;
  useToolResult("analyze", assessmentObservation, Boolean(assessment) ? "complete" : false);

  // Handlers
  const handleClear = () => {
    setPassword("");
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setPassword(text);
      }
    } catch {
      // Ignore clipboard read rejection
    }
  };

  // ---------------------------------------------------------------------------
  // Sidebar Content: NIST Guidelines & Companion Tools
  // ---------------------------------------------------------------------------

  const sidebarContent = (
    <ToolSidebar title="Security Standards & Tips">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* NIST Digital Identity Guidelines */}
        <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>NIST Guidelines Summary</span>
          </div>
          <ul className="space-y-2 text-[11px] text-muted-foreground leading-relaxed list-disc list-inside">
            <li>
              <strong>Prioritize Length:</strong> Recommend minimum 12–16 characters for critical accounts.
            </li>
            <li>
              <strong>Eliminate Predictability:</strong> Avoid sequential characters, dictionary words, and common substitutions.
            </li>
            <li>
              <strong>No Mandatory Resets:</strong> Regular 90-day resets lead to predictable variations (e.g. Spring2026!).
            </li>
            <li>
              <strong>Always Use MFA:</strong> Multi-Factor Authentication prevents breaches even if passwords leak.
            </li>
          </ul>
        </div>

        {/* Link to Password Generator */}
        <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3 dark:bg-primary/10">
          <span className="font-semibold text-foreground block text-xs">Need a secure password?</span>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Generate cryptographically strong passwords using our browser-based Web Crypto generator.
          </p>
          <Link
            href="/tools/other/password-generator"
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline pt-1 text-xs"
          >
            <span>Open Password Generator</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Clear Action */}
        <button
          type="button"
          onClick={handleClear}
          disabled={!password}
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear Entered Password</span>
        </button>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content
  // ---------------------------------------------------------------------------

  const workspaceContent = (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* ── Left Column: Password Input & Deep Diagnostics (7 cols) ── */}
      <div className="space-y-6 lg:col-span-7">
        {/* Password Input Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Enter Password to Test
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 font-mono text-xs font-semibold text-muted-foreground">
                <Hash className="h-3 w-3" />
                {assessment.passwordLength} chars
              </span>
            </div>
          </div>

          {/* Input field with action buttons */}
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Type or paste a password to check..."
              autoComplete="off"
              spellCheck={false}
              className="h-12 w-full rounded-xl border border-border bg-background pl-4 pr-24 font-mono text-sm font-medium text-foreground focus:border-primary focus:outline-none placeholder:font-sans placeholder:text-muted-foreground"
            />
            <div className="absolute right-2 top-2 flex items-center gap-1">
              {password && (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear password"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handlePaste}
                title="Paste from clipboard"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <Clipboard className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? "Hide password" : "Show password"}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Privacy reassurance pill */}
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1">
            <Lock className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Analyzed in-memory. Never uploaded, logged, or stored.</span>
          </div>
        </div>

        {/* Character Categories Detected Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Character Variety Detected
            </span>
            <span className="text-[11px] font-mono text-muted-foreground">
              {assessment.variety.categoriesCount} of 4 categories
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Lowercase */}
            <div
              className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs transition-all ${
                assessment.variety.hasLowercase
                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-border bg-muted/20 text-muted-foreground"
              }`}
            >
              {assessment.variety.hasLowercase ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <div>
                <span className="font-semibold block text-[11px]">Lowercase</span>
                <span className="text-[10px] font-mono">a–z</span>
              </div>
            </div>

            {/* Uppercase */}
            <div
              className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs transition-all ${
                assessment.variety.hasUppercase
                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-border bg-muted/20 text-muted-foreground"
              }`}
            >
              {assessment.variety.hasUppercase ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <div>
                <span className="font-semibold block text-[11px]">Uppercase</span>
                <span className="text-[10px] font-mono">A–Z</span>
              </div>
            </div>

            {/* Numbers */}
            <div
              className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs transition-all ${
                assessment.variety.hasNumbers
                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-border bg-muted/20 text-muted-foreground"
              }`}
            >
              {assessment.variety.hasNumbers ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <div>
                <span className="font-semibold block text-[11px]">Numbers</span>
                <span className="text-[10px] font-mono">0–9</span>
              </div>
            </div>

            {/* Symbols */}
            <div
              className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs transition-all ${
                assessment.variety.hasSymbols
                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-border bg-muted/20 text-muted-foreground"
              }`}
            >
              {assessment.variety.hasSymbols ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <div>
                <span className="font-semibold block text-[11px]">Symbols</span>
                <span className="text-[10px] font-mono">!@#$%^</span>
              </div>
            </div>
          </div>
        </div>

        {/* Vulnerability & Pattern Detection Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Vulnerability & Pattern Audit
            </span>
            <span className="text-[11px] text-muted-foreground">Automated weakness check</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {/* Common Password Check */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 p-3">
              <div className="space-y-0.5">
                <span className="font-semibold text-foreground block">
                  Common Credential Match
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Checks against over 200+ notorious leaked passwords and leetspeak substitutions.
                </span>
              </div>
              {assessment.patterns.isCommonPassword ? (
                <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 shrink-0">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Found in breach list</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>No match</span>
                </span>
              )}
            </div>

            {/* Sequential Numbers Check */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 p-3">
              <div className="space-y-0.5">
                <span className="font-semibold text-foreground block">
                  Sequential Numbers
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Detects incrementing or decrementing number sequences (e.g. 1234, 9876).
                </span>
              </div>
              {assessment.patterns.hasSequentialNumbers ? (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 shrink-0">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Sequential digits</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>None</span>
                </span>
              )}
            </div>

            {/* Sequential Alphabetical Check */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 p-3">
              <div className="space-y-0.5">
                <span className="font-semibold text-foreground block">
                  Alphabetical Sequences
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Detects sequential letters in alphabetical order (e.g. abcd, zyxw).
                </span>
              </div>
              {assessment.patterns.hasSequentialLetters ? (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 shrink-0">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Sequential letters</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>None</span>
                </span>
              )}
            </div>

            {/* Keyboard Walks Check */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 p-3">
              <div className="space-y-0.5">
                <span className="font-semibold text-foreground block">
                  Keyboard Walking Patterns
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Detects adjacent key patterns on standard QWERTY rows (e.g. qwerty, asdfgh).
                </span>
              </div>
              {assessment.patterns.hasKeyboardWalk ? (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 shrink-0">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Keyboard pattern</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>None</span>
                </span>
              )}
            </div>

            {/* Repeated Characters Check */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 p-3">
              <div className="space-y-0.5">
                <span className="font-semibold text-foreground block">
                  Repeated Characters / Blocks
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Detects triple consecutive characters (e.g. aaa, 111) or repeated words (e.g. abcabc).
                </span>
              </div>
              {assessment.patterns.hasRepeatedChars || assessment.patterns.hasRepeatedPattern ? (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 shrink-0">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Repetition found</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>None</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Passphrase Guidance Section */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-border/60 pb-3">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Passphrase Strategy Guide
            </span>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <p>
              Instead of wrestling with hard-to-remember short passwords like <code className="font-mono text-foreground font-semibold">K7$j#9</code>, cybersecurity authorities recommend using a <strong>multi-word passphrase</strong>.
            </p>

            <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2">
              <span className="text-xs font-semibold text-foreground block">
                Passphrase Structure Example:
              </span>
              <p className="font-mono text-sm font-bold text-primary select-all">
                correct-horse-battery-staple
              </p>
              <p className="text-[11px] text-muted-foreground">
                Composed of 4 or 5 unrelated words separated by hyphens. It provides over <strong>77+ bits of cryptographic entropy</strong>, yet is easy for humans to type accurately on mobile keyboards without transcription errors.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right Column: Strength Meter & Recommendations (5 cols) ── */}
      <div className="space-y-6 lg:col-span-5">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5 sticky top-24">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Strength Assessment
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                assessment.strengthLevel === "Very Weak"
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400"
                  : assessment.strengthLevel === "Weak"
                  ? "bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-400"
                  : assessment.strengthLevel === "Fair"
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                  : assessment.strengthLevel === "Strong"
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
              }`}
            >
              {assessment.strengthLevel}
            </span>
          </div>

          {/* Prominent Score & Progress Bar */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold tracking-tight font-mono text-foreground">
                {assessment.score}
                <span className="text-sm font-normal text-muted-foreground"> / 100</span>
              </span>
              <span className="text-xs font-semibold text-muted-foreground">
                Security Rating
              </span>
            </div>

            {/* Segmented Strength Bar */}
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full transition-all duration-300 ${
                  assessment.strengthLevel === "Very Weak"
                    ? "bg-rose-600"
                    : assessment.strengthLevel === "Weak"
                    ? "bg-orange-500"
                    : assessment.strengthLevel === "Fair"
                    ? "bg-amber-500"
                    : assessment.strengthLevel === "Strong"
                    ? "bg-blue-600"
                    : "bg-emerald-600"
                }`}
                style={{ width: `${assessment.barPercent}%` }}
              />
            </div>

            <p className="text-xs font-medium text-foreground/90 leading-relaxed">
              {assessment.summary}
            </p>
          </div>

          {/* Entropy Analysis Card */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Layers className="h-4 w-4 text-primary" />
              <span>Entropy Estimation</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg border border-border/60 bg-background p-2.5">
                <span className="text-[10px] text-muted-foreground block">Theoretical</span>
                <span className="text-base font-mono font-bold text-foreground">
                  ~{assessment.theoreticalEntropy}
                </span>
                <span className="text-[10px] text-muted-foreground block">bits</span>
              </div>

              <div className="rounded-lg border border-border/60 bg-background p-2.5">
                <span className="text-[10px] text-muted-foreground block">Practical</span>
                <span className="text-base font-mono font-bold text-primary">
                  ~{assessment.practicalEntropy}
                </span>
                <span className="text-[10px] text-muted-foreground block">bits (adjusted)</span>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Calculated using <code className="font-mono">L × log₂(R)</code> with pool size of {assessment.variety.poolSize}. Practical entropy accounts for pattern repetitions and dictionary vulnerabilities.
            </p>
          </div>

          {/* Actionable Recommendations List */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-primary" />
              <span>Actionable Recommendations</span>
            </span>

            <ul className="space-y-2 text-xs text-muted-foreground">
              {assessment.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-primary font-bold mt-0.5">•</span>
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={passwordCheckerMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
