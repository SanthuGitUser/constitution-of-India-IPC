import { useEffect, useMemo, useRef, useState } from "react";
import type { LawMeta, Part, Provision } from "../types";

type Props = {
  parts: Part[];
  articles: Provision[];
  selectedId: string;
  meta: LawMeta;
  onSelect: (id: string) => void;
  /** Phones: the sidebar is a drawer. */
  open?: boolean;
  onClose?: () => void;
};

function matches(a: Provision, q: string) {
  if (!q) return true;
  if (/^\d/.test(q)) return a.number.toLowerCase().startsWith(q);
  return a.title.toLowerCase().includes(q);
}

export function Sidebar({ parts, articles, selectedId, meta, onSelect, open: drawerOpen, onClose }: Props) {
  const partWord = meta.partLabel ?? "Part";
  const unit = (meta.unitLabel ?? "Article").toLowerCase();
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const activeRef = useRef<HTMLButtonElement>(null);

  const byPart = useMemo(() => {
    const map = new Map<string, Provision[]>();
    for (const a of articles) {
      if (!matches(a, q)) continue;
      const list = map.get(a.partId) ?? [];
      list.push(a);
      map.set(a.partId, list);
    }
    return map;
  }, [articles, q]);
  const total = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of articles) m.set(a.partId, (m.get(a.partId) ?? 0) + 1);
    return m;
  }, [articles]);
  const shown = [...byPart.values()].reduce((n, l) => n + l.length, 0);

  // Escape closes the phone drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, onClose]);

  // keep the selected item visible inside the sidebar (not the whole page)
  useEffect(() => {
    const el = activeRef.current;
    const box = el?.closest(".sidebar-list");
    if (!el || !box) return;
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (r.top < b.top || r.bottom > b.bottom) {
      box.scrollTop += r.top - b.top - b.height / 3;
    }
  }, [selectedId]);

  return (
    <>
    {drawerOpen && <div className="drawer-scrim" onClick={onClose} aria-hidden="true" />}
    <nav className={`sidebar${drawerOpen ? " is-open" : ""}`} aria-label="Document outline">
      <div className="sidebar-filter">
        <div className="drawer-head">
          <strong>{meta.lawName ?? "Contents"}</strong>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Close list">
            ×
          </button>
        </div>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={`Filter ${unit}s by number or title`}
          aria-label={`Filter ${unit}s`}
        />
        {q && (
          <p className="sidebar-count" aria-live="polite">
            {shown} {shown === 1 ? unit : `${unit}s`}
          </p>
        )}
      </div>
      <div className="sidebar-list">
        {parts.map((part) => {
          const items = byPart.get(part.id) ?? [];
          if (!items.length) return null;
          const open = Boolean(q) || items.some((a) => a.id === selectedId);
          return (
            <details key={`${part.id}-${open}`} open={open}>
              <summary>
                <span className="part-head">
                  <span className="part-num">
                    {part.number ? `${partWord} ${part.number}` : part.title}
                  </span>
                  <span className="part-count">{q ? `${items.length}/` : ""}{total.get(part.id)}</span>
                </span>
                {part.number && <span className="part-sub">{part.title}</span>}
              </summary>
              <ul>
                {items.map((a) => {
                  const active = a.id === selectedId;
                  return (
                    <li key={a.id}>
                      <button
                        ref={active ? activeRef : undefined}
                        type="button"
                        className={active ? "active" : undefined}
                        aria-current={active ? "true" : undefined}
                        onClick={() => onSelect(a.id)}
                      >
                        <span className="item-num">{a.number || "—"}</span>
                        <span className="item-title">{a.title || "Preamble"}</span>
                        {a.status === "omitted" && <em className="badge">omitted</em>}
                        {a.isNew && <em className="badge badge--new">new</em>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
        {q && shown === 0 && <p className="sidebar-empty">No {unit}s match “{filter}”.</p>}
      </div>
    </nav>
    </>
  );
}
