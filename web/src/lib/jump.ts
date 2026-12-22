import type { LawTab } from "../types";

// "bns 103", "ipc s. 302", "article 21", "evidence act 65b", "crpc 154" …
const ALIASES: [RegExp, LawTab][] = [
  [/^(?:constitution|const\.?|art(?:icle)?\.?)$/, "constitution"],
  [/^bnss$/, "bnss"],
  [/^bns$/, "bns"],
  [/^bsa$/, "bsa"],
  [/^ipc$/, "ipc"],
  [/^(?:crpc|cr\.?p\.?c\.?)$/, "crpc"],
  [/^(?:iea|evidence(?: act)?)$/, "iea"],
];

export function parseJump(input: string): { law: LawTab; number: string } | null {
  const m = input
    .trim()
    .toLowerCase()
    .match(/^(.+?)\s*(?:s\.|sec\.?|section|art\.?|article)?\s*(\d{1,3}(?:-i|[a-z]{0,2}))$/);
  if (!m) return null;
  const law = ALIASES.find(([re]) => re.test(m[1].trim()))?.[1];
  if (!law) return null;
  return { law, number: m[2].toUpperCase() };
}
