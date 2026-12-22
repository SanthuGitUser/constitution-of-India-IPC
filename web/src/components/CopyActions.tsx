import { useEffect, useRef, useState } from "react";
import { citation, copyText } from "../lib/citation";
import type { LawMeta, LawTab, Provision } from "../types";

type Props = { law: LawTab; meta: LawMeta; provision: Provision };

/** "Copy citation" and "Copy link" buttons with a short confirmation. */
export function CopyActions({ law, meta, provision }: Props) {
  const [done, setDone] = useState<"cite" | "link" | "fail" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const run = async (what: "cite" | "link") => {
    const text = what === "cite" ? citation(law, meta, provision) : window.location.href;
    const ok = await copyText(text);
    setDone(ok ? what : "fail");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(null), 2000);
  };

  const cite = citation(law, meta, provision);
  return (
    <div className="copy-actions">
      <button type="button" className="btn btn--small" onClick={() => run("cite")} title={cite}>
        {done === "cite" ? "✓ Citation copied" : "Copy citation"}
      </button>
      <button type="button" className="btn btn--small" onClick={() => run("link")}>
        {done === "link" ? "✓ Link copied" : "Copy link"}
      </button>
      <span className="visually-hidden" role="status">
        {done === "cite" ? `Copied: ${cite}` : done === "link" ? "Link copied" : done === "fail" ? "Could not copy" : ""}
      </span>
      {done === "fail" && <span className="copy-fail">Couldn’t copy — select and copy manually.</span>}
    </div>
  );
}
