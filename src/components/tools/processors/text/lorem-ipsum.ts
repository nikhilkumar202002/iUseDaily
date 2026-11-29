/**
 * lorem-ipsum.ts
 *
 * High-quality, authentic Latin placeholder text generator for iUseDaily.
 * Implements paragraph, sentence, and word-level generation with classical
 * vocabulary, traditional Cicero opening, configurable lengths, separators, and presets.
 */

export type LoremUnit = "paragraphs" | "sentences" | "words";
export type TextLength = "short" | "medium" | "long";
export type ParagraphSeparator = "blank-line" | "single-line" | "html-p" | "custom";
export type GenerationPreset = "short" | "medium" | "long" | "custom";
export type UseCasePreset = "hero" | "blog" | "product" | "card" | "form" | "mockup";

export interface LoremIpsumOptions {
  unit: LoremUnit;
  quantity: number;
  startWithLorem: boolean;
  randomized: boolean;
  paragraphLength: TextLength;
  sentenceLength: TextLength;
  separator: ParagraphSeparator;
  customSeparator?: string;
}

export const DEFAULT_LOREM_OPTIONS: LoremIpsumOptions = {
  unit: "paragraphs",
  quantity: 3,
  startWithLorem: true,
  randomized: true,
  paragraphLength: "medium",
  sentenceLength: "medium",
  separator: "blank-line",
  customSeparator: "\n\n",
};

/**
 * Authentic classical Latin vocabulary drawn from Cicero's 45 BC treatise
 * "De finibus bonorum et malorum" (On the Ends of Good and Evil).
 */
export const LATIN_VOCABULARY: readonly string[] = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
  "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore", "et",
  "dolore", "magna", "aliqua", "enim", "ad", "minim", "veniam", "quis",
  "nostrud", "exercitation", "ullamco", "laboris", "nisi", "ut", "aliquip",
  "ex", "ea", "commodo", "consequat", "duis", "aute", "irure", "in",
  "reprehenderit", "voluptate", "velit", "esse", "cillum", "eu", "fugiat",
  "nulla", "pariatur", "excepteur", "sint", "occaecat", "cupidatat", "non",
  "proident", "sunt", "in", "culpa", "qui", "officia", "deserunt", "mollit",
  "anim", "id", "est", "laborum", "accusamus", "adipisci", "alias", "aliquam",
  "animi", "aperiam", "architecto", "asperiores", "aspernatur", "assumenda",
  "at", "atque", "aut", "autem", "beatae", "blanditiis", "consequatur",
  "corporis", "corrupti", "cumque", "cupiditate", "delectus", "deleniti",
  "deserunt", "dicta", "dignissimos", "distinctio", "dolorem", "doloremque",
  "dolores", "doloribus", "ducimus", "eaque", "earum", "eius", "eligendi",
  "eos", "error", "eum", "eveniet", "excepturi", "exercitationem", "expedita",
  "explicabo", "facere", "facilis", "harum", "hic", "illo", "illum",
  "impedit", "incidunt", "inventore", "ipsa", "ipsam", "iste", "itaque",
  "iure", "iusto", "laboriosam", "laudantium", "libero", "magnam", "magni",
  "maiores", "maxime", "minima", "minus", "modi", "molestiae", "mollitia",
  "nam", "natus", "necessitatibus", "nemo", "neque", "nesciunt", "nihil",
  "nobis", "nostrum", "numquam", "odio", "odit", "omnis", "optio",
  "perferendis", "perspiciatis", "placeat", "porro", "possimus", "praesentium",
  "provident", "quae", "quaerat", "quam", "quas", "quasi", "quia", "quibusdam",
  "quidem", "quisquam", "quo", "quod", "quos", "ratione", "recusandae",
  "reiciendis", "rem", "repellat", "repudiandae", "rerum", "saepe", "sapiente",
  "sequi", "similique", "soluta", "suscipit", "tempora", "tempore", "temporibus",
  "tenetur", "totam", "ullam", "unde", "vel", "veritatis", "vero", "vitae",
  "voluptas", "voluptatem", "voluptates", "voluptatibus", "voluptatum",
];

export const TRADITIONAL_OPENING_WORDS: readonly string[] = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
  "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore", "et",
  "dolore", "magna", "aliqua",
];

export const TRADITIONAL_OPENING_SENTENCE =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

export const TRADITIONAL_FIRST_PARAGRAPH =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.";

/**
 * Returns word count range for a given sentence length setting.
 */
function getSentenceWordBounds(length: TextLength): { min: number; max: number } {
  switch (length) {
    case "short":
      return { min: 4, max: 8 };
    case "long":
      return { min: 16, max: 25 };
    case "medium":
    default:
      return { min: 9, max: 15 };
  }
}

/**
 * Returns sentence count range for a given paragraph length setting.
 */
function getParagraphSentenceBounds(length: TextLength): { min: number; max: number } {
  switch (length) {
    case "short":
      return { min: 2, max: 4 };
    case "long":
      return { min: 7, max: 11 };
    case "medium":
    default:
      return { min: 4, max: 7 };
  }
}

/**
 * Simple pseudo-random number generator or linear congruential generator for reproducible generation.
 */
class Randomizer {
  private seed: number;

