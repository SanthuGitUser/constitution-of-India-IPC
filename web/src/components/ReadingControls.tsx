import { bookmarks, readingPrefs, toggleBookmark, type ReadMode, type TextSize } from "../lib/prefs";
import type { LawTab, Provision } from "../types";

const MODES: [ReadMode, string][] = [
  ["both", "Both"],
  ["simple", "Summary"],
  ["official", "Official"],
];
const SIZES: [TextSize, string, string][] = [
  ["s", "A", "Smaller text"],
  ["m", "A", "Normal text"],
  ["l", "A", "Larger text"],
];

/** View mode, text size and bookmark for the reading pane. */
export function ReadingControls({ law, provision }: { law: LawTab; provision: Provision }) {
  const prefs = readingPrefs.use();
  const saved = bookmarks.use().some((b) => b.law === law && b.id === provision.id);
  return (
    <div className="reading-controls">
      <div className="seg" role="group" aria-label="Show">
        {MODES.map(([m, label]) => (
          <button
            key={m}
            type="button"
            aria-pressed={prefs.mode === m}
            className={prefs.mode === m ? "is-on" : undefined}
            onClick={() => readingPrefs.set((p) => ({ ...p, mode: m }))}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="seg seg--size" role="group" aria-label="Text size">
        {SIZES.map(([s, label, title]) => (
          <button
            key={s}
            type="button"
            title={title}
            aria-label={title}
            aria-pressed={prefs.size === s}
            className={`size-${s}${prefs.size === s ? " is-on" : ""}`}
            onClick={() => readingPrefs.set((p) => ({ ...p, size: s }))}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`btn btn--small bookmark-btn${saved ? " is-on" : ""}`}
        aria-pressed={saved}
        onClick={() =>
          toggleBookmark({ law, id: provision.id, number: provision.number, title: provision.title })
        }
      >
        {saved ? "★ Bookmarked" : "☆ Bookmark"}
      </button>
    </div>
  );
}
