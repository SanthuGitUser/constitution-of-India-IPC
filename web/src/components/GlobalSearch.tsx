import { useEffect, useMemo, useRef, useState } from "react";
import { useGlobalSearch, type IndexRow } from "../hooks/useGlobalSearch";
import { LAW_CONFIG, OLD_LAWS, type LawTab } from "../types";
import { queryTerms } from "../lib/terms";
import { Highlight } from "./Highlight";
import { addRecentSearch, recentSearches } from "../lib/prefs";

type Props = {
  initialQuery?: string;
  onOpen: (law: LawTab, id: string) => void;
};

const PER_LAW = 5;

function unitWord(law: LawTab) {
  return LAW_CONFIG[law].unitId === "article" ? "Article" : "Section";
}

/** Search box for all seven laws, with results grouped by law. */
export function GlobalSearch({ initialQuery = "", onOpen }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [touched, setTouched] = useState(Boolean(initialQuery));
  const [expanded, setExpanded] = useState<Set<LawTab>>(new Set());
  const [active, setActive] = useState(0);
  const { ready, error, search } = useGlobalSearch(touched);
  const listRef = useRef<HTMLDivElement>(null);
  const recent = recentSearches.use();
  const open = (law: LawTab, id: string) => {
    addRecentSearch(query);
    onOpen(law, id);
  };

  const q = query.trim();
  const results = useMemo(() => search(q), [search, q]);
  const terms = useMemo(() => queryTerms(q), [q]);
  const lawCount = new Set([...results.groups.map((g) => g.law), ...(results.exact ? [results.exact.law] : [])]).size;

  // flat list of what is visible, for ↑ ↓ Enter
  const visible = useMemo(() => {
    const out: IndexRow[] = [];
    if (results.exact) out.push(results.exact);
    for (const g of results.groups) out.push(...(expanded.has(g.law) ? g.hits : g.hits.slice(0, PER_LAW)));
    return out;
  }, [results, expanded]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const change = (v: string) => {
    setQuery(v);
    setTouched(true);
    setActive(0);
    setExpanded(new Set());
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!visible.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, visible.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = visible[active];
      if (r) open(r.law, r.id);
    }
  };

  const position = new Map(visible.map((r, i) => [`${r.law}-${r.id}`, i]));
  const item = (r: IndexRow, featured = false) => {
    const i = position.get(`${r.law}-${r.id}`) ?? 0;
    return (
      <li key={`${r.law}-${r.id}`}>
        <button
          type="button"
          data-idx={i}
          id={`gs-${i}`}
          className={`gs-item${i === active ? " is-active" : ""}${featured ? " gs-item--exact" : ""}`}
          onMouseEnter={() => setActive(i)}
          onClick={() => open(r.law, r.id)}
        >
          <span className="gs-num">
            {featured && <span className="gs-law">{LAW_CONFIG[r.law].shortName}</span>}
            {r.number ? `${unitWord(r.law)} ${r.number}` : "Preamble"}
            {r.omitted && <em className="badge">omitted</em>}
          </span>
          <span className="gs-title">
            <Highlight text={r.title || "Preamble"} terms={terms} />
          </span>
          {r.summary && (
            <span className="gs-summary">
              <Highlight text={r.summary} terms={terms} />
            </span>
          )}
        </button>
      </li>
    );
  };

  const showResults = q.length >= 2;

  return (
    <div className="gs">
      <div className="gs-box">
        <label htmlFor="global-search" className="visually-hidden">
          Search all laws
        </label>
        <input
          id="global-search"
          type="search"
          value={query}
          onChange={(e) => change(e.target.value)}
          onFocus={() => setTouched(true)}
          onKeyDown={onKey}
          placeholder="Search all laws — e.g. murder, bail, electronic record, BNS 103"
          autoComplete="off"
          aria-controls="global-results"
          aria-activedescendant={visible.length ? `gs-${active}` : undefined}
        />
      </div>

      {!showResults && recent.length > 0 && (
        <div className="gs-recent">
          <span>Recent:</span>
          {recent.map((r) => (
            <button key={r} type="button" className="related-chip" onClick={() => change(r)}>
              {r}
            </button>
          ))}
          <button type="button" className="link-btn" onClick={() => recentSearches.set([])}>
            Clear
          </button>
        </div>
      )}

      {showResults && (
        <div id="global-results" className="gs-results" ref={listRef} aria-live="polite">
          {error && <p className="gs-status">{error}</p>}
          {!error && !ready && <p className="gs-status">Loading search…</p>}
          {ready && results.total === 0 && (
            <p className="gs-status">
              Nothing found for “{q}”. Try a different word, or a law and number such as “IPC 420”.
            </p>
          )}
          {ready && results.total > 0 && (
            <p className="gs-status">
              {results.total} result{results.total === 1 ? "" : "s"} in {lawCount} law{lawCount === 1 ? "" : "s"} · ↑ ↓ to
              move, Enter to open
            </p>
          )}

          {results.exact && <ul className="gs-list gs-list--exact">{item(results.exact, true)}</ul>}

          {results.groups.map((g) => {
            const open = expanded.has(g.law);
            const old = OLD_LAWS.includes(g.law);
            return (
              <section key={g.law} className="gs-group" aria-label={LAW_CONFIG[g.law].fullName}>
                <h3>
                  <span className={`law-tag ${old ? "law-tag--old" : "law-tag--new"}`}>{LAW_CONFIG[g.law].shortName}</span>
                  {LAW_CONFIG[g.law].fullName}
                  <span className="gs-count">{g.total}</span>
                </h3>
                <ul className="gs-list">{(open ? g.hits : g.hits.slice(0, PER_LAW)).map((r) => item(r))}</ul>
                {g.total > PER_LAW && (
                  <button
                    type="button"
                    className="link-btn gs-more"
                    onClick={() =>
                      setExpanded((s) => {
                        const n = new Set(s);
                        if (open) n.delete(g.law);
                        else n.add(g.law);
                        return n;
                      })
                    }
                  >
                    {open ? "Show fewer" : `Show all ${g.total}`}
                  </button>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
