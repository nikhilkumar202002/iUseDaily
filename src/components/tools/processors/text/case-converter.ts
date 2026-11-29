/**
 * case-converter.ts
 *
 * Comprehensive, Unicode-aware case conversion utilities for iUseDaily.
 *
 * Implements 12 distinct casing styles:
 *  1. UPPERCASE
 *  2. lowercase
 *  3. Sentence case
 *  4. Title Case (with configurable minor words preservation)
 *  5. Capitalized Case
 *  6. aLtErNaTiNg cAsE
 *  7. InVeRsE CaSe
 *  8. camelCase
 *  9. PascalCase
 * 10. snake_case
 * 11. kebab-case
 * 12. CONSTANT_CASE
 *
 * Rules:
 *  - Locale-aware where practical (toLocaleUpperCase / toLocaleLowerCase).
 *  - Preserves Unicode accents, marks, CJK and emoji without corruption.
 *  - Preserves line breaks for text and multi-line identifier lists.
 *  - Handles contractions (don't, it's) and hyphenated words cleanly.
 */

export type CaseMode =
  | "upper"
  | "lower"
  | "sentence"
  | "title"
  | "capitalized"
  | "alternating"
  | "inverse"
  | "camel"
  | "pascal"
  | "snake"
  | "kebab"
  | "constant";

export interface CaseOption {
  id: CaseMode;
  name: string;
  badge: string;
  description: string;
  category: "standard" | "code" | "stylized";
}

export const CASE_OPTIONS: readonly CaseOption[] = [
  // Standard
  {
    id: "sentence",
    name: "Sentence case",
    badge: "Sentence case",
    description: "Capitalize the first letter of each sentence",
    category: "standard",
  },
  {
    id: "lower",
    name: "lowercase",
    badge: "lowercase",
    description: "Convert all letters to lowercase",
    category: "standard",
  },
  {
    id: "upper",
    name: "UPPERCASE",
    badge: "UPPERCASE",
    description: "Convert all letters to uppercase",
    category: "standard",
  },
  {
    id: "title",
    name: "Title Case",
    badge: "Title Case",
    description: "Capitalize major words; keep minor words lowercase",
    category: "standard",
  },
  {
    id: "capitalized",
    name: "Capitalized Case",
    badge: "Capitalized Case",
    description: "Capitalize the first letter of every word",
    category: "standard",
  },

  // Code / Developer
  {
    id: "camel",
    name: "camelCase",
    badge: "camelCase",
    description: "Join words, lowercase first word, capitalize rest",
    category: "code",
  },
  {
    id: "pascal",
    name: "PascalCase",
    badge: "PascalCase",
    description: "Join words and capitalize each word",
    category: "code",
  },
  {
    id: "snake",
    name: "snake_case",
    badge: "snake_case",
    description: "Lowercase words separated by underscores",
    category: "code",
  },
  {
    id: "kebab",
    name: "kebab-case",
    badge: "kebab-case",
    description: "Lowercase words separated by hyphens",
    category: "code",
  },
  {
    id: "constant",
    name: "CONSTANT_CASE",
    badge: "CONSTANT_CASE",
    description: "Uppercase words separated by underscores",
    category: "code",
  },

  // Stylized
  {
    id: "alternating",
    name: "aLtErNaTiNg cAsE",
    badge: "aLtErNaTiNg",
    description: "Alternate character casing starting with lowercase",
    category: "stylized",
  },
  {
    id: "inverse",
    name: "InVeRsE CaSe",
    badge: "InVeRsE cAsE",
    description: "Reverse the casing of each individual character",
    category: "stylized",
  },
] as const;

/** Common English minor words (articles, coordinating conjunctions, short prepositions) */
export const DEFAULT_TITLE_MINOR_WORDS: ReadonlySet<string> = new Set([
  "a", "an", "the", "and", "but", "or", "for", "nor", "as", "at",
  "by", "for", "from", "in", "into", "near", "of", "on", "onto", "to",
  "with", "per", "via", "vs", "versus"
]);

export interface CaseConvertOptions {
  preserveMinorWords?: boolean;
  minorWords?: ReadonlySet<string>;
  locale?: string;
}

/**
 * Split a single line or phrase into word tokens for programming identifier casing.
 * Handles existing camelCase, PascalCase, snake_case, kebab-case, punctuation and numbers.
 */
