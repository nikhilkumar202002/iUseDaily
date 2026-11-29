
import * as Diff from "diff";
import { countWords } from "./word-count";

export type DiffMode = "lines" | "words" | "chars";

export interface CompareSettings {
  mode: DiffMode;
  caseSensitive: boolean;
  ignoreWhitespace: boolean;
  ignoreBlankLines: boolean;
  trimWhitespace: boolean;
  normalizeLineEndings: boolean;
  ignorePunctuation: boolean;
}

export const DEFAULT_COMPARE_SETTINGS: CompareSettings = {
  mode: "lines",
  caseSensitive: true,
  ignoreWhitespace: false,
  ignoreBlankLines: false,
  trimWhitespace: false,
  normalizeLineEndings: true,
  ignorePunctuation: false,
};

export interface AlignedDiffRow {
  id: string;
  origLineNum?: number;
  origContent?: string;
  origType: "unchanged" | "removed" | "empty";
  modLineNum?: number;
  modContent?: string;
  modType: "unchanged" | "added" | "empty";
}

export interface DiffChunk {
  value: string;
  added?: boolean;
  removed?: boolean;
  count?: number;
}

export interface CompareStats {
  originalWords: number;
  modifiedWords: number;
  originalChars: number;
  modifiedChars: number;
  addedCount: number;
  removedCount: number;
  changedLines: number;
  unchangedCount: number;
  similarityPercentage: number;
}

export interface CompareResult {
  stats: CompareStats;
  alignedRows: AlignedDiffRow[];
  inlineChunks: DiffChunk[];
  unifiedPatch: string;
}

