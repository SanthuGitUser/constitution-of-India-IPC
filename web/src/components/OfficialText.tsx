import { useMemo } from "react";
import { formatLegal } from "../lib/formatLegal";

/** Official text broken into sub-sections, clauses and notes. */
export function OfficialText({ text }: { text: string }) {
  const blocks = useMemo(() => formatLegal(text), [text]);
  return (
    <div className="official-text">
      {blocks.map((b, i) => (
        <p key={i} className={`ot ot-l${b.level} ot-${b.kind}`}>
          {b.label && <strong className="ot-label">{b.label}</strong>}
          {b.label && " "}
          {b.text}
        </p>
      ))}
    </div>
  );
}
