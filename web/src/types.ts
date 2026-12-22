export type LawMeta = {
  source: string;
  asOn?: string;
  editionNote: string;
  lawName?: string;
  unitLabel?: string;
  partLabel?: string;
  actNumber?: string;
  /** Set when the law has been repealed / replaced by a newer statute. */
  replacedBy?: string;
  replacedOn?: string;
  /** Law whose section numbers appear in each provision's `correspondsTo`. */
  correspondsLaw?: LawTab;
  correspondenceSource?: string;
};

export type Part = {
  id: string;
  number: string;
  title: string;
};

export type Provision = {
  id: string;
  number: string;
  title: string;
  partId: string;
  partTitle: string;
  officialText: string;
  simpleText: string;
  status: "active" | "omitted";
  explainerReviewed: boolean;
  /** Equivalent section numbers in `meta.correspondsLaw` (IPC <-> BNS). */
  correspondsTo?: string[];
  /** BNS: section with no IPC counterpart. */
  isNew?: boolean;
  /** IPC: offence not carried into the BNS. */
  droppedInSuccessor?: boolean;
};

export type LawData = {
  meta: LawMeta;
  parts: Part[];
  articles: Provision[];
};

export type LawTab = "constitution" | "bns" | "bnss" | "bsa" | "ipc" | "crpc" | "iea";

/** Current laws first, then the replaced ones. */
export const LAW_TABS: LawTab[] = ["constitution", "bns", "bnss", "bsa", "ipc", "crpc", "iea"];

/** JSON paths respect Vite `base` (needed for GitHub Pages under /<repo>/). */
const dataPath = (name: string) =>
  `${import.meta.env.BASE_URL}data/${name}`.replace(/\/+/g, "/");

export const LAW_CONFIG: Record<
  LawTab,
  { path: string; defaultId: string; shortName: string }
> = {
  constitution: {
    path: dataPath("constitution.json"),
    defaultId: "preamble",
    shortName: "Constitution",
  },
  ipc: {
    path: dataPath("ipc.json"),
    defaultId: "preamble",
    shortName: "IPC",
  },
  bns: {
    path: dataPath("bns.json"),
    defaultId: "preamble",
    shortName: "BNS",
  },
  bnss: {
    path: dataPath("bnss.json"),
    defaultId: "preamble",
    shortName: "BNSS",
  },
  crpc: {
    path: dataPath("crpc.json"),
    defaultId: "preamble",
    shortName: "CrPC",
  },
  bsa: {
    path: dataPath("bsa.json"),
    defaultId: "preamble",
    shortName: "BSA",
  },
  iea: {
    path: dataPath("iea.json"),
    defaultId: "preamble",
    shortName: "Evidence Act",
  },
};

/** @deprecated use LawData */
export type ConstitutionData = LawData;
/** @deprecated use Provision */
export type Article = Provision;
