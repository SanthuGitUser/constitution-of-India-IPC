import { useCallback, useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import { queryTerms } from "../lib/terms";
import { parseJump } from "../lib/jump";
import { LAW_TABS, dataPath, provisionId, type LawTab } from "../types";

/** One provision in the cross-law index (see scripts/write_manifest.py). */
export type IndexRow = {
  law: LawTab;
  id: string;
  number: string;
  title: string;
  summary: string;
  omitted: boolean;
};

export type LawHits = { law: LawTab; hits: IndexRow[]; total: number };

export type GlobalResults = {
  /** "BNS 103" typed exactly: that provision, shown first. */
  exact?: IndexRow;
  groups: LawHits[];
  total: number;
};

let indexPromise: Promise<IndexRow[]> | null = null;

function loadIndex(): Promise<IndexRow[]> {
  if (!indexPromise) {
    indexPromise = fetch(dataPath("search-index.json"))
      .then((r) => {
        if (!r.ok) throw new Error("Could not load the search index.");
        return r.json() as Promise<[LawTab, string, string, string, string, number][]>;
      })
      .then((rows) =>
        rows.map(([law, id, number, title, summary, omitted]) => ({
          law,
          id,
          number,
          title,
          summary,
          omitted: omitted === 1,
        })),
      );
    indexPromise.catch(() => {
      indexPromise = null;
    });
  }
  return indexPromise;
}

/** Search every law at once. The index loads on first use (`enabled`). */
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Rows containing every query word (as a word start); title hits rank first. */
function wordMatches(rows: IndexRow[], q: string): IndexRow[] {
  const terms = queryTerms(q);
  if (!terms.length) return [];
  const res = terms.map((t) => new RegExp(`\\b${esc(t)}`, "i"));
  const scored: [number, IndexRow][] = [];
  for (const r of rows) {
    let score = 0;
    let all = true;
    for (const re of res) {
      if (re.test(r.title)) score += 2;
      else if (re.test(r.summary)) score += 1;
      else {
        all = false;
        break;
      }
    }
    if (all) scored.push([score, r]);
  }
  return scored.sort((x, y) => y[0] - x[0]).map(([, r]) => r);
}

export function useGlobalSearch(enabled: boolean) {
  const [rows, setRows] = useState<IndexRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || rows) return;
    let live = true;
    loadIndex()
      .then((r) => live && setRows(r))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [enabled, rows]);

  const fuse = useMemo(
    () =>
      rows &&
      new Fuse(rows, {
        keys: [
          { name: "title", weight: 0.65 },
          { name: "summary", weight: 0.35 },
        ],
        threshold: 0.32,
        ignoreLocation: true,
        minMatchCharLength: 2,
      }),
    [rows],
  );

  const search = useCallback(
    (query: string): GlobalResults => {
      const q = query.trim();
      if (!rows || !fuse || q.length < 2) return { groups: [], total: 0 };

      const jump = parseJump(q);
      const exact = jump
        ? rows.find((r) => r.law === jump.law && r.id === provisionId(jump.law, jump.number))
        : undefined;

      let hits: IndexRow[];
      const bareNumber = q.toLowerCase().replace(/^(?:section|sec\.?|s\.|article|art\.?)\s*/, "");
      if (/^\d{1,3}(?:-i|[a-z]{0,2})$/i.test(bareNumber)) {
        // a number alone: that provision in every law
        hits = rows.filter((r) => r.number.toLowerCase() === bareNumber.toLowerCase());
      } else if (exact) {
        hits = [];
      } else {
        hits = wordMatches(rows, q);
        if (!hits.length) hits = fuse.search(q, { limit: 200 }).map((r) => r.item);
      }

      const byLaw = new Map<LawTab, IndexRow[]>();
      for (const h of hits) {
        if (exact && h.id === exact.id && h.law === exact.law) continue;
        const list = byLaw.get(h.law) ?? [];
        list.push(h);
        byLaw.set(h.law, list);
      }
      const groups = LAW_TABS.filter((l) => byLaw.has(l)).map((law) => {
        const all = byLaw.get(law)!;
        return { law, hits: all, total: all.length };
      });
      return { exact, groups, total: hits.length + (exact ? 1 : 0) };
    },
    [rows, fuse],
  );

  return { ready: Boolean(rows), error, search };
}
