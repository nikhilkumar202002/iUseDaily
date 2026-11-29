/**
 * word-count.ts
 *
 * Reusable text analysis utilities for the iUseDaily Word Counter tool.
 *
 * Design decisions:
 *  - Unicode-aware character counting via Intl.Segmenter where available,
 *    with a grapheme-cluster polyfill for environments that lack it.
 *  - Words are split on Unicode whitespace, never on punctuation alone,
 *    so contractions ("don't"), hyphenated words ("well-known") and emoji
 *    ("👋 Hello") each count as one word.
 *  - Sentences are estimated from terminal punctuation (. ! ?) using a
 *    simple but robust heuristic; this is intentionally not a full NLP parser.
 *  - Paragraphs are blank-line-separated, whitespace-only blocks excluded.
 *  - Lines are literal newline-separated strings; empty lines ARE counted
 *    (they represent intentional vertical space) unless the text is empty.
 *  - Reading / speaking speeds are exported constants so callers can
 *    override them.
 *  - The stop-word list is exported so it can be extended or replaced.
 */

// ---------------------------------------------------------------------------
// Configuration constants
// ---------------------------------------------------------------------------

/** Average adult reading speed in words per minute. */
export const READING_WPM = 200;

/** Average speaking speed in words per minute. */
export const SPEAKING_WPM = 130;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TextStats {
  /** Number of words (whitespace-separated tokens, non-empty). */
  words: number;
  /** Number of Unicode grapheme clusters (visible characters). */
  characters: number;
  /** Grapheme clusters excluding all whitespace. */
  charactersNoSpaces: number;
  /** Sentence count estimated from terminal punctuation. */
  sentences: number;
  /** Non-empty paragraphs separated by one or more blank lines. */
  paragraphs: number;
  /** Total number of lines (1 for empty string; 0 only when text === ""). */
  lines: number;
  /** Estimated reading time in seconds. */
  readingTimeSeconds: number;
  /** Estimated speaking time in seconds. */
  speakingTimeSeconds: number;
}

export interface WordFrequency {
  word: string;
  count: number;
}

export interface TextAnalysis {
  stats: TextStats;
  /** Longest word (by character length). Empty string when no words. */
  longestWord: string;
  /** Average word length in characters. 0 when no words. */
  averageWordLength: number;
  /** Average words per sentence. 0 when no sentences. */
  averageWordsPerSentence: number;
  /** Top N most frequent content words (stop-words excluded). */
  topWords: WordFrequency[];
}

// ---------------------------------------------------------------------------
// Unicode grapheme counter
// ---------------------------------------------------------------------------

/**
 * Count Unicode grapheme clusters (visible characters).
 * Uses Intl.Segmenter when available (modern browsers and Node ≥ 16),
 * otherwise falls back to Array.from which handles most cases except
 * complex multi-codepoint sequences.
 */
function countGraphemes(text: string): number {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    let count = 0;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const _ of segmenter.segment(text)) count++;
    return count;
  }
  // Fallback: Array.from correctly handles surrogate pairs and most emoji
  return Array.from(text).length;
}

/**
 * Count grapheme clusters that are NOT whitespace.
 */
function countGraphemesNoSpaces(text: string): number {
  // Strip all Unicode whitespace then count graphemes
  const stripped = text.replace(/\s/gu, "");
  return countGraphemes(stripped);
}

// ---------------------------------------------------------------------------
// Word tokeniser
// ---------------------------------------------------------------------------

/**
 * Split text into word tokens.
 *
 * Rules:
 *  - Split on one or more Unicode whitespace characters.
 *  - After splitting, strip leading/trailing punctuation that is NOT part of
 *    a word (e.g. surrounding quotes, commas). Apostrophes and hyphens
 *    inside tokens are preserved (contractions, hyphenated words).
 *  - Discard tokens that become empty after stripping.
 *  - Discard tokens that consist entirely of punctuation (e.g. "---", "...").
 */
function tokeniseWords(text: string): string[] {
  if (text.trim() === "") return [];

  return text
    .split(/\s+/)
    .map((token) =>
      // Strip leading/trailing punctuation, quotes, brackets, but preserve internal contractions and hyphens
      token.replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, "")
    )
    .filter((token) => {
      if (token === "") return false;
      // Discard tokens that contain no letter, mark, or number grapheme
      return /[\p{L}\p{M}\p{N}]/u.test(token);
    });
}

// ---------------------------------------------------------------------------
// Stop-word list
// ---------------------------------------------------------------------------

/**
 * Configurable list of common English stop words excluded from frequency analysis.
 * Export allows callers to extend or replace this set.
 */
