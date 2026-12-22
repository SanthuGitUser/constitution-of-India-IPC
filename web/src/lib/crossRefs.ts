/** Pieces of a block of legal text, with in-law references ("section 437") split out. */
export type RefPiece = string | { text: string; number: string };

const NUM = String.raw`\d+(?:-I|[A-Z]{1,2})?`;
const REF = new RegExp(
  String.raw`\b((?:sub-)?(?:sections?|articles?|clauses?)\s+)(${NUM}(?:\s*(?:,|and|or|to)\s*${NUM})*)`,
  "gi",
);
// "... of the Juvenile Justice Act, 2015" — a reference to another statute
const OTHER_LAW = /^\s*of\s+the\s+[^.;:]*?\b(?:Act|Code|Ordinance|Sanhita|Adhiniyam|Regulations?|Rules)\b/i;
// skip "(2)", ", section 376AB", " or section 376DA" … to reach what the whole list refers to
const CHAIN = new RegExp(
  String.raw`^(?:\s*\([^)]*\)|\s*\]|\s*(?:,|or|and)\s+(?:\d*\[)?(?:(?:sub-)?(?:sections?|clauses?)\s+(?:\([^)]*\)\s*)?(?:of\s+)?)*(?:${NUM}|[A-Z]{1,2}\b)?)*`,
  "i",
);

export function splitRefs(text: string, unit: "section" | "article", known: Set<string>): RefPiece[] {
  const out: RefPiece[] = [];
  let last = 0;
  for (const m of text.matchAll(REF)) {
    const word = m[1].toLowerCase();
    if (!word.startsWith(unit)) continue; // "sub-section", "clause" are parts, not provisions
    const end = (m.index ?? 0) + m[0].length;
    const after = text.slice(end, end + 400);
    if (OTHER_LAW.test(after.slice(after.match(CHAIN)?.[0].length ?? 0))) continue;
    const listStart = (m.index ?? 0) + m[1].length;
    out.push(text.slice(last, listStart));
    let pos = 0;
    for (const n of m[2].matchAll(new RegExp(NUM, "gi"))) {
      const at = n.index ?? 0;
      out.push(m[2].slice(pos, at));
      const number = n[0].toUpperCase();
      out.push(known.has(number) ? { text: n[0], number } : n[0]);
      pos = at + n[0].length;
    }
    out.push(m[2].slice(pos));
    last = end;
  }
  out.push(text.slice(last));
  return out.filter((p) => p !== "");
}
