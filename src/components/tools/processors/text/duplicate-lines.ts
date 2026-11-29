/**
 * duplicate-lines.ts
 *
 * High-performance, memory-efficient line deduplication utility for iUseDaily.
 *
 * Implements configurable line matching, retention strategies, empty line handling,
 * and optional sorting.
 */

export type MatchingMode = "exact" | "case-insensitive";

export type RemovalStrategy =
  | "keep-first" // Retain the 1st occurrence, drop subsequent duplicates
  | "keep-last" // Retain the last occurrence, drop earlier duplicates
  | "remove-all"; // Drop ALL occurrences if a line appears more than once (unique lines only)

export type EmptyLinesHandling =
  | "preserve" // Preserve all empty lines as-is (bypass deduplication)
  | "remove" // Remove all empty lines completely
  | "deduplicate"; // Deduplicate empty lines (keep only 1 empty line)

export type SortOrder = "original" | "asc" | "desc";

export interface DuplicateRemovalOptions {
  matchingMode: MatchingMode;
  trimWhitespace: boolean;
  ignoreInternalSpaces: boolean;
  removalStrategy: RemovalStrategy;
  emptyLinesHandling: EmptyLinesHandling;
  sortOrder: SortOrder;
  outputNormalizedLines?: boolean;
}

export interface DuplicateRemovalStats {
  originalLineCount: number;
  finalLineCount: number;
  removedLineCount: number;
  uniqueLineCount: number;
  duplicateCount: number;
}

export interface DuplicateRemovalResult {
  output: string;
  stats: DuplicateRemovalStats;
}

export const DEFAULT_OPTIONS: DuplicateRemovalOptions = {
  matchingMode: "exact",
  trimWhitespace: true,
  ignoreInternalSpaces: false,
  removalStrategy: "keep-first",
  emptyLinesHandling: "preserve",
  sortOrder: "original",
  outputNormalizedLines: false,
};

/**
 * Normalizes a line into a comparison key according to the selected options.
 */
export function getLineComparisonKey(
  line: string,
  options: Pick<
    DuplicateRemovalOptions,
    "trimWhitespace" | "ignoreInternalSpaces" | "matchingMode"
  >
): string {
  let key = line;
  if (options.trimWhitespace) {
    key = key.trim();
  }
  if (options.ignoreInternalSpaces) {
    key = key.replace(/\s+/gu, " ");
  }
  if (options.matchingMode === "case-insensitive") {
    key = key.toLocaleLowerCase();
  }
  return key;
}

/**
 * Checks whether a line is considered empty under the current trimming rules.
 */
export function isLineEmpty(line: string, trimWhitespace: boolean): boolean {
  return trimWhitespace ? line.trim() === "" : line === "";
}

/**
 * Core deduplication engine.
 * Runs in O(N) time with Map and Set data structures.
 */
