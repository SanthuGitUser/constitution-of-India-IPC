import { Fragment, useMemo, type ReactNode } from "react";
import { splitRefs } from "../lib/crossRefs";
import { formatLegal, type LegalBlock } from "../lib/formatLegal";
import { blockStarts } from "../lib/wordDiff";

type Props = {
  text: string;
  /** Numbers of provisions in this law; with onRef, references to them become links. */
  known?: Set<string>;
  unit?: "section" | "article";
  onRef?: (number: string) => void;
  /** Hovering or focusing a reference (null when it ends). */
  onRefHover?: (number: string | null, el?: HTMLElement) => void;
  /** Words to mark as changed, one flag per word of the non-footnote blocks (see diffWords). */
  changed?: boolean[];
  changeKind?: "removed" | "added";
};

/** Official text broken into sub-sections, clauses and notes. */
export function OfficialText({ text, known, unit = "section", onRef, onRefHover, changed, changeKind = "added" }: Props) {
  const blocks = useMemo(() => formatLegal(text), [text]);

  const linkify = (t: string): ReactNode =>
    known && onRef
      ? splitRefs(t, unit, known).map((p, i) =>
          typeof p === "string" ? (
            p
          ) : (
            <button
              key={i}
              type="button"
              className="xref"
              onClick={() => onRef(p.number)}
              onMouseEnter={(e) => onRefHover?.(p.number, e.currentTarget)}
              onMouseLeave={() => onRefHover?.(null)}
              onFocus={(e) => onRefHover?.(p.number, e.currentTarget)}
              onBlur={() => onRefHover?.(null)}
            >
              {p.text}
            </button>
          ),
        )
      : t;

  // index of each block's first word in the diff word list
  const starts = useMemo(() => blockStarts(blocks), [blocks]);

  const marked = (b: LegalBlock, start: number): ReactNode => {
    let wordAt = start;
    const parts = b.text.split(/(\s+)/);
    const out: ReactNode[] = [];
    let run: string[] = [];
    let runChanged = false;
    const flush = (k: number) => {
      if (!run.length) return;
      const s = run.join("");
      out.push(
        runChanged ? (
          <span key={k} className={`diff-${changeKind}`}>
            {s}
          </span>
        ) : (
          <Fragment key={k}>{s}</Fragment>
        ),
      );
      run = [];
    };
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      if (!p) continue;
      if (/^\s+$/.test(p)) {
        run.push(p);
        continue;
      }
      const c = Boolean(changed?.[wordAt++]);
      if (c !== runChanged) {
        // keep a space between runs outside the mark
        const trailing = run.length && /^\s+$/.test(run[run.length - 1]) ? run.pop()! : "";
        flush(k * 2);
        if (trailing) out.push(trailing);
        runChanged = c;
      }
      run.push(p);
    }
    flush(parts.length * 2 + 1);
    return out;
  };

  return (
    <div className="official-text">
      {blocks.map((b, i) => (
        <p key={i} className={`ot ot-l${b.level} ot-${b.kind}`}>
          {b.label && <strong className="ot-label">{b.label}</strong>}
          {b.label && " "}
          {b.kind === "footnote" ? b.text : changed ? marked(b, starts[i]) : linkify(b.text)}
        </p>
      ))}
    </div>
  );
}
