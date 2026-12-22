const STOP = new Set(["the", "of", "and", "or", "to", "in", "a", "an", "for", "by", "on", "is", "be"]);

/** Words of a query worth highlighting (no stop words, no 1-letter words). */
export function queryTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w));
}