  constructor(randomized: boolean) {
    this.seed = randomized ? Math.floor(Math.random() * 1000000) + 1 : 1234567;
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  range(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  pickWord(): string {
    const idx = Math.floor(this.next() * LATIN_VOCABULARY.length);
    return LATIN_VOCABULARY[idx];
  }
}

/**
 * Generates a single sentence with natural Latin capitalization and comma placement.
 */
export function generateSentence(
  rng: Randomizer,
  length: TextLength,
  forcedStartWords?: readonly string[]
): string {
  const { min, max } = getSentenceWordBounds(length);
  const targetLen = rng.range(min, max);

  const words: string[] = [];

  if (forcedStartWords && forcedStartWords.length > 0) {
    for (const w of forcedStartWords) {
      if (words.length < targetLen) {
        words.push(w);
      }
    }
  }

  while (words.length < targetLen) {
    const w = rng.pickWord();
    // Avoid immediate duplicate word
    if (words[words.length - 1] !== w) {
      words.push(w);
    }
  }

  // Capitalize first letter
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);

  // Add occasional mid-sentence comma if sentence is long enough (>= 9 words)
  if (words.length >= 9 && rng.next() > 0.4) {
    const commaPos = rng.range(3, words.length - 4);
    if (!words[commaPos].endsWith(",")) {
      words[commaPos] += ",";
    }
  }

  return words.join(" ") + ".";
}

/**
 * Generates a single paragraph consisting of multiple grammatically constructed sentences.
 */
export function generateParagraph(
  rng: Randomizer,
  paragraphLength: TextLength,
  sentenceLength: TextLength,
  isFirstParagraph: boolean,
  startWithLorem: boolean
): string {
  // If first paragraph and start with standard Lorem Ipsum, return authentic Cicero block
  if (isFirstParagraph && startWithLorem && paragraphLength === "medium") {
    return TRADITIONAL_FIRST_PARAGRAPH;
  }

  const { min, max } = getParagraphSentenceBounds(paragraphLength);
  const sentenceCount = rng.range(min, max);
  const sentences: string[] = [];

  for (let s = 0; s < sentenceCount; s++) {
    if (isFirstParagraph && s === 0 && startWithLorem) {
      sentences.push(TRADITIONAL_OPENING_SENTENCE);
    } else {
      sentences.push(generateSentence(rng, sentenceLength));
    }
  }

  return sentences.join(" ");
}

/**
 * Generates exact word sequence.
 */
export function generateWords(
  rng: Randomizer,
  count: number,
  startWithLorem: boolean
): string {
  if (count <= 0) return "";

  const words: string[] = [];

  if (startWithLorem) {
    const limit = Math.min(count, TRADITIONAL_OPENING_WORDS.length);
    for (let i = 0; i < limit; i++) {
      words.push(TRADITIONAL_OPENING_WORDS[i]);
    }
  }

  while (words.length < count) {
    const w = rng.pickWord();
    if (words[words.length - 1] !== w) {
      words.push(w);
    }
  }

  // Capitalize first word
  if (words.length > 0) {
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  }

  return words.join(" ");
}

/**
 * Generates exact sentence sequence.
 */
export function generateSentences(
  rng: Randomizer,
  count: number,
  sentenceLength: TextLength,
  startWithLorem: boolean
): string {
  if (count <= 0) return "";

  const sentences: string[] = [];

  for (let i = 0; i < count; i++) {
    if (i === 0 && startWithLorem) {
      sentences.push(TRADITIONAL_OPENING_SENTENCE);
    } else {
      sentences.push(generateSentence(rng, sentenceLength));
    }
  }

  return sentences.join(" ");
}

/**
 * Master generator function.
 */
export function generateLoremIpsum(
  options: Partial<LoremIpsumOptions> = {}
): string {
  const opts: LoremIpsumOptions = {
    ...DEFAULT_LOREM_OPTIONS,
    ...options,
  };

  const qty = Math.max(1, opts.quantity);
  const rng = new Randomizer(opts.randomized);

  // 1. Words mode
  if (opts.unit === "words") {
    return generateWords(rng, qty, opts.startWithLorem);
  }

  // 2. Sentences mode
  if (opts.unit === "sentences") {
    return generateSentences(
      rng,
      qty,
      opts.sentenceLength,
      opts.startWithLorem
    );
  }

  // 3. Paragraphs mode
  const paragraphs: string[] = [];
  for (let p = 0; p < qty; p++) {
    paragraphs.push(
      generateParagraph(
        rng,
        opts.paragraphLength,
        opts.sentenceLength,
        p === 0,
        opts.startWithLorem
      )
    );
  }

  // Format paragraphs according to separator
  if (opts.separator === "html-p") {
    return paragraphs.map((p) => `<p>${p}</p>`).join("\n\n");
  }

  if (opts.separator === "single-line") {
    return paragraphs.join("\n");
  }

  if (opts.separator === "custom") {
    return paragraphs.join(opts.customSeparator ?? "\n\n");
  }

  // Default: blank-line
  return paragraphs.join("\n\n");
}

/**
 * Resolves settings corresponding to a Use Case preset.
 */
export function getUseCasePresetOptions(
  preset: UseCasePreset
): Partial<LoremIpsumOptions> {
  switch (preset) {
    case "hero":
      return {
        unit: "sentences",
        quantity: 2,
        sentenceLength: "short",
        startWithLorem: true,
      };
    case "blog":
      return {
        unit: "paragraphs",
        quantity: 5,
        paragraphLength: "medium",
        sentenceLength: "medium",
        separator: "blank-line",
        startWithLorem: true,
      };
    case "product":
      return {
        unit: "paragraphs",
        quantity: 2,
        paragraphLength: "short",
        sentenceLength: "short",
        separator: "blank-line",
        startWithLorem: true,
      };
    case "card":
      return {
        unit: "words",
        quantity: 25,
        startWithLorem: false,
      };
    case "form":
      return {
        unit: "words",
        quantity: 8,
        startWithLorem: false,
      };
    case "mockup":
      return {
        unit: "paragraphs",
        quantity: 3,
        paragraphLength: "medium",
        sentenceLength: "medium",
        separator: "blank-line",
        startWithLorem: true,
      };
  }
}
