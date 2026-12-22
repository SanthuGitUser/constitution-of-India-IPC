import { useLawData } from "../hooks/useLawData";
import { LAW_CONFIG, OLD_LAWS, provisionId, type LawTab, type Provision } from "../types";
import { useState } from "react";
import { diffAgainst } from "../lib/wordDiff";
import { OfficialText } from "./OfficialText";

type Props = {
  law: LawTab;
  provision: Provision;
  otherLaw: LawTab;
  numbers: string[];
  onOpen: (law: LawTab, number: string) => void;
};

/** Old and new law side by side: this provision and its equivalent(s). */
export function CompareView({ law, provision, otherLaw, numbers, onOpen }: Props) {
  const { data, loading, error } = useLawData(LAW_CONFIG[otherLaw].path);
  const others = numbers
    .map((n) => data?.articles.find((a) => a.id === provisionId(otherLaw, n)))
    .filter((a): a is Provision => Boolean(a));

  // old law always on the left, new law on the right
  const thisIsOld = OLD_LAWS.includes(law);
  const [showDiff, setShowDiff] = useState(true);

  // one diff: this provision against its equivalents joined in order
  const diff = diffAgainst(provision.officialText, others.map((o) => o.officialText));
  const mineKind = thisIsOld ? "removed" : "added";
  const theirKind = thisIsOld ? "added" : "removed";
  const thisCol = (
    <section className="compare-col" aria-label={`${LAW_CONFIG[law].shortName} ${provision.number}`}>
      <header className="compare-head">
        <span className={`law-tag ${thisIsOld ? "law-tag--old" : "law-tag--new"}`}>
          {LAW_CONFIG[law].shortName}
        </span>
        <h3>
          Section {provision.number}
          <span>{provision.title}</span>
        </h3>
      </header>
      <OfficialText
        text={provision.officialText}
        changed={showDiff ? diff?.mine : undefined}
        changeKind={mineKind}
      />
    </section>
  );
  const otherCol = (
    <section className="compare-col" aria-label={`${LAW_CONFIG[otherLaw].shortName} equivalent`}>
      {loading && <p className="compare-status">Loading {LAW_CONFIG[otherLaw].shortName}…</p>}
      {error && <p className="compare-status">{error}</p>}
      {others.map((o, k) => (
        <div key={o.id} className="compare-item">
          <header className="compare-head">
            <span className={`law-tag ${thisIsOld ? "law-tag--new" : "law-tag--old"}`}>
              {LAW_CONFIG[otherLaw].shortName}
            </span>
            <h3>
              Section {o.number}
              <span>{o.title}</span>
            </h3>
            <button type="button" className="link-btn" onClick={() => onOpen(otherLaw, o.number)}>
              Open →
            </button>
          </header>
          <OfficialText
            text={o.officialText}
            changed={showDiff ? diff?.theirs[k] : undefined}
            changeKind={theirKind}
          />
        </div>
      ))}
    </section>
  );

  return (
    <section className="compare" aria-label="Side-by-side comparison">
      <div className="compare-bar">
        <h2>
          {thisIsOld ? "Old → new" : "New ← old"}: {LAW_CONFIG[law].shortName} {provision.number} and{" "}
          {LAW_CONFIG[otherLaw].shortName} {numbers.join(", ")}
        </h2>
        {diff && (
          <label className="diff-toggle">
            <input type="checkbox" checked={showDiff} onChange={(e) => setShowDiff(e.target.checked)} />
            Highlight changes
            {showDiff && (
              <span className="diff-legend">
                <span className="diff-removed">removed</span> <span className="diff-added">added</span>
              </span>
            )}
          </label>
        )}
      </div>
      <div className="compare-grid">
        {thisIsOld ? thisCol : otherCol}
        {thisIsOld ? otherCol : thisCol}
      </div>
    </section>
  );
}
