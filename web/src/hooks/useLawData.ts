import { useCallback, useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import type { LawData, Provision } from "../types";

/** One request per law file per visit, shared by every component that needs it. */
const cache = new Map<string, Promise<LawData>>();

export function loadLaw(jsonPath: string): Promise<LawData> {
  let p = cache.get(jsonPath);
  if (!p) {
    p = fetch(jsonPath).then((r) => {
      if (!r.ok) throw new Error("Could not load content.");
      return r.json() as Promise<LawData>;
    });
    p.catch(() => cache.delete(jsonPath)); // allow a retry after a failed request
    cache.set(jsonPath, p);
  }
  return p;
}

export function useLawData(jsonPath: string) {
  const [data, setData] = useState<LawData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    loadLaw(jsonPath)
      .then((d) => live && setData(d))
      .catch((e: Error) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [jsonPath]);

  const fuse = useMemo(() => {
    if (!data) return null;
    return new Fuse(data.articles, {
      keys: [
        { name: "number", weight: 0.4 },
        { name: "title", weight: 0.35 },
        { name: "simpleText", weight: 0.2 },
        { name: "officialText", weight: 0.05 },
      ],
      threshold: 0.35,
      ignoreLocation: true,
    });
  }, [data]);

  const search = useCallback(
    (query: string, limit = 12): Provision[] => {
      if (!data || !query.trim()) return [];
      // "ipc 302" on the BNS tab (or "bns 103" on the IPC tab): look up by the
      // equivalent section in the other law
      const cross = query.trim().toLowerCase().match(/^(ipc|bns|bnss|crpc|bsa|iea|evidence act)\s*(?:s\.?|sec\.?|section)?\s*(\d+[a-z-]{0,2})$/);
      const crossLaw = cross?.[1] === "evidence act" ? "iea" : cross?.[1];
      if (cross && data.meta.correspondsLaw === crossLaw) {
        const target = cross[2].toUpperCase().replace(/^(\d+)I$/, "$1-I");
        const hits = data.articles.filter((a) => a.correspondsTo?.includes(target));
        if (hits.length) return hits.slice(0, limit);
      }

      // accept "21", "Article 21", "sec. 302", "s 124A"
      const q = query
        .trim()
        .toLowerCase()
        .replace(/^(article|art\.?|section|sec\.?|s\.?)\s*/, "");

      if (/^\d+(?:-i|[a-z]{0,2})$/.test(q)) {
        const exact = data.articles.find((a) => a.number.toLowerCase() === q);
        if (exact) return [exact];
        const prefix = data.articles
          .filter((a) => a.number && a.number.toLowerCase().startsWith(q))
          .slice(0, limit);
        if (prefix.length) return prefix;
      }

      return fuse?.search(q, { limit }).map((r) => r.item) ?? [];
    },
    [data, fuse],
  );

  return { data, error, loading, search };
}
