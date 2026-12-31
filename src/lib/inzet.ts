import { pageMastery } from "./mastery";
import { FUNCTIES, type MateriaalKeuze } from "./materiaal";
import type { Progress } from "./types";
import type { Controlepunt } from "./bronnen";
import cardio from "../../content/inzetten/cardio-respiratoir.json";
import intern from "../../content/inzetten/intern-neuro.json";
import trauma from "../../content/inzetten/trauma-omgeving.json";
import kind from "../../content/inzetten/kind-obstetrie.json";
import aanvulling from "../../content/inzetten/aanvulling.json";

export type Letter = "A" | "B" | "C" | "D" | "E";
export const LETTERS: Letter[] = ["A", "B", "C", "D", "E"];
export const LETTER_NAAM: Record<Letter, string> = {
  A: "Airway",
  B: "Breathing",
  C: "Circulation",
  D: "Disability",
  E: "Exposure",
};

export type Optie = { tekst: string; juist: boolean; feedback?: string };

export type InzetVraag = {
  soort: "diagnose" | "protocol" | "behandeling" | "kennis" | "ziekenhuis" | "beleid";
  vraag: string;
  /** hier kies je zelf je werkdiagnose of protocol; de hintknop naar het protocol verschijnt pas bij de vragen erna */
  tussenstap?: boolean;
  /** extra situatie-informatie vóór de vraag (optioneel) */
  situatie?: string;
  opties: Optie[];
  uitleg: string;
  /** naslagpagina waar deze vraag bij hoort; telt mee in de LPA-beheersing */
  pagina: string;
};

export type Inzet = {
  id: string;
  titel: string;
  thema: string;
  niveau: "basis" | "gevorderd";
  protocollen: string[];
  melding: { urgentie: "A0" | "A1" | "A2" | "B"; tekst: string };
  pat: {
    /**
     * ook = andere toestandsbeelden uit de zoeklijst die in deze inzet hetzelfde bedoelen;
     * algemeen = passende overkoepelende term: telt mee als je hem kiest, maar geldt nooit als gemist
     */
    hypothesen: { tekst: string; past: boolean; ook?: string[]; algemeen?: boolean }[];
    /** afwijkende bevindingen die je ter plaatse aantreft (kern) en die ook goed te verdedigen zijn (ok) */
    bevindingen: { kern: string[]; ok?: string[] };
    /** functie-id's uit ./materiaal.ts (niet: welke tas). kern = nodig, nuttig = goed te verdedigen, afgeraden = met reden */
    materiaal: { kern: string[]; nuttig?: string[]; afgeraden?: Record<string, string> };
    /** kern = hoort erbij, nuttig = goed te verdedigen; redenen per extra inzet voor de terugkoppeling */
    extra: { kern: string[]; nuttig?: string[]; redenen?: Record<string, string> };
    uitleg: string;
  };
  terPlaatse: string;
  /** PAT: patiënt-assessment-driehoek op afstand */
  driehoek: {
    houding: { tekst: string; afwijkend: boolean };
    ademarbeid: { tekst: string; afwijkend: boolean };
    huid: { tekst: string; afwijkend: boolean };
    zorgelijk: boolean;
    uitleg: string;
  };
  /** primary survey; zonder uitkomsten van metingen uit ONDERZOEK (temperatuur, glucose, NRS, EtCO2): die kiest de gebruiker zelf */
  abcde: Record<Letter, string>;
  afwijkend: Letter[];
  /** later = hoort nu nog niet (12-afleidingen-ECG tijdens een reanimatie); de uitkomst legt uit waarom. hetero (alleen bij sample): de patiënt kan zelf niet (betrouwbaar) antwoorden, de uitkomst komt van omstanders, familie of een SOS-kaart */
  onderzoek: Record<string, { uitkomst: string; belang: "kern" | "nuttig" | "later"; hetero?: boolean }>;
  vragen: InzetVraag[];
  nabespreking: string;
  /** punten die Yori nog moet controleren (onzeker of regionaal) */
  controleren?: Controlepunt[];
  bron: string;
};

/** materiaal is functioneel en RAV-onafhankelijk: zie ./materiaal.ts */
export { FUNCTIES, FUNCTIE_LABEL } from "./materiaal";

