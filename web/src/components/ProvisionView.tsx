import { useState } from "react";
import { LAW_CONFIG, type LawMeta, type LawTab, type Provision } from "../types";
import { CompareView } from "./CompareView";
import { CopyActions } from "./CopyActions";
import { readingPrefs } from "../lib/prefs";
import { OfficialText } from "./OfficialText";
import { ReadingControls } from "./ReadingControls";
import { RefPreview, type RefTip } from "./RefPreview";

type Props = {
  provision: Provision;
  meta: LawMeta;
  law: LawTab;
  prev?: Provision;
  next?: Provision;
  onSelect: (id: string) => void;
  onOpenRelated?: (law: LawTab, number: string) => void;
  /** Provision numbers in this law, for linking cross-references. */
  known?: Set<string>;
};

function label(unit: string, p: Provision) {
  return p.number ? `${unit} ${p.number}` : "Preamble";
}

export function ProvisionView({ provision, meta, law: lawTab, prev, next, onSelect, onOpenRelated, known }: Props) {
  const { mode, size } = readingPrefs.use();
  const unitId = LAW_CONFIG[lawTab].unitId;
  const otherLaw = meta.correspondsLaw;
  const related = provision.correspondsTo ?? [];
  const unit = meta.unitLabel ?? "Article";
  const law = meta.lawName ?? "Constitution of India";
  const heading = label(unit, provision);
  // (the parent keys this view by provision, so each one opens in the reading view)
  const [comparing, setComparing] = useState(false);
  const [tip, setTip] = useState<RefTip | null>(null);
  const hover = (l: LawTab) => (number: string | null, el?: HTMLElement) =>
    setTip(number && el ? { law: l, number, el } : null);

  return (
    <article className="article-view">
      <header className="article-header">
        <div className="article-header-top">
          <span className="crumb">{provision.partTitle}</span>
          {provision.status === "omitted" && (
            <span className="status-pill status-pill--muted">Not in force</span>
          )}
          {provision.status === "active" && provision.number && !meta.replacedBy && (
            <span className="status-pill status-pill--live">In force</span>
          )}
          {meta.replacedBy && provision.status === "active" && (
            <span className="status-pill status-pill--old">Replaced {meta.replacedOn}</span>
          )}
          {provision.isNew && <span className="status-pill status-pill--new">New in {LAW_CONFIG[lawTab].shortName}</span>}
        </div>
        <div className="article-heading-row">
          <div>
            <h1>{heading}</h1>
            {provision.title && provision.number && (
              <p className="article-title">{provision.title}</p>
            )}
          </div>
          <CopyActions law={lawTab} meta={meta} provision={provision} />
        </div>
        <ReadingControls law={lawTab} provision={provision} />
      </header>

      {otherLaw && provision.number && (
        <aside className="related" aria-label="Equivalent provision">
          <span className="related-label">
            {meta.replacedBy ? "Now in" : "Was in"} {LAW_CONFIG[otherLaw].shortName}
          </span>
          {related.length > 0 ? (
            <>
              <span className="related-links">
                {related.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="related-chip"
                    onClick={() => onOpenRelated?.(otherLaw, n)}
                    onMouseEnter={(e) => hover(otherLaw)(n, e.currentTarget)}
                    onMouseLeave={() => setTip(null)}
                    onFocus={(e) => hover(otherLaw)(n, e.currentTarget)}
                    onBlur={() => setTip(null)}
                  >
                    {LAW_CONFIG[otherLaw].shortName} {n}
                  </button>
                ))}
              </span>
              <button
                type="button"
                className={`btn btn--compare${comparing ? " is-on" : ""}`}
                aria-pressed={comparing}
                onClick={() => setComparing((c) => !c)}
              >
                {comparing ? "Hide comparison" : "Compare side by side"}
              </button>
            </>
          ) : (
            <span className="related-none">
              {provision.isNew
                ? `New in the ${LAW_CONFIG[lawTab].shortName} — no ${LAW_CONFIG[otherLaw].shortName} equivalent.`
                : provision.droppedInSuccessor
                  ? `Dropped — not carried into the ${LAW_CONFIG[otherLaw].shortName}.`
                  : provision.status === "omitted"
                    ? `Repealed before the ${LAW_CONFIG[otherLaw].shortName} — no equivalent.`
                    : "No direct equivalent listed in the correspondence table."}
            </span>
          )}
        </aside>
      )}

      {comparing && otherLaw && related.length > 0 ? (
        <CompareView
          law={lawTab}
          provision={provision}
          otherLaw={otherLaw}
          numbers={related}
          onOpen={(l, n) => onOpenRelated?.(l, n)}
        />
      ) : (
        <div className={`dual-read dual-read--${mode} text-${size}`}>
          {mode !== "official" && (
          <section className="read-pane read-pane--simple" aria-label="Plain-language summary">
            <div className="read-pane-label">
              <span className="read-pane-dot read-pane-dot--simple" />
              In simple terms
            </div>
            <p>{provision.simpleText}</p>
            {!provision.explainerReviewed && (
              <p className="draft-note">
                <span className="draft-note-icon" aria-hidden="true">✦</span>
                Automatically generated draft — rely on the official text.
              </p>
            )}
          </section>
          )}
          {mode !== "simple" && (
          <section className="read-pane read-pane--official" aria-label={`Official ${law} text`}>
            <div className="read-pane-label">
              <span className="read-pane-dot read-pane-dot--official" />
              Official text
            </div>
            <OfficialText
              text={provision.officialText}
              known={known}
              unit={unitId}
              onRef={(n) => onSelect(`${unitId}-${n.toLowerCase()}`)}
              onRefHover={hover(lawTab)}
            />
          </section>
          )}
        </div>
      )}

      <nav className="pager" aria-label="Previous and next">
        {prev ? (
          <button type="button" className="pager-btn" onClick={() => onSelect(prev.id)}>
            <span className="pager-dir">← Previous</span>
            <span className="pager-name">
              {label(unit, prev)}
              {prev.number && prev.title ? ` · ${prev.title}` : ""}
            </span>
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button type="button" className="pager-btn pager-btn--next" onClick={() => onSelect(next.id)}>
            <span className="pager-dir">Next →</span>
            <span className="pager-name">
              {label(unit, next)}
              {next.title ? ` · ${next.title}` : ""}
            </span>
          </button>
        ) : (
          <span />
        )}
      </nav>
      <p className="kbd-hint">
        Tip: <kbd>←</kbd> <kbd>→</kbd> move between {unit.toLowerCase()}s, <kbd>/</kbd> jumps to search, <kbd>?</kbd> lists all shortcuts.
      </p>
      {tip && <RefPreview tip={tip} />}
    </article>
  );
}
