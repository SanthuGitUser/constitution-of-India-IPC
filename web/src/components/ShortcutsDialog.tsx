import { useEffect, useRef } from "react";

const KEYS: [string[], string][] = [
  [["/"], "Search this law"],
  [["←", "→"], "Previous / next provision"],
  [["↑", "↓", "Enter"], "Move through search results and open one"],
  [["Esc"], "Close search, the chapter list or this panel"],
  [["?"], "Show this panel"],
];

function typing(t: EventTarget | null) {
  return t instanceof Element && Boolean(t.closest("input, textarea, select, [contenteditable='true']"));
}

/** "?" opens a list of keyboard shortcuts. */
export function ShortcutsDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !typing(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const d = ref.current;
        if (d?.open) d.close();
        else d?.showModal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <dialog
      ref={ref}
      className="shortcuts"
      aria-labelledby="shortcuts-title"
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <h2 id="shortcuts-title">Keyboard shortcuts</h2>
      <dl>
        {KEYS.map(([keys, what]) => (
          <div key={what}>
            <dt>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="btn btn--small" onClick={() => ref.current?.close()}>
        Close
      </button>
    </dialog>
  );
}