function splitWordsForCode(line: string): string[] {
  return line
    // Strip apostrophes so contractions don't become multiple words (e.g. don't -> dont)
    .replace(/['\u2019]/gu, "")
    // Handle camelCase transition: e.g. "myVariable" -> "my Variable"
    .replace(/([\p{Ll}\p{M}])([\p{Lu}])/gu, "$1 $2")
    // Handle acronym followed by capitalized word: e.g. "XMLHTTP" + "Request"
    .replace(/([\p{Lu}]+)([\p{Lu}][\p{Ll}\p{M}])/gu, "$1 $2")
    // Handle numbers followed by uppercase letter: e.g. "item23Value" -> "item23 Value"
    .replace(/([\p{N}])([\p{Lu}])/gu, "$1 $2")
    // Replace non-alphanumeric characters with spaces
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Convert text to Sentence case.
 * Lowercases text, then capitalizes:
 * - Start of string
 * - Start of each newline / paragraph
 * - First letter following terminal punctuation (. ! ?)
 */
export function toSentenceCase(text: string, locale?: string): string {
  if (!text) return "";
  const lower = text.toLocaleLowerCase(locale);
  return lower.replace(
    /(^|[.!?]+(?:\s+|\s*["'\u201c\u201d\u2018\u2019)\]]+\s*)|\r?\n\s*)([^\p{L}\p{M}\p{N}]*)([\p{L}])/gu,
    (_match, prefix, nonWord, char) => prefix + nonWord + char.toLocaleUpperCase(locale)
  );
}

/**
 * Convert text to Title Case.
 * Capitalizes major words while optionally keeping minor words lowercase in the middle of lines.
 */
export function toTitleCase(
  text: string,
  options: CaseConvertOptions = {}
): string {
  if (!text) return "";
  const preserveMinor = options.preserveMinorWords !== false;
  const minorSet = options.minorWords ?? DEFAULT_TITLE_MINOR_WORDS;
  const locale = options.locale;

  // Preserve newlines
  return text
    .split(/(\r?\n)/)
    .map((segment, segIdx) => {
      if (segIdx % 2 === 1 || !segment.trim()) return segment;

      const tokens = segment.split(/(\s+)/);
      const wordIndices: number[] = [];
      tokens.forEach((t, i) => {
        if (!/^\s+$/.test(t)) wordIndices.push(i);
      });

      const firstWordIdx = wordIndices[0];
      const lastWordIdx = wordIndices[wordIndices.length - 1];

      return tokens
        .map((token, idx) => {
          if (/^\s+$/.test(token)) return token;

          // Extract leading punctuation, core word, trailing punctuation
          const match = token.match(
            /^([^\p{L}\p{M}\p{N}]*)([\p{L}\p{M}\p{N}''_-]+)([^\p{L}\p{M}\p{N}]*)$/u
          );
          if (!match) return token;

          const [, lead, core, trail] = match;
          const lower = core.toLocaleLowerCase(locale);
          const isFirst = idx === firstWordIdx;
          const isLast = idx === lastWordIdx;

          // Hyphenated or underscore-separated words
          if (core.includes("-") || core.includes("_")) {
            const separator = core.includes("-") ? "-" : "_";
            const parts = core.split(separator).map((part, pIdx) => {
              const pLower = part.toLocaleLowerCase(locale);
              if (
                preserveMinor &&
                !isFirst &&
                !isLast &&
                pIdx > 0 &&
                minorSet.has(pLower)
              ) {
                return pLower;
              }
              return (
                part.charAt(0).toLocaleUpperCase(locale) +
                part.slice(1).toLocaleLowerCase(locale)
              );
            });
            return lead + parts.join(separator) + trail;
          }

          if (preserveMinor && !isFirst && !isLast && minorSet.has(lower)) {
            return lead + lower + trail;
          }

          return (
            lead +
            core.charAt(0).toLocaleUpperCase(locale) +
            core.slice(1).toLocaleLowerCase(locale) +
            trail
          );
        })
        .join("");
    })
    .join("");
}

/**
 * Convert text to Capitalized Case.
 * Capitalizes the first letter of EVERY word, and lowercases subsequent letters in the word.
 * Preserves internal apostrophes in contractions (e.g. Don't).
 */
export function toCapitalizedCase(text: string, locale?: string): string {
  if (!text) return "";
  let prevIsLetter = false;
  let result = "";
  for (const char of text) {
    const isLetter = /\p{L}/u.test(char);
    if (isLetter) {
      result += prevIsLetter
        ? char.toLocaleLowerCase(locale)
        : char.toLocaleUpperCase(locale);
      prevIsLetter = true;
    } else {
      result += char;
      // Contractions like Don't remain capitalized as one word
      if (char === "'" || char === "\u2019") {
        // preserve letter continuity
      } else {
        prevIsLetter = false;
      }
    }
  }
  return result;
}

/**
 * Convert text to aLtErNaTiNg cAsE.
 * Alternates casing for letters, skipping spaces and punctuation so the pattern is unbroken.
 */
export function toAlternatingCase(text: string, locale?: string): string {
  if (!text) return "";
  let letterIndex = 0;
  let result = "";
  for (const char of text) {
    if (/\p{L}/u.test(char)) {
      result +=
        letterIndex % 2 === 0
          ? char.toLocaleLowerCase(locale)
          : char.toLocaleUpperCase(locale);
      letterIndex++;
    } else {
      result += char;
    }
  }
  return result;
}

/**
 * Convert text to InVeRsE CaSe.
 * Reverses the case of each individual character: uppercase becomes lowercase, lowercase becomes uppercase.
 */
export function toInverseCase(text: string, locale?: string): string {
  if (!text) return "";
  let result = "";
  for (const char of text) {
    const upper = char.toLocaleUpperCase(locale);
    const lower = char.toLocaleLowerCase(locale);
    if (char === upper && char !== lower) {
      result += lower;
    } else if (char === lower && char !== upper) {
      result += upper;
    } else {
      result += char;
    }
  }
  return result;
}

/**
 * Convert text to camelCase.
 * Preserves line breaks for multi-line variable lists.
 */
export function toCamelCase(text: string, locale?: string): string {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      const words = splitWordsForCode(line);
      if (!words.length) return line;
      return words
        .map((w, i) =>
          i === 0
            ? w.toLocaleLowerCase(locale)
            : w.charAt(0).toLocaleUpperCase(locale) +
              w.slice(1).toLocaleLowerCase(locale)
        )
        .join("");
    })
    .join("\n");
}

/**
 * Convert text to PascalCase.
 * Preserves line breaks for multi-line variable lists.
 */
export function toPascalCase(text: string, locale?: string): string {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      const words = splitWordsForCode(line);
      if (!words.length) return line;
      return words
        .map(
          (w) =>
            w.charAt(0).toLocaleUpperCase(locale) +
            w.slice(1).toLocaleLowerCase(locale)
        )
        .join("");
    })
    .join("\n");
}

/**
 * Convert text to snake_case.
 * Preserves line breaks for multi-line variable lists.
 */
export function toSnakeCase(text: string, locale?: string): string {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      const words = splitWordsForCode(line);
      if (!words.length) return line;
      return words.map((w) => w.toLocaleLowerCase(locale)).join("_");
    })
    .join("\n");
}

