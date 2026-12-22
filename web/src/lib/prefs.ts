import { createStored } from "./store";
import type { LawTab } from "../types";

export type ReadMode = "both" | "simple" | "official";
export type TextSize = "s" | "m" | "l";

export const readingPrefs = createStored<{ mode: ReadMode; size: TextSize }>("reading", {
  mode: "both",
  size: "m",
});

export type Bookmark = { law: LawTab; id: string; number: string; title: string };
export const bookmarks = createStored<Bookmark[]>("bookmarks", []);

export function toggleBookmark(b: Bookmark) {
  bookmarks.set((list) =>
    list.some((x) => x.law === b.law && x.id === b.id)
      ? list.filter((x) => !(x.law === b.law && x.id === b.id))
      : [b, ...list].slice(0, 100),
  );
}

export const recentlyViewed = createStored<Bookmark[]>("recently-viewed", []);

export function addRecentlyViewed(b: Bookmark) {
  recentlyViewed.set((list) => [b, ...list.filter((x) => !(x.law === b.law && x.id === b.id))].slice(0, 8));
}

export const recentSearches = createStored<string[]>("recent-searches", []);

export function addRecentSearch(q: string) {
  const t = q.trim();
  if (t.length < 2) return;
  recentSearches.set((list) => [t, ...list.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6));
}
