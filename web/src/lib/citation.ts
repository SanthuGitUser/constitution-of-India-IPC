import { LAW_CONFIG, type LawMeta, type LawTab, type Provision } from "../types";

/** "45 OF 2023" -> "Act No. 45 of 2023" */
function actNo(meta: LawMeta): string {
  const m = meta.actNumber?.match(/^(\d+)\s+OF\s+(\d{4})$/i);
  return m ? `Act No. ${m[1]} of ${m[2]}` : "";
}

/**
 * Plain citation for a provision, e.g.
 *   Section 103, Bharatiya Nyaya Sanhita, 2023 (Act No. 45 of 2023)
 *   Section 302, Indian Penal Code, 1860 (Act No. 45 of 1860) [replaced by BNS s. 103]
 *   Article 21, Constitution of India
 */
export function citation(law: LawTab, meta: LawMeta, p: Provision): string {
  const c = LAW_CONFIG[law];
  const unit = c.unitId === "article" ? "Article" : "Section";
  const where = p.number ? `${unit} ${p.number}` : "Preamble";
  if (law === "constitution") return `${where}, Constitution of India`;
  const act = actNo(meta);
  let out = `${where}, ${c.fullName}, ${c.year}${act ? ` (${act})` : ""}`;
  const other = meta.correspondsLaw;
  if (meta.replacedBy && other && p.correspondsTo?.length) {
    out += ` [now ${LAW_CONFIG[other].shortName} s. ${p.correspondsTo.join(", ")}]`;
  }
  return out;
}

/** Copy text to the clipboard; falls back to a hidden textarea where the API is blocked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
