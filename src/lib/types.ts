export type Page = {
  id: string;
  cat: string;
  set: "HC" | "MC" | "LC";
  slug: string;
  nr: number;
  title: string;
  revisie: number | null;
  datum: string | null;
  regionaal: boolean;
  thema: string | null;
  body: string;
  toelichting: string;
  vlpa: string | null;
  verrichtingen: string[];
  redeneerhulpen: string[];
  protocollen: string[];
  medicatie: string[];
  gebruiktIn?: string[];
};

export type PageIndex = Pick<Page, "id" | "cat" | "slug" | "title" | "thema" | "set" | "nr">;

export type Card = {
  id: string;
  type: string;
  pageId: string;
  thema: string | null;
  front: string;
  back: string;
  variant?: string;
  bron?: string | null;
  controleren?: boolean;
};

export type DoseLine = {
  pageId: string;
  protocol: string;
  thema: string | null;
  variant: string;
  context: string;
  med: string;
  group: string | null;
  line: string;
  notes: string[];
};

export type CardState = {
  /** ease factor */ e: number;
  /** interval in dagen */ i: number;
  /** due: epoch ms */ d: number;
  /** aantal reviews */ r: number;
  /** aantal keer vergeten */ l: number;
};

export type Progress = {
  version: 1;
  xp: number;
  streak: { current: number; best: number; lastDay: string | null };
  /** activiteit per dag (YYYY-MM-DD) */
  days: Record<string, number>;
  cards: Record<string, CardState>;
  /** quiz per pagina: [goed, totaal] */
  quiz: Record<string, [number, number]>;
  /** beste score per casus (0-100) */
  casussen: Record<string, number>;
  /** leerpad: intro gelezen (epoch ms) per pagina */
  gelezen: Record<string, number>;
  /** leerfase: aantal keer meerkeuze goed per kaart (nog niet in herhaling) */
  mc: Record<string, number>;
  dagdoel: number;
  updatedAt: number;
};

export type Casus = {
  id: string;
  titel: string;
  thema: string;
  niveau: "basis" | "gevorderd";
  protocollen: string[];
  melding: string;
  stappen: {
    situatie: string;
    vraag: string;
    opties: { tekst: string; juist: boolean; feedback?: string }[];
    uitleg: string;
  }[];
  afsluiting: string;
  bron: string;
};

export type QuizVraag = {
  id: string;
  pagina?: string;
  thema?: string;
  vraag: string;
  opties: string[];
  juist: number;
  uitleg: string;
  bron?: string;
};
