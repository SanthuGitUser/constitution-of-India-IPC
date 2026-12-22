import { createPortal } from "react-dom";
import { useLawData } from "../hooks/useLawData";
import { LAW_CONFIG, provisionId, type LawTab } from "../types";

export type RefTip = { law: LawTab; number: string; el: HTMLElement };

/** Small card shown while a reference or chip is hovered or focused. */
export function RefPreview({ tip }: { tip: RefTip }) {
  const { data } = useLawData(LAW_CONFIG[tip.law].path);
  const p = data?.articles.find((a) => a.id === provisionId(tip.law, tip.number));
  const r = tip.el.getBoundingClientRect();
  const width = Math.min(340, window.innerWidth - 24);
  const left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12));
  const below = r.bottom + 220 < window.innerHeight;
  const unit = LAW_CONFIG[tip.law].unitId === "article" ? "Article" : "Section";
  return createPortal(
    <div
      className="ref-preview"
      role="tooltip"
      style={{
        position: "fixed",
        left,
        width,
        ...(below ? { top: r.bottom + 8 } : { bottom: window.innerHeight - r.top + 8 }),
      }}
    >
      <p className="ref-preview-head">
        {LAW_CONFIG[tip.law].shortName} · {unit} {tip.number}
      </p>
      {p ? (
        <>
          <p className="ref-preview-title">{p.title}</p>
          <p className="ref-preview-body">
            {p.simpleText.length > 220 ? `${p.simpleText.slice(0, 220).trimEnd()}…` : p.simpleText}
          </p>
        </>
      ) : (
        <p className="ref-preview-body">Loading…</p>
      )}
    </div>,
    document.body,
  );
}
