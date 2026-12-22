import { LAW_CONFIG, type LawMeta, type LawTab, type Provision } from "../types";

type Props = {
  provision: Provision;
  meta: LawMeta;
  law: LawTab;
  onOpenRelated?: (law: LawTab, number: string) => void;
};

export function ProvisionView({ provision, meta, law: lawTab, onOpenRelated }: Props) {
  const otherLaw = meta.correspondsLaw;
  const related = provision.correspondsTo ?? [];
  const unit = meta.unitLabel ?? "Article";
  const law = meta.lawName ?? "Constitution of India";
  const heading = provision.number
    ? `${unit} ${provision.number}`
    : "Preamble";

  return (
    <article className="article-view">
      <header className="article-header">
        <div className="article-header-top">
          <span className="crumb">{provision.partTitle}</span>
          {provision.status === "omitted" && (
            <span className="status-pill status-pill--muted">Not in force</span>
          )}
          {provision.status === "active" && provision.number && (
            <span className="status-pill status-pill--live">In force</span>
          )}
        </div>
        <h1>{heading}</h1>
        {provision.title && provision.number && (
          <p className="article-title">{provision.title}</p>
        )}
        {!provision.explainerReviewed && (
          <p className="draft-note">
            <span className="draft-note-icon" aria-hidden="true">
              ✦
            </span>
            Summary is an automatically generated draft — rely on the official text.
          </p>
        )}
      </header>

      {otherLaw && provision.number && (
        <aside className="related" aria-label="Equivalent provision">
          <span className="related-label">
            {meta.replacedBy ? "Now in" : "Was in"} {LAW_CONFIG[otherLaw].shortName}
          </span>
          {related.length > 0 ? (
            <span className="related-links">
              {related.map((n) => (
                <button
                  key={n}
                  type="button"
                  className="related-chip"
                  onClick={() => onOpenRelated?.(otherLaw, n)}
                >
                  {LAW_CONFIG[otherLaw].shortName} {n}
                </button>
              ))}
            </span>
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

      <div className="dual-read">
        <section
          className="read-pane read-pane--simple"
          aria-label="Plain-language summary"
        >
          <div className="read-pane-label">
            <span className="read-pane-dot read-pane-dot--simple" />
            In simple terms
          </div>
          <p>{provision.simpleText}</p>
        </section>
        <section
          className="read-pane read-pane--official"
          aria-label={`Official ${law} text`}
        >
          <div className="read-pane-label">
            <span className="read-pane-dot read-pane-dot--official" />
            Official text
          </div>
          <p>{provision.officialText}</p>
        </section>
      </div>
    </article>
  );
}