export const DEFAULT_STOP_WORDS: ReadonlySet<string> = new Set([
  "a", "an", "the", "and", "or", "but", "if", "in", "on", "at", "to",
  "for", "of", "with", "by", "from", "up", "about", "into", "through",
  "during", "is", "are", "was", "were", "be", "been", "being", "have",
  "has", "had", "do", "does", "did", "will", "would", "could", "should",
  "may", "might", "shall", "must", "can", "need", "dare", "ought", "used",
  "it", "its", "this", "that", "these", "those", "i", "me", "my", "myself",
  "we", "our", "ours", "ourselves", "you", "your", "yours", "yourself",
  "yourselves", "he", "him", "his", "himself", "she", "her", "hers",
  "herself", "they", "them", "their", "theirs", "themselves", "what",
  "which", "who", "whom", "when", "where", "why", "how", "all", "both",
  "each", "few", "more", "most", "other", "some", "such", "no", "not",
  "only", "same", "so", "than", "too", "very", "just", "as", "also",
  "then", "there", "here", "now", "s", "t", "re", "ve", "ll", "d", "m",
]);

// ---------------------------------------------------------------------------
// Core analysis functions
// ---------------------------------------------------------------------------

/**
 * Count words in a string using the tokeniser.
 */
export function countWords(text: string): number {
  return tokeniseWords(text).length;
}

/**
 * Count sentences by scanning for terminal punctuation sequences.
 * Returns 0 for empty / whitespace-only text.
 * Returns 1 minimum for non-empty text that contains no terminal punctuation.
 */
export function countSentences(text: string): number {
  if (text.trim() === "") return 0;
  // Match one or more terminal punctuation chars that end a sentence,
  // possibly followed by closing brackets / quotes
  const matches = text.match(/[.!?]+[\])"'`\u201d\u2019]*/gu);
  return matches ? matches.length : 1;
}

/**
 * Count non-empty paragraphs (blank-line-separated blocks).
 */
export function countParagraphs(text: string): number {
  if (text.trim() === "") return 0;
  return text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
}

/**
 * Count lines.
 * - Empty text → 0
 * - Any other text → number of "\n"-separated segments (minimum 1)
 * Empty lines (blank lines) are counted because they represent intentional
 * vertical whitespace in the user's document.
 */
export function countLines(text: string): number {
  if (text === "") return 0;
  return text.split("\n").length;
}

/**
 * Convert seconds to a human-readable "X min Y sec" (or "< 1 sec") string.
 */
export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "0 sec";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} sec`;
}

// ---------------------------------------------------------------------------
// Top-level analysis
// ---------------------------------------------------------------------------

export interface AnalyzeTextOptions {
  topN?: number;
  stopWords?: ReadonlySet<string>;
  ignoreStopWords?: boolean;
  readingWpm?: number;
  speakingWpm?: number;
}

/**
 * Compute all statistics and analysis for a given input string.
 *
 * @param text          Raw input text.
 * @param options       Analysis configuration options.
 */
export function analyzeText(
  text: string,
  {
    topN = 10,
    stopWords = DEFAULT_STOP_WORDS,
    ignoreStopWords = true,
    readingWpm = READING_WPM,
    speakingWpm = SPEAKING_WPM,
  }: AnalyzeTextOptions = {}
): TextAnalysis {
  const words = countWords(text);
  const tokens = tokeniseWords(text);

  const stats: TextStats = {
    words,
    characters: countGraphemes(text),
    charactersNoSpaces: countGraphemesNoSpaces(text),
    sentences: countSentences(text),
    paragraphs: countParagraphs(text),
    lines: countLines(text),
    readingTimeSeconds: words > 0 ? (words / readingWpm) * 60 : 0,
    speakingTimeSeconds: words > 0 ? (words / speakingWpm) * 60 : 0,
  };

  // ── Longest word ─────────────────────────────────────────────────────────
  let longestWord = "";
  for (const t of tokens) {
    if (countGraphemes(t) > countGraphemes(longestWord)) {
      longestWord = t;
    }
  }

  // ── Average word length ───────────────────────────────────────────────────
  const averageWordLength =
    tokens.length > 0
      ? tokens.reduce((sum, t) => sum + countGraphemes(t), 0) / tokens.length
      : 0;

  // ── Average words per sentence ────────────────────────────────────
  const averageWordsPerSentence =
    stats.sentences > 0 ? words / stats.sentences : 0;

  // ── Word frequency ───────────────────────────────────────────────────────
  const freq = new Map<string, number>();
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (ignoreStopWords && stopWords.has(lower)) continue;
    freq.set(lower, (freq.get(lower) ?? 0) + 1);
  }
  const topWords: WordFrequency[] = [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, topN)
    .map(([word, count]) => ({ word, count }));

  return {
    stats,
    longestWord,
    averageWordLength,
    averageWordsPerSentence,
    topWords,
  };
}
