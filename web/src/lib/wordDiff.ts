import { formatLegal } from "./formatLegal";

/** Word-level diff: which words of each text are not in the other (longest common subsequence). */

const key = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export type DiffMarks = { a: boolean[]; b: boolean[] } | null;

/** Words are the non-space runs of each text; returns a "changed" flag per word, or null if too big. */
export function wordDiff(aWords: string[], bWords: string[], maxCells = 6_000_000): DiffMarks {
  const A = aWords.map(key);
  const B = bWords.map(key);
  const n = A.length;
  const m = B.length;
  if (n * m > maxCells) return null;
  // dp over suffixes, kept as one flat array
  const w = m + 1;
  const dp = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * w + j] = A[i] === B[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    }
  }
  const a = new Array<boolean>(n).fill(true);
  const b = new Array<boolean>(m).fill(true);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      a[i++] = false;
      b[j++] = false;
    } else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) i++;
    else j++;
  }
  // punctuation-only tokens never count as changes
  A.forEach((k, x) => k || (a[x] = false));
  B.forEach((k, x) => k || (b[x] = false));
  return { a, b };
}

/** The words of a text that a diff compares: those of its formatted, non-footnote blocks. */
export function diffWords(text: string): string[] {
  return formatLegal(text)
    .filter((b) => b.kind !== "footnote")
    .flatMap((b) => b.text.split(/\s+/).filter(Boolean));
}

/** Diff one text against one or more others read in order; flags per word, split per other text. */
type Pair = { mine: boolean[]; theirs: boolean[][] };
const memo = new Map<string, Pair | null>();

export function diffAgainst(text: string, others: string[]): Pair | null {
  if (!others.length) return null;
  const k = [text, ...others].join("\u0000");
  if (memo.has(k)) return memo.get(k)!;
  const r = computePair(text, others);
  if (memo.size > 20) memo.delete(memo.keys().next().value!);
  memo.set(k, r);
  return r;
}

function computePair(text: string, others: string[]): Pair | null {
  const theirs = others.map((t) => diffWords(t));
  const d = wordDiff(diffWords(text), theirs.flat());
  if (!d) return null;
  const split: boolean[][] = [];
  let at = 0;
  for (const t of theirs) {
    split.push(d.b.slice(at, at + t.length));
    at += t.length;
  }
  return { mine: d.a, theirs: split };
}

/** Index of each block's first word in the list diffWords returns. */
export function blockStarts(blocks: { kind: string; text: string }[]): number[] {
  let n = 0;
  return blocks.map((b) => {
    const at = n;
    if (b.kind !== "footnote") n += b.text.split(/\s+/).filter(Boolean).length;
    return at;
  });
}
