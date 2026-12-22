import { useMemo } from "react";
import { splitRefs } from "../lib/crossRefs";
import { formatLegal } from "../lib/formatLegal";

type Props = {
  text: string;
  /** Numbers of provisions in this law; with onRef, references to them become links. */
  known?: Set<string>;
  unit?: "section" | "article";
  onRef?: (number: string) => void;
};

/** Official text broken into sub-sections, clauses and notes. */
export function OfficialText({ text, known, unit = "section", onRef }: Props) {
  const blocks = useMemo(() => formatLegal(text), [text]);
  const render = (t: string) =>
    known && onRef
      ? splitRefs(t, unit, known).map((p, i) =>
          typeof p === "string" ? (
            p
          ) : (
            <button key={i} type="button" className="xref" onClick={() => onRef(p.number)}>
              {p.text}
            </button>
          ),
        )
      : t;
  return (
    <div className="official-text">
      {blocks.map((b, i) => (
        <p key={i} className={`ot ot-l${b.level} ot-${b.kind}`}>
          {b.label && <strong className="ot-label">{b.label}</strong>}
          {b.label && " "}
          {b.kind === "footnote" ? b.text : render(b.text)}
        </p>
      ))}
    </div>
  );
}