export const EXTRA: { id: string; label: string }[] = [
  { id: "mmt", label: "MMT" },
  { id: "politie", label: "Politie" },
  { id: "brandweer", label: "Brandweer" },
  { id: "tweede", label: "Tweede ambulance" },
];
export const EXTRA_LABEL = Object.fromEntries(EXTRA.map((m) => [m.id, m.label]));

/** waarom een extra inzet hier niet nodig is, als de casus zelf geen reden geeft */
const EXTRA_NIET_NODIG: Record<string, string> = {
  mmt: "Geen MMT-criterium: jullie kunnen deze patiënt zelf behandelen en vervoeren.",
  politie: "Geen aanwijzing voor gevaar, geweld of een verkeersongeval.",
  brandweer: "Geen beknelling, gevaarlijke omgeving of tilprobleem.",
  tweede: "Eén ambulance kan deze patiënt aan.",
};

/** korte reden bij een extra inzet in deze casus (gekozen of niet) */
export function extraReden(inzet: Inzet, id: string): string {
  const e = inzet.pat.extra;
  const r = e.redenen?.[id];
  if (r) return r;
  if (e.kern.includes(id) || (e.nuttig ?? []).includes(id)) return "";
  return EXTRA_NIET_NODIG[id] ?? "";
}

/** concrete ABCDE-bevindingen die je vooraf kunt verwachten */
export const BEVINDINGEN: Record<Letter, { id: string; label: string }[]> = {
  A: [
    { id: "a_obstr", label: "Bedreigde luchtweg (snurken, tong)" },
    { id: "a_stridor", label: "Stridor of zwelling" },
    { id: "a_secreet", label: "Secreet, braaksel of bloed in de mond" },
  ],
  B: [
    { id: "b_tachy", label: "Tachypneu" },
    { id: "b_brady", label: "Te trage of oppervlakkige ademhaling" },
    { id: "b_hypox", label: "Lage saturatie" },
    { id: "b_arbeid", label: "Verhoogde ademarbeid / intrekkingen" },
    { id: "b_geluid", label: "Piepen of reutelen" },
    { id: "b_asym", label: "Asymmetrische ademhaling" },
  ],
  C: [
    { id: "c_tachy", label: "Tachycardie" },
    { id: "c_brady", label: "Bradycardie" },
    { id: "c_irreg", label: "Irregulaire pols" },
    { id: "c_hypo", label: "Hypotensie" },
    { id: "c_hyper", label: "Hypertensie" },
    { id: "c_perifeer", label: "Bleek, klam of verlengde CRT" },
    { id: "c_bloed", label: "Uitwendige bloeding" },
  ],
  D: [
    { id: "d_emv", label: "Verlaagd bewustzijn" },
    { id: "d_verward", label: "Verward, angstig of onrustig" },
    { id: "d_uitval", label: "Neurologische uitval" },
    { id: "d_insult", label: "Insult" },
  ],
  E: [
    { id: "e_koorts", label: "Koorts" },
    { id: "e_koud", label: "Onderkoeld" },
    { id: "e_letsel", label: "Letsel of wond" },
    { id: "e_huid", label: "Huidafwijking of oedeem" },
    { id: "e_pijn", label: "Pijn" },
  ],
};
export const BEVINDING_LABEL: Record<string, string> = Object.fromEntries(LETTERS.flatMap((l) => BEVINDINGEN[l]).map((b) => [b.id, b.label]));
/** bevindingen die je pas kent na een meting uit ONDERZOEK: tot die tijd geeft de primary survey ze niet weg */
export const BEVINDING_METING: Record<string, string> = { e_koorts: "temp", e_koud: "temp" };
export const bevindingLetter = (id: string) => id[0].toUpperCase() as Letter;

/** laagdrempelig: snel gedaan, nooit fout om te doen */
export const LAAGDREMPELIG = ["glucose", "temp", "pijn"];

/**
 * Gericht onderzoek. Volgens de Handreiking ABCDE-methodiek (Academie voor Ambulancezorg, 2023) horen auscultatie,
 * saturatie, ritme, RR, AVPU/EMV en pupillen standaard bij de primary survey; die staan daarom niet in deze lijst.
 * groep "abcde" = op indicatie binnen je ABCDE, groep "na" = aanvullend na je ABCDE.
 */
