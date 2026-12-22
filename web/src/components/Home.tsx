import { useEffect, useState } from "react";
import {
  LAW_CONFIG,
  LAW_GROUPS,
  OLD_LAWS,
  dataPath,
  provisionId,
  type LawTab,
  type Manifest,
} from "../types";
import { parseJump } from "../lib/jump";

type Props = {
  onOpen: (law: LawTab, id?: string) => void;
};

export function Home({ onOpen }: Props) {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [jump, setJump] = useState("");
  const [jumpError, setJumpError] = useState("");

  useEffect(() => {
    fetch(dataPath("manifest.json"))
      .then((r) => (r.ok ? r.json() : null))
      .then(setManifest)
      .catch(() => setManifest(null));
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseJump(jump);
    if (!target) {
      setJumpError("Try a law and a number, e.g. “BNS 103”, “Article 21” or “CrPC 154”.");
      return;
    }
    setJumpError("");
    onOpen(target.law, provisionId(target.law, target.number));
  };

  return (
    <main className="home">
      <section className="hero">
        <h1>India’s Constitution and criminal laws, in plain language</h1>
        <p>
          Read the official text beside a simple summary. Every section of the new criminal laws
          is linked to the provision it replaced — and back.
        </p>
        <form className="jump" onSubmit={submit} role="search">
          <label htmlFor="jump-input" className="visually-hidden">
            Go to a provision
          </label>
          <input
            id="jump-input"
            type="search"
            value={jump}
            onChange={(e) => setJump(e.target.value)}
            placeholder="Go to… e.g. BNS 103 or Article 21"
            autoComplete="off"
          />
          <button type="submit" className="btn btn--primary">
            Open
          </button>
        </form>
        {jumpError && <p className="jump-error">{jumpError}</p>}
      </section>

      {LAW_GROUPS.map((g) => (
        <section key={g.label} className="law-row" aria-label={g.label}>
          <h2>{g.label}</h2>
          <div className="law-cards">
            {g.laws.map((t) => {
              const c = LAW_CONFIG[t];
              const m = manifest?.[t];
              const old = OLD_LAWS.includes(t);
              const unit = c.unitId === "article" ? "articles" : "sections";
              return (
                <button key={t} type="button" className={`law-card${old ? " law-card--old" : ""}`} onClick={() => onOpen(t)}>
                  <span className={`law-tag ${old ? "law-tag--old" : "law-tag--new"}`}>
                    {old ? "Replaced 1 July 2024" : t === "constitution" ? "In force" : "In force from 1 July 2024"}
                  </span>
                  <span className="law-card-name">
                    {c.shortName}
                    <span>
                      {c.fullName}, {c.year}
                    </span>
                  </span>
                  <span className="law-card-blurb">{c.blurb}</span>
                  <span className="law-card-stats">
                    {m ? (
                      <>
                        <span>
                          <strong>{m.units}</strong> {unit}
                        </span>
                        <span>
                          <strong>{m.parts}</strong> {t === "constitution" ? "parts" : "chapters"}
                        </span>
                        {m.new > 0 && (
                          <span>
                            <strong>{m.new}</strong> new
                          </span>
                        )}
                        {m.dropped > 0 && (
                          <span>
                            <strong>{m.dropped}</strong> dropped
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="skeleton" aria-hidden="true" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <section className="home-note">
        <p>
          Summaries are automatically generated drafts for learning. For legal proceedings, rely on the
          official Gazette or government publication. Old-to-new section mapping follows the correspondence
          tables published by Uttar Pradesh Police.
        </p>
      </section>
    </main>
  );
}