export function preprocessText(
  text: string,
  settings: CompareSettings
): string {
  let result = text;

  if (settings.normalizeLineEndings) {
    result = result.replace(/\r\n/g, "\n");
  }

  if (settings.ignoreBlankLines) {
    result = result
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .join("\n");
  }

  if (settings.trimWhitespace) {
    result = result
      .split("\n")
      .map((line) => line.trim())
      .join("\n");
  }

  if (settings.ignorePunctuation) {
    result = result.replace(/[.,/#!$%^&*;:{}=\-_`~()?"'’]/gu, "");
  }

  return result;
}

function buildAlignedRows(
  chunks: Diff.Change[],
  originalLines: string[],
  modifiedLines: string[]
): {
  rows: AlignedDiffRow[];
  changedLines: number;
  addedLines: number;
  removedLines: number;
  unchangedLines: number;
} {
  const rows: AlignedDiffRow[] = [];
  let origLineNum = 1;
  let modLineNum = 1;
  let origIdx = 0;
  let modIdx = 0;

  let changedLines = 0;
  let addedLines = 0;
  let removedLines = 0;
  let unchangedLines = 0;

  let i = 0;
  let rowId = 0;

  while (i < chunks.length) {
    const chunk = chunks[i];

    if (!chunk.added && !chunk.removed) {
      // Unchanged chunk
      const count = chunk.count || 1;
      for (let c = 0; c < count; c++) {
        const origContent = originalLines[origIdx++] ?? "";
        const modContent = modifiedLines[modIdx++] ?? "";

        rows.push({
          id: `row-${rowId++}`,
          origLineNum: origLineNum++,
          origContent,
          origType: "unchanged",
          modLineNum: modLineNum++,
          modContent,
          modType: "unchanged",
        });
        unchangedLines++;
      }
      i++;
    } else if (chunk.removed) {
      const nextChunk = chunks[i + 1];
      const remCount = chunk.count || 1;
      const addCount =
        nextChunk && nextChunk.added ? nextChunk.count || 1 : 0;

      if (nextChunk && nextChunk.added) {
        i += 2;
      } else {
        i += 1;
      }

      const maxLen = Math.max(remCount, addCount);
      for (let r = 0; r < maxLen; r++) {
        const hasRem = r < remCount;
        const hasAdd = r < addCount;

        if (hasRem && hasAdd) {
          changedLines++;
        } else if (hasRem) {
          removedLines++;
        } else if (hasAdd) {
          addedLines++;
        }

        const origContent = hasRem ? originalLines[origIdx++] ?? "" : undefined;
        const modContent = hasAdd ? modifiedLines[modIdx++] ?? "" : undefined;

        rows.push({
          id: `row-${rowId++}`,
          origLineNum: hasRem ? origLineNum++ : undefined,
          origContent,
          origType: hasRem ? "removed" : "empty",
          modLineNum: hasAdd ? modLineNum++ : undefined,
          modContent,
          modType: hasAdd ? "added" : "empty",
        });
      }
    } else if (chunk.added) {
      // Pure addition
      const addCount = chunk.count || 1;
      for (let c = 0; c < addCount; c++) {
        addedLines++;
        const modContent = modifiedLines[modIdx++] ?? "";

        rows.push({
          id: `row-${rowId++}`,
          origLineNum: undefined,
          origContent: undefined,
          origType: "empty",
          modLineNum: modLineNum++,
          modContent,
          modType: "added",
        });
      }
      i++;
    }
  }

  return { rows, changedLines, addedLines, removedLines, unchangedLines };
}

/**
 * Calculates Sørensen-Dice similarity percentage on characters:
 * 2 * matchedChars / (origChars + modChars) * 100
 */
function calculateSimilarity(
  origText: string,
  modText: string,
  charChunks: Diff.Change[]
): number {
  if (origText === "" && modText === "") return 100;
  if (origText === modText) return 100;

  const totalChars = origText.length + modText.length;
  if (totalChars === 0) return 100;

  let matchedChars = 0;
  for (const chunk of charChunks) {
    if (!chunk.added && !chunk.removed) {
      matchedChars += chunk.value.length;
    }
  }

  const similarity = (2 * matchedChars) / totalChars;
  return Math.min(100, Math.max(0, Math.round(similarity * 1000) / 10));
}

export const EMPTY_COMPARE_RESULT: CompareResult = {
  stats: {
    originalWords: 0,
    modifiedWords: 0,
    originalChars: 0,
    modifiedChars: 0,
    addedCount: 0,
    removedCount: 0,
    changedLines: 0,
    unchangedCount: 0,
    similarityPercentage: 100,
  },
  alignedRows: [],
  inlineChunks: [],
  unifiedPatch: "",
};

/**
 * Executes text comparison across all modes with full statistics.
 */
export function compareTexts(
  originalRaw: string,
  modifiedRaw: string,
  settings: Partial<CompareSettings> = {}
): CompareResult {
  if (!originalRaw && !modifiedRaw) {
    return EMPTY_COMPARE_RESULT;
  }

  const opts: CompareSettings = {
    ...DEFAULT_COMPARE_SETTINGS,
    ...settings,
  };

  const origClean = preprocessText(originalRaw, opts);
  const modClean = preprocessText(modifiedRaw, opts);

  const diffOpts: Diff.DiffLinesOptionsNonabortable = {
    ignoreWhitespace: opts.ignoreWhitespace,
  };

  const originalLines = origClean.split(/\r?\n/);
  const modifiedLines = modClean.split(/\r?\n/);

  const diffA = opts.caseSensitive ? origClean : origClean.toLocaleLowerCase();
  const diffB = opts.caseSensitive ? modClean : modClean.toLocaleLowerCase();

  // 1. Line-level diff & aligned rows
  const lineChunks: Diff.Change[] =
    Diff.diffLines(diffA, diffB, diffOpts) ?? [];
  const { rows, changedLines, addedLines, removedLines, unchangedLines } =
    buildAlignedRows(lineChunks, originalLines, modifiedLines);

  // 2. Word-level diff
  const wordChunks: Diff.Change[] =
    Diff.diffWords(origClean, modClean, {
      ignoreCase: !opts.caseSensitive,
    }) ?? [];

  // 3. Char-level diff
  const charChunks: Diff.Change[] =
    Diff.diffChars(origClean, modClean, {
      ignoreCase: !opts.caseSensitive,
    }) ?? [];

  // Select inline chunks based on mode
  let inlineChunks: DiffChunk[] = [];
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;

  if (opts.mode === "chars") {
    inlineChunks = charChunks;
    for (const c of charChunks) {
      if (c.added) addedCount += c.value.length;
      else if (c.removed) removedCount += c.value.length;
      else unchangedCount += c.value.length;
    }
  } else if (opts.mode === "words") {
    inlineChunks = wordChunks;
    for (const w of wordChunks) {
      if (w.added) addedCount++;
      else if (w.removed) removedCount++;
      else unchangedCount++;
    }
  } else {
    // lines mode
    inlineChunks = lineChunks;
    addedCount = addedLines;
    removedCount = removedLines;
    unchangedCount = unchangedLines;
  }

  // 4. Similarity calculation (Dice coefficient on characters)
  const similarityPercentage = calculateSimilarity(
    origClean,
    modClean,
    charChunks
  );

  // 5. Unified patch generation
  const unifiedPatch = Diff.createTwoFilesPatch(
    "Original",
    "Modified",
    origClean,
    modClean,
    "Original Text",
    "Modified Text"
  );

  const stats: CompareStats = {
    originalWords: countWords(originalRaw),
    modifiedWords: countWords(modifiedRaw),
    originalChars: originalRaw.length,
    modifiedChars: modifiedRaw.length,
    addedCount,
    removedCount,
    changedLines,
    unchangedCount,
    similarityPercentage,
  };

  return {
    stats,
    alignedRows: rows,
    inlineChunks,
    unifiedPatch,
  };
}

/**
 * Builds a plain-text comparison report for download.
 */
export function buildComparisonReport(
  result: CompareResult,
  settings: CompareSettings
): string {
  const { stats, unifiedPatch } = result;

  return `===================================================================
iUseDaily Text Comparison Report
===================================================================
Generated: ${new Date().toISOString()}

SUMMARY STATISTICS:
-------------------
Similarity:             ${stats.similarityPercentage}%
Original Word Count:    ${stats.originalWords}
Modified Word Count:    ${stats.modifiedWords}
Original Character Count: ${stats.originalChars}
Modified Character Count: ${stats.modifiedChars}
Added Elements:         ${stats.addedCount}
Removed Elements:       ${stats.removedCount}
Changed Lines:          ${stats.changedLines}

SETTINGS USED:
--------------
Comparison Mode:        ${settings.mode}
Case Sensitive:         ${settings.caseSensitive}
Ignore Whitespace:      ${settings.ignoreWhitespace}
Ignore Blank Lines:     ${settings.ignoreBlankLines}
Trim Whitespace:        ${settings.trimWhitespace}
Normalize Line Endings: ${settings.normalizeLineEndings}
Ignore Punctuation:     ${settings.ignorePunctuation}

UNIFIED DIFF (PATCH):
---------------------
${unifiedPatch}
===================================================================
`;
}