export const ONDERZOEK: { id: string; label: string; min: number; groep: "abcde" | "na"; letter?: Letter }[] = [
  { id: "ecg12", label: "12-afleidingen-ECG", min: 3, groep: "abcde", letter: "C" },
  { id: "buik", label: "Buik beoordelen", min: 1, groep: "abcde", letter: "C" },
  { id: "vierb", label: "4 B's: borst, buik, bekken, bovenbenen (trauma)", min: 1, groep: "abcde", letter: "C" },
  { id: "fast", label: "(BE)FAST-test", min: 2, groep: "abcde", letter: "D" },
  { id: "glucose", label: "Bloedglucose", min: 1, groep: "abcde", letter: "D" },
  { id: "temp", label: "Temperatuur", min: 1, groep: "abcde", letter: "E" },
  { id: "sample", label: "SAMPLE-anamnese / medicatie", min: 2, groep: "na" },
  { id: "pijn", label: "Pijnscore (NRS) en OPQRST", min: 1, groep: "na" },
  { id: "etco2", label: "Capnografie (EtCO2)", min: 1, groep: "na" },
  { id: "meningeaal", label: "Meningeale prikkeling / petechiën", min: 1, groep: "na" },
  { id: "wervel", label: "Wervelkolom beoordelen", min: 1, groep: "na" },
  { id: "extremiteit", label: "Extremiteitenonderzoek (PMS)", min: 2, groep: "na" },
  { id: "secundair", label: "Secondary survey (top-teen)", min: 4, groep: "na" },
];
export const ONDERZOEK_LABEL = Object.fromEntries(ONDERZOEK.map((m) => [m.id, m.label]));

/** label in deze inzet: SAMPLE heet heteroanamnese als de patiënt zelf niet (betrouwbaar) kan antwoorden */
export function onderzoekLabel(inzet: Inzet, id: string): string {
  if (inzet.onderzoek[id]?.hetero) return "Heteroanamnese: SAMPLE via omstanders, familie, SOS-kaart of medicatie";
  return ONDERZOEK_LABEL[id];
}

type Bestand = { inzetten: Inzet[] };
export const INZETTEN: Inzet[] = [cardio, intern, trauma, kind, aanvulling].flatMap((b) => (b as unknown as Bestand).inzetten);

export const inzetKey = (id: string) => `inzet:${id}`;

/** 0..1, met een minimum van 0 */
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export type PatKeuze = {
  hypothesen: number[];
  /** overwogen, maar staat niet in deze inzet */
  vrij?: number;
  bevindingen: string[];
  /** functies die je bij je hebt */
  materiaal: string[];
  /** wat je daarvoor koos (functies of tassen van een RAV-profiel); bepaalt wat "extra gesjouwd" is */
  materiaalKeuzes?: MateriaalKeuze[];
  extra: string[];
};

export function scorePat(inzet: Inzet, k: PatKeuze) {
  const pastIdx = inzet.pat.hypothesen.map((h, i) => (h.past && !h.algemeen ? i : -1)).filter((i) => i >= 0);
  const hypGoed = k.hypothesen.filter((i) => inzet.pat.hypothesen[i]?.past).length;
  const hypFout = k.hypothesen.length - hypGoed;
  const hyp = clamp(hypGoed / Math.max(1, pastIdx.length) - 0.15 * hypFout - 0.05 * (k.vrij ?? 0));

  const bv = inzet.pat.bevindingen;
  const bevGemist = bv.kern.filter((x) => !k.bevindingen.includes(x));
  const bevOnterecht = k.bevindingen.filter((x) => !bv.kern.includes(x) && !(bv.ok ?? []).includes(x));
  // verwachte bevindingen zijn een leermoment en tellen niet mee in de score

  const m = inzet.pat.materiaal;
  const vergeten = m.kern.filter((x) => !k.materiaal.includes(x));
  const afgeraden = k.materiaal.filter((x) => m.afgeraden?.[x]);
  // extra gesjouwd: een keuze (functie of tas) waarvan geen enkele functie nodig of te verdedigen is
  const keuzes = k.materiaalKeuzes ?? k.materiaal.map((x) => ({ id: x, label: x, functies: [x], standaard: FUNCTIES.find((f) => f.id === x)?.standaard }));
  const bruikbaar = (x: string) => m.kern.includes(x) || (m.nuttig ?? []).includes(x) || !!m.afgeraden?.[x];
  const overbodigMat = keuzes.filter((c) => !c.standaard && !c.functies.some(bruikbaar)).map((c) => c.id);
  const mat = clamp((m.kern.length - vergeten.length) / Math.max(1, m.kern.length) - 0.15 * afgeraden.length - 0.05 * overbodigMat.length);

  const e = inzet.pat.extra;
  const extraGemist = e.kern.filter((x) => !k.extra.includes(x));
  const extraOverbodig = k.extra.filter((x) => !e.kern.includes(x) && !(e.nuttig ?? []).includes(x));
  const extraGoed = k.extra.filter((x) => e.kern.includes(x));
  const extraNuttig = k.extra.filter((x) => (e.nuttig ?? []).includes(x));
  const extraKon = (e.nuttig ?? []).filter((x) => !k.extra.includes(x));
  const extra = clamp(1 - (e.kern.length ? extraGemist.length / e.kern.length : 0) - 0.25 * extraOverbodig.length);

  return {
    hyp,
    mat,
    extra,
    totaal: (hyp + mat + extra) / 3,
    bevGemist,
    bevOnterecht,
    vergeten,
    afgeraden,
    overbodigMat,
    extraGemist,
    extraOverbodig,
    extraGoed,
    extraNuttig,
    extraKon,
  };
}

