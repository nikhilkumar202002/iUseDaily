/**
 * Character Counter Processor Module
 *
 * Implements Unicode-aware character counting, whitespace separation,
 * character category breakdowns, byte sizes, and social media platform limit audits.
 */

export interface CharacterBreakdown {
  total: number;
  noSpaces: number;
  letters: number;
  uppercase: number;
  lowercase: number;
  digits: number;
  spaces: number;
  newlines: number;
  tabs: number;
  punctuation: number;
  utf8Bytes: number;
  words: number;
  sentences: number;
  paragraphs: number;
  lines: number;
}

export interface PlatformLimit {
  name: string;
  max: number;
  remaining: number;
  percent: number;
  isExceeded: boolean;
  category: "social" | "messaging" | "content";
}

export const PLATFORM_LIMITS = [
  { name: "X (Twitter) Post", max: 280, category: "social" },
  { name: "SMS Message (1 Segment)", max: 160, category: "messaging" },
  { name: "Pinterest Pin Description", max: 500, category: "social" },
  { name: "Instagram Caption", max: 2200, category: "social" },
  { name: "LinkedIn Post", max: 3000, category: "social" },
  { name: "YouTube Title", max: 100, category: "content" },
  { name: "Meta (Facebook) Post", max: 63206, category: "social" },
] as const;

/**
 * Counts Unicode graphemes (visible characters).
 */
export function countGraphemes(text: string): number {
  if (!text) return 0;
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
      let count = 0;
      for (const segment of segmenter.segment(text)) {
        if (segment) count++;
      }
      return count;
    } catch {
      // Fallback
    }
  }
  return Array.from(text).length;
}

/**
 * Computes the exact UTF-8 byte size of a text string.
 */
export function getUtf8ByteSize(text: string): number {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(text).length;
  }
  return encodeURI(text).split(/%..|./).length - 1;
}

/**
 * Performs complete character analysis on a text input.
 */
export function analyzeCharacters(text: string): {
  breakdown: CharacterBreakdown;
  platforms: PlatformLimit[];
} {
  const total = countGraphemes(text);
  const utf8Bytes = getUtf8ByteSize(text);

  if (total === 0) {
    const emptyBreakdown: CharacterBreakdown = {
      total: 0,
      noSpaces: 0,
      letters: 0,
      uppercase: 0,
      lowercase: 0,
      digits: 0,
      spaces: 0,
      newlines: 0,
      tabs: 0,
      punctuation: 0,
      utf8Bytes: 0,
      words: 0,
      sentences: 0,
      paragraphs: 0,
      lines: 0,
    };

    const emptyPlatforms: PlatformLimit[] = PLATFORM_LIMITS.map((p) => ({
      name: p.name,
      max: p.max,
      remaining: p.max,
      percent: 0,
      isExceeded: false,
      category: p.category,
    }));

    return { breakdown: emptyBreakdown, platforms: emptyPlatforms };
  }

  let uppercase = 0;
  let lowercase = 0;
  let digits = 0;
  let spaces = 0;
  let newlines = 0;
  let tabs = 0;
  let punctuation = 0;

  for (const char of text) {
    if (char === " ") {
      spaces++;
    } else if (char === "\n") {
      newlines++;
    } else if (char === "\t") {
      tabs++;
    } else if (char >= "0" && char <= "9") {
      digits++;
    } else if (char >= "a" && char <= "z") {
      lowercase++;
    } else if (char >= "A" && char <= "Z") {
      uppercase++;
    } else if (/[\p{P}\p{S}]/u.test(char)) {
      punctuation++;
    }
  }

  const letters = uppercase + lowercase;
  const noSpaces = countGraphemes(text.replace(/\s/gu, ""));

  // Words count
  const wordsTokens = text.trim() === "" ? [] : text.trim().split(/\s+/).filter(Boolean);
  const words = wordsTokens.length;

  // Paragraphs
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0).length;

  // Lines
  const lines = text.length === 0 ? 0 : text.split("\n").length;

  // Sentences
  const sentenceMatches = text.match(/[^.!?]+[.!?]+(\s|$)/g);
  const sentences = sentenceMatches ? sentenceMatches.length : words > 0 ? 1 : 0;

  const breakdown: CharacterBreakdown = {
    total,
    noSpaces,
    letters,
    uppercase,
    lowercase,
    digits,
    spaces,
    newlines,
    tabs,
    punctuation,
    utf8Bytes,
    words,
    sentences,
    paragraphs,
    lines,
  };

  const platforms: PlatformLimit[] = PLATFORM_LIMITS.map((p) => {
    const remaining = p.max - total;
    const isExceeded = remaining < 0;
    const percent = Math.min(100, Math.round((total / p.max) * 100));
    return {
      name: p.name,
      max: p.max,
      remaining,
      percent,
      isExceeded,
      category: p.category,
    };
  });

  return { breakdown, platforms };
}
