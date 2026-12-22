/**
 * Split official legal text (stored as one line) into readable blocks:
 * sub-sections (1), clauses (a), sub-clauses (i), and Explanation / Illustration /
 * Proviso / Exception notes.
 *
 * A marker such as "(1)" only starts a new block where the text before it ends a
 * clause (". ", ":—", "; or", …). That keeps references like "sub-section (1) of
 * section 2" inside the running text.
 */

export type BlockKind = "text" | "explanation" | "illustration" | "proviso" | "exception" | "footnote";

export type LegalBlock = {
  kind: BlockKind;
  /** 0 = body, 1 = (1), 2 = (a), 3 = (i) */
  level: number;
  /** Marker shown in bold, e.g. "(1)" or "Explanation 1.—"; may be empty. */
  label: string;
  text: string;
};

const ROMAN = /^(?:i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii|xiii|xiv|xv|xvi|xvii|xviii|xix|xx)$/;

// A candidate block start: a bracketed marker or a note keyword.
// (A marker may follow a space or sit straight after a dash: "…proved.—Provided that".)
const CANDIDATE =
  /(?:\s|(?<=[—–]))(?:(?:\d{0,2}\[)?(\((?:\d{1,3}[A-Z]?|[a-z]{1,4})\))\s|((?:Explanation(?:\s+\d+|\s+[IVX]+)?|Exception(?:\s+\d+)?)\s?\.?\s?[—–-]+|Illustrations?\.?|Provided(?:\s+further|\s+also)?\s+that)\s?)/g;

// What the text before a marker must end with for the marker to start a block.
const CLAUSE_END = /(?:[.;:—–]\]?|[:;,]\s*(?:or|and)|;\s*(?:or|and)\s*|namely\s*[:,—–-]*)\s*$/;

function kindOf(label: string): BlockKind {
  if (label.startsWith("Explanation")) return "explanation";
  if (label.startsWith("Illustration")) return "illustration";
  if (label.startsWith("Provided")) return "proviso";
  if (label.startsWith("Exception")) return "exception";
  return "text";
}

// Amendment footnotes printed inline in India Code / Constitution texts:
// "1. Ins. by the Constitution (One Hundred and Third Amendment) Act, 2019, s. 3 (w.e.f. 14-1-2019)."
const FOOTNOTE =
  /(?:^|\s)(\d{1,2}\.\s(?:Ins|Subs|Added|Omitted|Rep|Cl|Art|Sub-cl|Renumbered|The words|The brackets|Certain words)\b[^]*?\((?:w\.\s?e\.\s?f\.|with effect)[^)]*\)(?:\s*\([^)]*\))?\.?)(?=\s|$)/g;

export function formatLegal(text: string): LegalBlock[] {
  const notes: string[] = [];
  const src = text
    .replace(/\s+/g, " ")
    .replace(FOOTNOTE, (_m, note: string) => {
      notes.push(note.trim());
      return " ";
    })
    .replace(/\s+/g, " ")
    .trim();
  if (!src) return [];

  const cuts: { at: number; label: string; end: number }[] = [];
  CANDIDATE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = CANDIDATE.exec(src))) {
    const label = (m[1] ?? m[2]).trim();
    const lead = /\s/.test(src[m.index]) ? 1 : 0; // skip the leading space, if any
    const at = m.index + lead;
    const before = src.slice(0, at);
    const isNote = !m[1];
    // notes start blocks after a sentence/clause end; bracket markers after a clause end
    if (CLAUSE_END.test(before) || (isNote && /[.)\]]\s*$/.test(before))) {
      cuts.push({ at, label, end: m.index + m[0].length });
    }
    // allow overlapping candidates such as "(a) (i)"
    CANDIDATE.lastIndex = m.index + m[0].length - 1;
  }

  const blocks: LegalBlock[] = [];
  // The provision's number is already the page heading: drop a bare "303." opener.
  const head = (cuts.length ? src.slice(0, cuts[0].at) : src).replace(/^\d{1,3}[A-Z]{0,2}\.\s*$/, "").trim();
  if (head) blocks.push({ kind: "text", level: 0, label: "", text: head });

  let lastLetter = "";
  let noteKind: BlockKind | null = null;
  cuts.forEach((c, i) => {
    const body = src
      .slice(c.end, i + 1 < cuts.length ? cuts[i + 1].at : undefined)
      .trim()
      .replace(/^[,;]\s*/, "");
    const kind = kindOf(c.label);
    let level = 0;
    if (kind === "text") {
      const inner = c.label.slice(1, -1);
      if (/^\d/.test(inner)) {
        level = 1;
        lastLetter = "";
      } else if (ROMAN.test(inner) && !(lastLetter && inner.length === 1 && inner.charCodeAt(0) === lastLetter.charCodeAt(0) + 1)) {
        level = 3;
      } else {
        level = 2;
        lastLetter = inner;
      }
    } else {
      noteKind = kind;
      lastLetter = "";
    }
    // clauses inside a note (illustration (a), (b) …) keep the note's styling
    const shownKind = kind === "text" && noteKind && level === 2 ? noteKind : kind;
    if (kind === "text" && level === 1) noteKind = null;
    blocks.push({ kind: shownKind, level, label: c.label, text: body });
  });

  if (notes.length) {
    blocks.push({ kind: "footnote", level: 0, label: "Amendment notes", text: notes.join(" ") });
  }
  return blocks;
}