export function scoreOnderzoek(inzet: Inzet, gekozen: string[]) {
  const kern = Object.entries(inzet.onderzoek).filter(([, v]) => v.belang === "kern").map(([id]) => id);
  const gemist = kern.filter((id) => !gekozen.includes(id));
  // laagdrempelig onderzoek (glucose, temperatuur, pijnscore) telt nooit als overbodig
  const overbodig = gekozen.filter((id) => (!inzet.onderzoek[id] || inzet.onderzoek[id].belang === "later") && !LAAGDREMPELIG.includes(id));
  const minuten = gekozen.filter((id) => inzet.onderzoek[id]?.belang !== "later").reduce((s, id) => s + (ONDERZOEK.find((o) => o.id === id)?.min ?? 1), 0);
  // zonder essentieel onderzoek valt er niets te missen: dan begin je op 100%
  const basis = kern.length ? (kern.length - gemist.length) / kern.length : 1;
  return { score: clamp(basis - 0.05 * overbodig.length), kern, gemist, overbodig, minuten };
}

export function totaalScore(pat: number, onderzoek: number, vragen: number) {
  return Math.round((0.25 * pat + 0.2 * onderzoek + 0.55 * vragen) * 100);
}

/* ---------- wat oefen je hierna? ---------- */


function prioriteit(i: Inzet, p: Progress) {
  const best = p.casussen[inzetKey(i.id)];
  const m = i.protocollen.map((id) => pageMastery(id, p).pct);
  const beheersing = m.length ? m.reduce((a, b) => a + b, 0) / m.length : 0;
  // nog niet gedaan gaat voor; daarna laagste score en zwakste protocollen
  return (best === undefined ? -1 : best / 100) + beheersing;
}

/** aanbevolen volgende inzet; optioneel alleen inzetten met dit protocol/deze pagina */
export function volgendeInzet(p: Progress, pagina?: string): Inzet | null {
  const kandidaten = pagina ? INZETTEN.filter((i) => i.protocollen.includes(pagina) || i.vragen.some((v) => v.pagina === pagina)) : INZETTEN;
  return [...kandidaten].sort((a, b) => prioriteit(a, p) - prioriteit(b, p))[0] ?? null;
}

/* ---------- hypothesen: vrij typen met suggesties ---------- */

/**
 * Benamingen uit het scherm "Specialisme en Toestandsbeelden", letterlijk overgenomen van de foto van Yori (30-12-2026).
 * De lijst is nog niet compleet: vul alleen aan met benamingen die echt op dat scherm staan.
 */
const TOESTANDSBEELDEN = [
  "Multipele letsel (traumatisch en niet-traumatisch)",
  "Buiktrauma scherp",
  "Buiktrauma stomp",
  "Duikmedisch incident - algemeen",
  "Duikmedisch incident - barotrauma",
  "Duikmedisch incident - decompressieziekte",
  "Duikmedisch incident - immersie pulmonaal oedeem",
  "Contusie - Been",
];