export function removeDuplicateLines(
  text: string,
  options: Partial<DuplicateRemovalOptions> = {}
): DuplicateRemovalResult {
  if (!text) {
    return {
      output: "",
      stats: {
        originalLineCount: 0,
        finalLineCount: 0,
        removedLineCount: 0,
        uniqueLineCount: 0,
        duplicateCount: 0,
      },
    };
  }

  const opts: DuplicateRemovalOptions = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  const lines = text.split(/\r?\n/);
  const totalOriginalLines = lines.length;

  const keyOpts = {
    trimWhitespace: opts.trimWhitespace,
    ignoreInternalSpaces: opts.ignoreInternalSpaces,
    matchingMode: opts.matchingMode,
  };

  // ── Step 1: Pre-pass for frequency & last index tracking ──────────────────
  const frequencyMap = new Map<string, number>();
  const lastIndexMap = new Map<string, number>();
  let emptyLineCount = 0;

  lines.forEach((line, idx) => {
    const empty = isLineEmpty(line, opts.trimWhitespace);
    if (empty) {
      emptyLineCount++;
      if (opts.emptyLinesHandling === "deduplicate") {
        const emptyKey = "__EMPTY_LINE__";
        frequencyMap.set(emptyKey, (frequencyMap.get(emptyKey) || 0) + 1);
        lastIndexMap.set(emptyKey, idx);
      }
      return;
    }

    const key = getLineComparisonKey(line, keyOpts);
    frequencyMap.set(key, (frequencyMap.get(key) || 0) + 1);
    lastIndexMap.set(key, idx);
  });

  // Calculate distinct unique items
  const uniqueLineCount =
    frequencyMap.size +
    (opts.emptyLinesHandling === "preserve" && emptyLineCount > 0 ? 1 : 0);

  // ── Step 2: Filter lines according to strategy ───────────────────────────
  const retainedLines: string[] = [];
  const seenFirstKeys = new Set<string>();

  lines.forEach((line, idx) => {
    const empty = isLineEmpty(line, opts.trimWhitespace);

    // Empty lines handling
    if (empty) {
      if (opts.emptyLinesHandling === "remove") {
        return; // drop
      }
      if (opts.emptyLinesHandling === "preserve") {
        retainedLines.push(line);
        return;
      }
      // Deduplicate empty lines
      const emptyKey = "__EMPTY_LINE__";
      if (opts.removalStrategy === "keep-first") {
        if (!seenFirstKeys.has(emptyKey)) {
          seenFirstKeys.add(emptyKey);
          retainedLines.push(line);
        }
      } else if (opts.removalStrategy === "keep-last") {
        if (lastIndexMap.get(emptyKey) === idx) {
          retainedLines.push(line);
        }
      } else if (opts.removalStrategy === "remove-all") {
        if (frequencyMap.get(emptyKey) === 1) {
          retainedLines.push(line);
        }
      }
      return;
    }

    // Non-empty lines
    const key = getLineComparisonKey(line, keyOpts);

    let keep = false;
    if (opts.removalStrategy === "keep-first") {
      if (!seenFirstKeys.has(key)) {
        seenFirstKeys.add(key);
        keep = true;
      }
    } else if (opts.removalStrategy === "keep-last") {
      if (lastIndexMap.get(key) === idx) {
        keep = true;
      }
    } else if (opts.removalStrategy === "remove-all") {
      // Keep only lines that occur exactly once across the whole document
      if (frequencyMap.get(key) === 1) {
        keep = true;
      }
    }

    if (keep) {
      if (opts.outputNormalizedLines) {
        let normalized = line;
        if (opts.trimWhitespace) normalized = normalized.trim();
        if (opts.ignoreInternalSpaces)
          normalized = normalized.replace(/\s+/gu, " ");
        retainedLines.push(normalized);
      } else {
        retainedLines.push(line);
      }
    }
  });

  // ── Step 3: Optional Sorting ─────────────────────────────────────────────
  if (opts.sortOrder === "asc") {
    retainedLines.sort((a, b) =>
      a.localeCompare(b, undefined, {
        numeric: true,
        sensitivity:
          opts.matchingMode === "case-insensitive" ? "base" : "variant",
      })
    );
  } else if (opts.sortOrder === "desc") {
    retainedLines.sort((a, b) =>
      b.localeCompare(a, undefined, {
        numeric: true,
        sensitivity:
          opts.matchingMode === "case-insensitive" ? "base" : "variant",
      })
    );
  }

  const finalLineCount = retainedLines.length;
  const removedLineCount = totalOriginalLines - finalLineCount;
  const duplicateCount =
    opts.removalStrategy === "remove-all"
      ? removedLineCount
      : Math.max(0, totalOriginalLines - uniqueLineCount);

  return {
    output: retainedLines.join("\n"),
    stats: {
      originalLineCount: totalOriginalLines,
      finalLineCount,
      removedLineCount,
      uniqueLineCount,
      duplicateCount,
    },
  };
}