/**
 * Convert text to kebab-case.
 * Preserves line breaks for multi-line variable lists.
 */
export function toKebabCase(text: string, locale?: string): string {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      const words = splitWordsForCode(line);
      if (!words.length) return line;
      return words.map((w) => w.toLocaleLowerCase(locale)).join("-");
    })
    .join("\n");
}

/**
 * Convert text to CONSTANT_CASE.
 * Preserves line breaks for multi-line variable lists.
 */
export function toConstantCase(text: string, locale?: string): string {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      const words = splitWordsForCode(line);
      if (!words.length) return line;
      return words.map((w) => w.toLocaleUpperCase(locale)).join("_");
    })
    .join("\n");
}

/**
 * Master dispatcher for all 12 case modes.
 */
export function convertCase(
  text: string,
  mode: CaseMode,
  options: CaseConvertOptions = {}
): string {
  if (!text) return "";
  const locale = options.locale;

  switch (mode) {
    case "upper":
      return text.toLocaleUpperCase(locale);
    case "lower":
      return text.toLocaleLowerCase(locale);
    case "sentence":
      return toSentenceCase(text, locale);
    case "title":
      return toTitleCase(text, options);
    case "capitalized":
      return toCapitalizedCase(text, locale);
    case "alternating":
      return toAlternatingCase(text, locale);
    case "inverse":
      return toInverseCase(text, locale);
    case "camel":
      return toCamelCase(text, locale);
    case "pascal":
      return toPascalCase(text, locale);
    case "snake":
      return toSnakeCase(text, locale);
    case "kebab":
      return toKebabCase(text, locale);
    case "constant":
      return toConstantCase(text, locale);
    default:
      return text;
  }
}
