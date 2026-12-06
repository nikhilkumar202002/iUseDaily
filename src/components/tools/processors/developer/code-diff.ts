/** Line-based code comparison built on the `diff` library already used by Text Compare. */

import { createTwoFilesPatch, diffLines } from "diff";

export const diffLimits = { characters: 1024 * 1024, lines: 20_000, timeoutMs: 2000 };

export type DiffRow = {
  kind: "same" | "added" | "removed" | "changed";
  leftNumber?: number;
  rightNumber?: number;
  left?: string;
  right?: string;
};

export type CodeDiff = { rows: DiffRow[]; added: number; removed: number; changed: number; unchanged: number; identical: boolean };

function splitLines(value: string) {
  const lines = value.split("\n");
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

export function checkDiffInput(original: string, modified: string) {
  for (const [name, text] of [["Original", original], ["Modified", modified]] as const) {
    if (text.length > diffLimits.characters) throw new Error(`${name} is larger than 1 MB.`);
    if (text.split("\n").length > diffLimits.lines) throw new Error(`${name} has more than ${diffLimits.lines.toLocaleString("en-US")} lines.`);
  }
}

export function diffCode(original: string, modified: string, ignoreWhitespace: boolean): CodeDiff {
  checkDiffInput(original, modified);
  const a = original.replace(/\r\n?/g, "\n");
  const b = modified.replace(/\r\n?/g, "\n");
  const changes = diffLines(a, b, { ignoreWhitespace, timeout: diffLimits.timeoutMs });
  if (!changes) throw new Error("The comparison took too long and was stopped. Try smaller or more similar inputs.");
  const rows: DiffRow[] = [];
  let left = 1;
  let right = 1;
  let added = 0;
  let removed = 0;
  let changed = 0;
  let unchanged = 0;
  for (let i = 0; i < changes.length; i++) {
    const part = changes[i];
    const lines = splitLines(part.value);
    if (!part.added && !part.removed) {
      // With ignoreWhitespace the two sides may differ in spacing; show each side's own text.
      for (const line of lines) {
        rows.push({ kind: "same", leftNumber: left, rightNumber: right, left: line, right: ignoreWhitespace ? undefined : line });
        left++; right++; unchanged++;
      }
      continue;
    }
    const next = changes[i + 1];
    if (part.removed && next?.added) {
      const after = splitLines(next.value);
      const pairs = Math.max(lines.length, after.length);
      for (let j = 0; j < pairs; j++) {
        const l = lines[j];
        const r = after[j];
        if (l !== undefined && r !== undefined) { rows.push({ kind: "changed", leftNumber: left++, rightNumber: right++, left: l, right: r }); changed++; }
        else if (l !== undefined) { rows.push({ kind: "removed", leftNumber: left++, left: l }); removed++; }
        else { rows.push({ kind: "added", rightNumber: right++, right: r }); added++; }
      }
      i++;
      continue;
    }
    for (const line of lines) {
      if (part.removed) { rows.push({ kind: "removed", leftNumber: left++, left: line }); removed++; }
      else { rows.push({ kind: "added", rightNumber: right++, right: line }); added++; }
    }
  }
  if (ignoreWhitespace) {
    // Fill in the right-hand text for unchanged rows from the modified input.
    const rightLines = splitLines(b);
    for (const row of rows) if (row.kind === "same") row.right = rightLines[row.rightNumber! - 1];
  }
  return { rows, added, removed, changed, unchanged, identical: added + removed + changed === 0 };
}

export function unifiedPatch(original: string, modified: string, names: [string, string], ignoreWhitespace: boolean) {
  checkDiffInput(original, modified);
  const patch = createTwoFilesPatch(`a/${names[0]}`, `b/${names[1]}`, original.replace(/\r\n?/g, "\n"), modified.replace(/\r\n?/g, "\n"), undefined, undefined, { context: 3, ignoreWhitespace, timeout: diffLimits.timeoutMs } as never);
  if (!patch) throw new Error("The comparison took too long and was stopped.");
  return patch;
}
