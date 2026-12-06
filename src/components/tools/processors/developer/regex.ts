/** JavaScript regular expression matching (runs inside a worker in the browser). */

export const regexLimits = { pattern: 4000, text: 1024 * 1024, matches: 5000, replacement: 4000, timeoutMs: 1500 };
export const supportedFlags = ["g", "i", "m", "s", "u", "v", "y", "d"] as const;

export type RegexJob = { pattern: string; flags: string; text: string; replacement?: string };
export type RegexGroup = { name?: string; value?: string; start?: number; end?: number };
export type RegexMatch = { index: number; end: number; value: string; groups: RegexGroup[] };
export type RegexResult = { matches: RegexMatch[]; truncated: boolean; replaced?: string; groupNames: string[] };

export function validateFlags(flags: string) {
  const seen = new Set<string>();
  for (const flag of flags) {
    if (!(supportedFlags as readonly string[]).includes(flag)) throw new Error(`“${flag}” is not a JavaScript regex flag.`);
    if (seen.has(flag)) throw new Error(`The “${flag}” flag is repeated.`);
    seen.add(flag);
  }
  if (seen.has("u") && seen.has("v")) throw new Error("The u and v flags cannot be combined.");
}

/** Compiles a pattern, returning a readable syntax error. */
export function compileRegex(pattern: string, flags: string) {
  if (pattern.length > regexLimits.pattern) throw new Error(`Patterns are limited to ${regexLimits.pattern} characters.`);
  validateFlags(flags);
  try {
    return new RegExp(pattern, flags);
  } catch (error) {
    throw new Error((error as Error).message.replace(/^Invalid regular expression: /, ""));
  }
}

export function runRegex(job: RegexJob): RegexResult {
  if (job.text.length > regexLimits.text) throw new Error("Test text is limited to 1 MB.");
  const flags = job.flags.includes("d") ? job.flags : job.flags + "d";
  const regex = compileRegex(job.pattern, flags);
  const groupNames: string[] = [];
  const matches: RegexMatch[] = [];
  let truncated = false;
  const global = regex.global || regex.sticky;
  const iterable = global ? job.text.matchAll(regex) : [regex.exec(job.text)].filter((m): m is RegExpExecArray => m !== null);
  for (const match of iterable) {
    if (matches.length >= regexLimits.matches) {
      truncated = true;
      break;
    }
    const names = match.groups ? Object.keys(match.groups) : [];
    if (!groupNames.length && names.length) groupNames.push(...names);
    const indices = (match as RegExpMatchArray & { indices?: [number, number][] }).indices;
    const groups: RegexGroup[] = [];
    for (let i = 1; i < match.length; i++) {
      const name = names.find((key) => match.groups![key] === match[i] && indices?.groups?.[key]?.[0] === indices?.[i]?.[0]);
      groups.push({ name, value: match[i], start: indices?.[i]?.[0], end: indices?.[i]?.[1] });
    }
    matches.push({ index: match.index ?? 0, end: (match.index ?? 0) + match[0].length, value: match[0], groups });
    if (!global) break;
  }
  let replaced: string | undefined;
  if (job.replacement !== undefined) {
    if (job.replacement.length > regexLimits.replacement) throw new Error("The replacement is too long.");
    replaced = job.text.replace(regex, job.replacement);
  }
  return { matches, truncated, replaced, groupNames };
}

export const regexExamples = [
  { name: "Email address (simple)", pattern: "[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+", flags: "gi" },
  { name: "ISO date (named groups)", pattern: "(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})", flags: "g" },
  { name: "URL", pattern: "https?:\\/\\/[^\\s/$.?#].[^\\s]*", flags: "gi" },
  { name: "IPv4 address", pattern: "\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b", flags: "g" },
  { name: "Hex colour", pattern: "#(?:[0-9a-fA-F]{3}){1,2}\\b", flags: "g" },
  { name: "Duplicate words", pattern: "\\b(\\w+)\\s+\\1\\b", flags: "gi" },
];

export const sampleRegexText = `Contact support@example.com or sales@example.org.
Release 2026-12-06 shipped to https://iusedaily.app/tools on 192.168.1.20.
Colours: #2563eb and #6366F1. This this sentence repeats a word.`;