/** andere woorden waarop je een toestandsbeeld ook vindt */
const ZOEKTERMEN: Record<string, string[]> = {
  "Duikmedisch incident - algemeen": ["Duikongeval", "Duikerziekte"],
  "Duikmedisch incident - barotrauma": ["Arteriële gasembolie"],
  "Duikmedisch incident - immersie pulmonaal oedeem": ["Immersie longoedeem"],
  "Multipele letsel (traumatisch en niet-traumatisch)": ["Multitrauma"],
  "Buiktrauma scherp": ["Scherp buikletsel", "Penetrerend buikletsel"],
  "Buiktrauma stomp": ["Stomp buikletsel"],
  "Contusie - Been": ["Kneuzing been"],
};

const EXTRA_HYPOTHESEN = [
  "Pneumothorax",
  "Hyperventilatie",
  "Vasovagale collaps / syncope",
  "Hyperglykemie",
  "Delier",
  "Dehydratie",
  "Urineweginfectie",
  "Abdominaal aorta-aneurysma (AAA)",
  "Ileus",
  "Nierkoliek",
  "Pericarditis",
  "Bronchiolitis",
  "Kinkhoest",
  "CO-intoxicatie",
  "Hyperthermie / hitteberoerte",
  "Verdrinking",
  "Brandwonden",
  "Schedelbasisfractuur",
  "Ectopische zwangerschap (EUG)",
  "Abruptio placentae",
  "Psychose",
  "Suïcidepoging",
  "Alcoholintoxicatie",
  "Myocarditis",
  "Hypovolemische shock",
];

/** alle hypothesen uit alle inzetten plus veelvoorkomende differentiaaldiagnosen: zo verraden de suggesties niets */
export const ALLE_HYPOTHESEN: string[] = [...new Set([...INZETTEN.flatMap((i) => i.pat.hypothesen.map((h) => h.tekst)), ...TOESTANDSBEELDEN, ...EXTRA_HYPOTHESEN])].sort((a, b) =>
  a.localeCompare(b, "nl"),
);

const ALIAS: Record<string, string[]> = {
  acs: ["coronair"],
  stemi: ["coronair"],
  nstemi: ["coronair"],
  hartinfarct: ["coronair"],
  infarct: ["coronair", "beroerte"],
  cva: ["beroerte"],
  tia: ["beroerte"],
  le: ["longembolie"],
  svt: ["ritmestoornis"],
  hpp: ["post partum"],
  dka: ["keto-acidose"],
  hypo: ["hypoglykemie"],
  pneu: ["pneumo"],
  shock: ["shock", "verbloeding", "bloeding"],
  epilepsie: ["insult"],
  pseudokroep: ["laryngitis"],
  allergie: ["anafylaxie"],
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** suggesties bij getypte tekst: eerst woorden die ermee beginnen, dan tekst die het bevat, dan afkortingen */
export function hypotheseSuggesties(q: string, max = 6): string[] {
  const n = norm(q);
  if (!n) return [];
  const score = (t: string) => {
    const x = norm(t);
    if (x.startsWith(n)) return 0;
    if (x.split(" ").some((w) => w.startsWith(n))) return 1;
    if (x.includes(n)) return 2;
    if ((ZOEKTERMEN[t] ?? []).some((z) => norm(z).includes(n))) return 2;
    if ((ALIAS[n] ?? []).some((a) => x.includes(a))) return 3;
    return 9;
  };
  return ALLE_HYPOTHESEN.map((t) => ({ t, s: score(t) }))
    .filter((x) => x.s < 9)
    .sort((a, b) => a.s - b.s || a.t.length - b.t.length)
    .slice(0, max)
    .map((x) => x.t);
}

const STOP = new Set(["acuut", "toestand", "exacerbatie", "inwendige", "hypovolemische", "bijvoorbeeld"]);
const woorden = (s: string) => norm(s).split(" ").filter((w) => w.length >= 8 && !STOP.has(w));

const zonderHaakjes = (s: string) => norm(s.replace(/\([^)]*\)/g, " "));
const BEKEND = new Set(ALLE_HYPOTHESEN.map(norm));

