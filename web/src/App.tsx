import { useCallback, useEffect, useMemo, useState } from "react";
import { AppHeader } from "./components/AppHeader";
import { Home } from "./components/Home";
import { ProvisionView } from "./components/ProvisionView";
import { SearchBar } from "./components/SearchBar";
import { Sidebar } from "./components/Sidebar";
import { useLawData } from "./hooks/useLawData";
import { useTheme, type Theme } from "./hooks/useTheme";
import { LAW_CONFIG, LAW_TABS, provisionId, type LawTab, type Provision, type View } from "./types";
import { addRecentlyViewed } from "./lib/prefs";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { BackToTop } from "./components/BackToTop";
import "./App.css";

function viewFromUrl(): View {
  const t = new URLSearchParams(window.location.search).get("law");
  return LAW_TABS.includes(t as LawTab) ? (t as LawTab) : "home";
}

function idFromHash(tab: LawTab): string | null {
  const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
  if (!hash) return null;
  const prefix = `${tab}-`;
  return hash.startsWith(prefix) ? hash.slice(prefix.length) : hash;
}

function isTyping(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

type Navigate = (view: View, provisionId?: string, query?: string) => void;

type WorkspaceProps = {
  tab: LawTab;
  onNavigate: Navigate;
  theme: Theme;
  onToggleTheme: () => void;
};

function LawWorkspace({ tab, onNavigate, theme, onToggleTheme }: WorkspaceProps) {
  const config = LAW_CONFIG[tab];
  const { data, error, loading, search } = useLawData(config.path);
  const [hashId, setHashId] = useState(() => idFromHash(tab));
  const [drawer, setDrawer] = useState(false);

  const articles = useMemo(() => data?.articles ?? [], [data]);
  const index = useMemo(() => {
    const i = articles.findIndex((a) => a.id === hashId);
    return i >= 0 ? i : 0;
  }, [articles, hashId]);
  const selected: Provision | undefined = articles[index];
  const known = useMemo(() => new Set(articles.map((a) => a.number.toUpperCase())), [articles]);
  const prev = index > 0 ? articles[index - 1] : undefined;
  const next = index + 1 < articles.length ? articles[index + 1] : undefined;

  // remember what was read, for the home page
  useEffect(() => {
    if (selected) addRecentlyViewed({ law: tab, id: selected.id, number: selected.number, title: selected.title });
  }, [tab, selected]);

  // Back / Forward within this law (the hash holds the provision)
  useEffect(() => {
    const onHash = () => setHashId(idFromHash(tab));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [tab]);

  const selectProvision = useCallback(
    (id: string) => {
      setHashId(id);
      setDrawer(false);
      window.location.hash = `${tab}-${id}`;
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [tab],
  );

  // ← / → move between provisions, "/" focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      if (e.key === "ArrowLeft" && prev) selectProvision(prev.id);
      else if (e.key === "ArrowRight" && next) selectProvision(next.id);
      else if (e.key === "/") {
        e.preventDefault();
        document.getElementById("law-search")?.focus();
      } else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, selectProvision]);

  const handleSearch = useCallback((query: string) => search(query), [search]);

  const toolbar = loading ? (
    <div className="toolbar-loading">Loading {config.shortName}…</div>
  ) : data ? (
    <>
      <SearchBar
        meta={data.meta}
        onSearch={handleSearch}
        onSelect={(p) => selectProvision(p.id)}
        onSearchAll={(q) => onNavigate("home", undefined, q)}
      />
      <p className="subbar-meta">
        {config.fullName}, {config.year}
        {data.meta.asOn ? ` · as on ${data.meta.asOn}` : ""}
      </p>
    </>
  ) : null;

  return (
    <>
      <AppHeader view={tab} onNavigate={onNavigate} theme={theme} onToggleTheme={onToggleTheme} toolbar={toolbar} />

      {data?.meta.replacedBy && (
        <div className="replaced-banner" role="note">
          <strong>Historical law:</strong> the {config.fullName} was replaced by the{" "}
          <strong>{data.meta.replacedBy}</strong>
          {data.meta.replacedOn ? ` from ${data.meta.replacedOn}` : ""}. It still applies to
          matters before that date; each section links to its new equivalent.
        </div>
      )}

      {loading && (
        <div className="layout" aria-busy="true">
          <div className="sidebar skeleton-block" />
          <div className="article-view skeleton-block skeleton-block--tall" />
        </div>
      )}

      {!loading && (error || !data || !selected) && (
        <div className="panel-loading">{error ?? "Unable to load content."}</div>
      )}

      {!loading && data && selected && (
        <>
          <div className="layout">
            <Sidebar
              open={drawer}
              onClose={() => setDrawer(false)}
              parts={data.parts}
              articles={articles}
              selectedId={selected.id}
              meta={data.meta}
              onSelect={selectProvision}
            />
            <main>
              <button type="button" className="drawer-toggle" onClick={() => setDrawer(true)}>
                ☰ {data.meta.partLabel ?? "Part"}s &amp; {(data.meta.unitLabel ?? "Article").toLowerCase()}s
              </button>
              <ProvisionView
                key={selected.id}
                provision={selected}
                meta={data.meta}
                law={tab}
                prev={prev}
                next={next}
                onSelect={selectProvision}
                onOpenRelated={(law, number) => onNavigate(law, provisionId(law, number))}
                known={known}
              />
            </main>
          </div>
          <footer className="site-footer">
            <p>{data.meta.editionNote}</p>
            <p>
              Source: {data.meta.source}
              {data.meta.actNumber ? ` · Act ${data.meta.actNumber}` : ""}
              {data.meta.correspondenceSource ? ` · Mapping: ${data.meta.correspondenceSource}` : ""}. For
              legal proceedings, rely on the official Gazette / government publication.
            </p>
          </footer>
        </>
      )}
    </>
  );
}

function App() {
  const [view, setView] = useState<View>(viewFromUrl);
  const [homeQuery, setHomeQuery] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const { theme, toggle } = useTheme();

  const navigate = useCallback<Navigate>((next, id, query) => {
    const url = new URL(window.location.href);
    if (next === "home") {
      url.search = query ? `?q=${encodeURIComponent(query)}` : "";
      url.hash = "";
    } else {
      url.searchParams.set("law", next);
      url.hash = `${next}-${id ?? LAW_CONFIG[next].defaultId}`;
    }
    window.history.pushState(null, "", url.toString());
    setView(next);
    setHomeQuery(query ?? "");
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setView(viewFromUrl());
      setHomeQuery(new URLSearchParams(window.location.search).get("q") ?? "");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    document.title =
      view === "home" ? "Indian Law — Plain Guide" : `${LAW_CONFIG[view].fullName} — Indian Law Plain Guide`;
  }, [view]);

  return (
    <div className="app-shell">
      {view === "home" ? (
        <>
          <AppHeader view="home" onNavigate={navigate} theme={theme} onToggleTheme={toggle} />
          <Home key={homeQuery} initialQuery={homeQuery} onOpen={(law, id) => navigate(law, id)} />
        </>
      ) : (
        <LawWorkspace key={view} tab={view} onNavigate={navigate} theme={theme} onToggleTheme={toggle} />
      )}
      <ShortcutsDialog />
      <BackToTop />
    </div>
  );
}

export default App;
