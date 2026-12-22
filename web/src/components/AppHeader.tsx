import type { ReactNode } from "react";
import { LAW_CONFIG, LAW_GROUPS, OLD_LAWS, type View } from "../types";
import type { Theme } from "../hooks/useTheme";

type Props = {
  view: View;
  onNavigate: (view: View) => void;
  theme: Theme;
  onToggleTheme: () => void;
  /** Search bar and meta for the current law (absent on the home page). */
  toolbar?: ReactNode;
};

export function AppHeader({ view, onNavigate, theme, onToggleTheme, toolbar }: Props) {
  return (
    <header className="app-header">
      <div className="topbar-row">
        <button type="button" className="brand" onClick={() => onNavigate("home")} aria-label="Home">
          <span className="brand-mark" aria-hidden="true" />
          <span>
            <span className="brand-title">Indian Law — Plain Guide</span>
            <span className="brand-sub">Constitution &amp; criminal laws, old and new</span>
          </span>
        </button>

        <nav className="law-switcher" aria-label="Choose law">
          {LAW_GROUPS.map((g) => (
            <div key={g.label} className="law-group" role="group" aria-label={g.label}>
              {g.laws.length > 1 && <span className="law-group-label">{g.label}</span>}
              <div className="law-group-btns">
                {g.laws.map((t) => {
                  const old = OLD_LAWS.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      className={`law-btn${view === t ? " active" : ""}${old ? " law-btn--old" : ""}`}
                      aria-pressed={view === t}
                      title={`${LAW_CONFIG[t].fullName}, ${LAW_CONFIG[t].year}${old ? " (replaced)" : ""}`}
                      onClick={() => onNavigate(t)}
                    >
                      {LAW_CONFIG[t].shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
        </button>
      </div>
      {toolbar && <div className="toolbar-row">{toolbar}</div>}
    </header>
  );
}