/**
 * welke hypothese van deze inzet bedoel je met deze tekst? (index, of -1)
 * - exact dezelfde tekst (eventueel zonder toelichting tussen haakjes) telt altijd, net als een zoekterm ervan;
 * - een toestandsbeeld dat in deze inzet hetzelfde bedoelt (ook) telt als die hypothese;
 * - koos je een bestaande suggestie, dan alleen die: "Intoxicatie" wordt geen "Opiaatintoxicatie";
 * - vrij getypte tekst mag losser matchen, maar alleen als er precies één kandidaat is,
 *   of als de overkoepelende term (algemeen) ertussen zit, zodat we bij twijfel nooit stilletjes de passende hypothese kiezen (dat verraadt het antwoord).
 */
export function matchHypothese(inzet: Inzet, tekst: string): number {
  const n = norm(tekst);
  if (!n) return -1;
  const hyps = inzet.pat.hypothesen.map((h, i) => ({ i, x: norm(h.tekst), kort: zonderHaakjes(h.tekst) }));
  const exact = hyps.find((h) => h.x === n) ?? hyps.find((h) => h.kort === n || h.kort === zonderHaakjes(tekst));
  if (exact) return exact.i;
  const zelfde = inzet.pat.hypothesen.findIndex((h) => [...(h.ook ?? []), ...(ZOEKTERMEN[h.tekst] ?? [])].some((z) => norm(z) === n));
  if (zelfde >= 0) return zelfde;
  if (BEKEND.has(n)) return -1;
  const kandidaten = hyps.filter(({ x }) => x.includes(n) || n.includes(x) || woorden(x).some((w) => woorden(n).includes(w)));
  if (kandidaten.length === 1) return kandidaten[0].i;
  return kandidaten.find(({ i }) => inzet.pat.hypothesen[i].algemeen)?.i ?? -1;
}

/**
 * protocol voor de hintknop bij een vraag, of null zolang je het protocol nog zelf moet kiezen.
 * Hoort de vraag bij een andere pagina (bijv. medicatie), dan is de hint het hoofdprotocol van de inzet.
 */
export function hintPagina(inzet: Inzet, idx: number): string | null {
  if (inzet.vragen.slice(idx).some((v) => v.tussenstap)) return null;
  const { pagina } = inzet.vragen[idx];
  return pagina.startsWith("protocollen/") ? pagina : (inzet.protocollen.find((p) => p.startsWith("protocollen/")) ?? null);
}

export type Zijde = "houding" | "ademarbeid" | "huid";
export const ZIJDEN: { id: Zijde; label: string; sub: string }[] = [
  { id: "houding", label: "Appearance", sub: "houding en indruk" },
  { id: "ademarbeid", label: "Work of breathing", sub: "ademarbeid" },
  { id: "huid", label: "Circulation to skin", sub: "huidskleur" },
];

/* ---------- samenvatting van de bevindingen tot dusver ---------- */

/** kerngetallen uit de primary survey en het gedane aanvullend onderzoek, voor een compacte samenvatting */
export function vitaleWaarden(inzet: Inzet, onderzoek: string[]): { label: string; waarde: string }[] {
  const t = LETTERS.map((l) => inzet.abcde[l]).join(" ");
  const uit: { label: string; waarde: string }[] = [];
  const zoek = (label: string, re: RegExp, fmt: (m: RegExpMatchArray) => string = (m) => m[1]) => {
    const m = t.match(re);
    if (m) uit.push({ label, waarde: fmt(m) });
  };
  zoek("AF", /\bAF (\d+)\/min/, (m) => `${m[1]}/min`);
  zoek("SpO2", /SpO2\D{0,60}?(\d+)%/, (m) => `${m[1]}%`);
  zoek("Pols", /\bPols (\d+)\/min(,? (ir)?regulair)?/i, (m) => `${m[1]}/min${m[3] ? " irr." : ""}`);
  zoek("RR", /\bRR (\d+\/\d+)/);
  zoek("CRT", /\bCRT (\d+) s/, (m) => `${m[1]} s`);
  zoek("EMV", /\bEMV (\d+)(?: \((E\dM\dV\d)\))?/, (m) => m[1] + (m[2] ? ` (${m[2]})` : ""));
  const meting = (id: string, label: string, re: RegExp) => {
    const r = onderzoek.includes(id) ? inzet.onderzoek[id]?.uitkomst : undefined;
    const m = r?.match(re);
    if (m) uit.push({ label, waarde: m[0] });
  };
  meting("glucose", "Glucose", /\d+(,\d+)? mmol\/l/);
  meting("temp", "Temp", /\d+(,\d+)? °C/);
  return uit;
}
