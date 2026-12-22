import { useEffect, useState } from "react";
import {
  LAW_CONFIG,
  LAW_GROUPS,
  OLD_LAWS,
  dataPath,
  type LawTab,
  type Manifest,
} from "../types";
import { GlobalSearch } from "./GlobalSearch";
import { bookmarks, recentlyViewed, toggleBookmark } from "../lib/prefs";

type Props = {
  onOpen: (law: LawTab, id?: string) => void;
  initialQuery?: string;
};

export function Home({ onOpen, initialQuery }: Props) {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const saved = bookmarks.use();
  const recent = recentlyViewed.use();
  useEffect(() => {
    fetch(dataPath("manifest.json"))
      .then((r) => (r.ok ? r.json() : null))
      .then(setManifest)
      .catch(() => setManifest(null));
  }, []);

  return (
    <main className="home">
      <section className="hero">
        <h1>India’s Constitution and criminal laws, in plain language</h1>
        <p>
          Search every law at once, read the official text beside a simple summary, and follow each
          section of the new criminal laws to the provision it replaced.
        </p>
        <GlobalSearch initialQuery={initialQuery} onOpen={(law, id) => onOpen(law, id)} />
      </section>

      {recent.length > 0 && (
        <section className="law-row" aria-label="Recently viewed">
          <h2>Continue reading</h2>
          <div className="recent-row">
            {recent.map((b) => (
              <button key={`${b.law}-${b.id}`} type="button" className="recent-chip" onClick={() => onOpen(b.law, b.id)}>
                <span className="gs-law">{LAW_CONFIG[b.law].shortName}</span>
                <strong>{b.number || "Preamble"}</strong>
                <span>{b.title}</span>
              </button>
            ))}
            <button type="button" className="link-btn" onClick={() => recentlyViewed.set([])}>
              Clear
            </button>
          </div>
        </section>
      )}

      {saved.length > 0 && (
        <section className="law-row" aria-label="Bookmarks">
          <h2>Your bookmarks</h2>
          <ul className="bookmark-list">
            {saved.map((b) => (
              <li key={`${b.law}-${b.id}`}>
                <button type="button" className="bookmark-open" onClick={() => onOpen(b.law, b.id)}>
                  <span className="gs-law">{LAW_CONFIG[b.law].shortName}</span>
                  <strong>
                    {b.number ? `${LAW_CONFIG[b.law].unitId === "article" ? "Article" : "Section"} ${b.number}` : "Preamble"}
                  </strong>
                  <span>{b.title}</span>
                </button>
                <button
                  type="button"
                  className="bookmark-remove"
                  aria-label={`Remove bookmark ${LAW_CONFIG[b.law].shortName} ${b.number}`}
                  onClick={() => toggleBookmark(b)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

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
