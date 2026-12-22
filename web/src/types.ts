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
  /** Equivalent section numbers in `meta.correspondsLaw` (old <-> new law). */
  correspondsTo?: string[];
  /** New law: section with no old-law counterpart. */
  isNew?: boolean;
  /** Old law: provision not carried into the new law. */
  droppedInSuccessor?: boolean;
};

export type LawData = {
  meta: LawMeta;
  parts: Part[];
  articles: Provision[];
};

export type LawTab = "constitution" | "bns" | "bnss" | "bsa" | "ipc" | "crpc" | "iea";

/** A route: a law, or the home page. */
export type View = LawTab | "home";

/** Current laws first, then the replaced ones. */
export const LAW_TABS: LawTab[] = ["constitution", "bns", "bnss", "bsa", "ipc", "crpc", "iea"];

/** JSON paths respect Vite `base` (needed for GitHub Pages under /<repo>/). */
export const dataPath = (name: string) =>
  `${import.meta.env.BASE_URL}data/${name}`.replace(/\/+/g, "/");

export type LawInfo = {
  path: string;
  defaultId: string;
  shortName: string;
  fullName: string;
  year: string;
  /** Unit id prefix: "article" or "section". */
  unitId: "article" | "section";
  blurb: string;
};

export const LAW_CONFIG: Record<LawTab, LawInfo> = {
  constitution: {
    path: dataPath("constitution.json"),
    defaultId: "preamble",
    shortName: "Constitution",
    fullName: "The Constitution of India",
    year: "1950",
    unitId: "article",
    blurb: "The supreme law: fundamental rights and duties, Parliament, courts, states and elections.",
  },
  bns: {
    path: dataPath("bns.json"),
    defaultId: "preamble",
    shortName: "BNS",
    fullName: "Bharatiya Nyaya Sanhita",
    year: "2023",
    unitId: "section",
    blurb: "Offences and punishments — murder, theft, cheating, sexual offences, organised crime.",
  },
  bnss: {
    path: dataPath("bnss.json"),
    defaultId: "preamble",
    shortName: "BNSS",
    fullName: "Bharatiya Nagarik Suraksha Sanhita",
    year: "2023",
    unitId: "section",
    blurb: "Criminal procedure — FIR, investigation, arrest, bail, trial and appeal.",
  },
  bsa: {
    path: dataPath("bsa.json"),
    defaultId: "preamble",
    shortName: "BSA",
    fullName: "Bharatiya Sakshya Adhiniyam",
    year: "2023",
    unitId: "section",
    blurb: "Evidence — what is relevant, how facts are proved, electronic records, witnesses.",
  },
  ipc: {
    path: dataPath("ipc.json"),
    defaultId: "preamble",
    shortName: "IPC",
    fullName: "Indian Penal Code",
    year: "1860",
    unitId: "section",
    blurb: "The criminal code until 30 June 2024, replaced by the BNS.",
  },
  crpc: {
    path: dataPath("crpc.json"),
    defaultId: "preamble",
    shortName: "CrPC",
    fullName: "Code of Criminal Procedure",
    year: "1973",
    unitId: "section",
    blurb: "Criminal procedure until 30 June 2024, replaced by the BNSS.",
  },
  iea: {
    path: dataPath("iea.json"),
    defaultId: "preamble",
    shortName: "Evidence Act",
    fullName: "Indian Evidence Act",
    year: "1872",
    unitId: "section",
    blurb: "Law of evidence until 30 June 2024, replaced by the BSA.",
  },
};

/** How the laws relate: the Constitution, then each new law paired with the law it replaced. */
export const LAW_GROUPS: { label: string; laws: LawTab[] }[] = [
  { label: "Constitution", laws: ["constitution"] },
  { label: "Offences", laws: ["bns", "ipc"] },
  { label: "Procedure", laws: ["bnss", "crpc"] },
  { label: "Evidence", laws: ["bsa", "iea"] },
];

export const OLD_LAWS: LawTab[] = ["ipc", "crpc", "iea"];

export type ManifestEntry = {
  units: number;
  inForce: number;
  parts: number;
  linked: number;
  new: number;
  dropped: number;
  asOn?: string;
};

export type Manifest = Record<LawTab, ManifestEntry>;

/** Id of a numbered provision in a law ("article-21", "section-65b"). */
export const provisionId = (law: LawTab, number: string) =>
  `${LAW_CONFIG[law].unitId}-${number.toLowerCase()}`;
