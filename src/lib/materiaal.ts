import profielenBestand from "../../content/rav-profielen.json";

/**
 * "Wat neem je mee?" is functioneel: je kiest welk materiaal (welke functie) je bij de patiënt nodig hebt,
 * niet welke tas of koffer. Zo werkt elke inzet voor elke RAV, ook al is iedere koffer anders ingedeeld.
 *
 * Casussen (content/inzetten/*.json) verwijzen alleen naar deze functie-id's in pat.materiaal.
 * Een RAV-profiel (content/rav-profielen.json) is optioneel: het vertaalt de eigen tassen van een RAV naar deze functies.
 */
export type Functie = { id: string; label: string; emoji: string; /** staat bij elke inzet al aan */ standaard?: boolean };

export const FUNCTIES: Functie[] = [
  { id: "basis", label: "Basisuitrusting: luchtweg, beademingsballon, medicatie, infuus, glucosemeter", emoji: "🧰", standaard: true },
  { id: "monitor", label: "Monitoring en defibrillatie", emoji: "📈" },
  { id: "o2", label: "Zuurstoftoediening", emoji: "🫁" },
  { id: "afzuig", label: "Uitzuigen", emoji: "🌀" },
  { id: "vernevel", label: "Vernevelen", emoji: "💨" },
  { id: "cpap", label: "CPAP / non-invasieve beademing", emoji: "😷" },
  { id: "perfusor", label: "Continue medicatietoediening (spuitpomp)", emoji: "💉" },
  { id: "poct", label: "Point-of-care-lab (bijv. troponine)", emoji: "🧪" },
  { id: "kind", label: "Kindermaterialen (kleine maten, kinderdoseringen)", emoji: "🧸" },
  { id: "bevalling", label: "Bevalling en opvang pasgeborene", emoji: "👶" },
  { id: "wond", label: "Bloedingscontrole en wondzorg (drukverband, tourniquet, brandwonden)", emoji: "🩹" },
  { id: "bekken", label: "Bekkenstabilisatie", emoji: "🦴" },
  { id: "spalk", label: "Spalken van ledematen", emoji: "🦵" },
  { id: "schep", label: "Verplaatsen zonder te draaien (schepbrancard)", emoji: "🥄" },
  { id: "wervelkolom", label: "Wervelkolomimmobilisatie (vacuümmatras)", emoji: "🛏️" },
  { id: "brancard", label: "Vervoer naar de wagen (brancard, draagstoel)", emoji: "🛒" },
  { id: "warmte", label: "Warmtebehoud en isolatie", emoji: "🧣" },
];
export const FUNCTIE_LABEL: Record<string, string> = Object.fromEntries(FUNCTIES.map((f) => [f.id, f.label]));
export const STANDAARD_FUNCTIES = FUNCTIES.filter((f) => f.standaard).map((f) => f.id);

/** oude, tasgebonden id's (tot december 2026) naar functies; voor nog lopende inzetten in localStorage */
const OUDE_ID: Record<string, string> = { tas: "basis", troponine: "poct", verlos: "bevalling", trauma: "wond", spalken: "spalk", vacuum: "wervelkolom", isolatie: "warmte" };

/* ---------- optionele RAV-profielen ---------- */

export type RavTas = { id: string; naam: string; emoji?: string; /** functie-id's die deze tas dekt */ functies: string[]; /** staat bij elke inzet al aan */ standaard?: boolean };
export type RavProfiel = { id: string; naam: string; /** fictief voorbeeld, geen echte RAV */ voorbeeld?: boolean; tassen: RavTas[] };

export const RAV_PROFIELEN: RavProfiel[] = (profielenBestand as { profielen: RavProfiel[] }).profielen;
export const ravProfiel = (id: string | null | undefined) => RAV_PROFIELEN.find((p) => p.id === id) ?? null;

/** één keuze in de stap "wat neem je mee": een functie, of (met RAV-profiel) een tas die een of meer functies dekt */
export type MateriaalKeuze = { id: string; label: string; emoji: string; functies: string[]; standaard?: boolean };

const tasId = (id: string) => `tas:${id}`;

/** de keuzes die je ziet: zonder profiel alle functies; met profiel de tassen plus losse functies die in geen tas zitten */
export function materiaalKeuzes(profiel: RavProfiel | null): MateriaalKeuze[] {
  const losse = (skip: Set<string>) =>
    FUNCTIES.filter((f) => !skip.has(f.id)).map((f) => ({ id: f.id, label: f.label, emoji: f.emoji, functies: [f.id], standaard: f.standaard }));
  if (!profiel) return losse(new Set());
  const tassen = profiel.tassen.map((t) => ({ id: tasId(t.id), label: t.naam, emoji: t.emoji ?? "🎒", functies: t.functies, standaard: t.standaard }));
  return [...tassen, ...losse(new Set(profiel.tassen.flatMap((t) => t.functies)))];
}

export const standaardKeuze = (profiel: RavProfiel | null) => materiaalKeuzes(profiel).filter((k) => k.standaard).map((k) => k.id);

/** welke functies je bij je hebt met deze keuzes */
export function functiesVan(keuze: string[], profiel: RavProfiel | null): string[] {
  const alle = materiaalKeuzes(profiel);
  return [...new Set(keuze.flatMap((id) => alle.find((k) => k.id === id)?.functies ?? []))];
}

/** keuze uit een bewaarde, lopende inzet: oude id's omzetten en onbekende weglaten */
export function herstelKeuze(keuze: string[], profiel: RavProfiel | null): string[] {
  const geldig = new Set(materiaalKeuzes(profiel).map((k) => k.id));
  return [...new Set(keuze.map((id) => OUDE_ID[id] ?? id))].filter((id) => geldig.has(id));
}

/** label van een functie, met de tas waar die bij dit profiel in zit: "Kindertas voor kindermaterialen (…)" */
export function functieLabel(id: string, profiel: RavProfiel | null): string {
  const label = FUNCTIE_LABEL[id] ?? id;
  const tassen = profiel?.tassen.filter((t) => t.functies.includes(id)).map((t) => t.naam) ?? [];
  return tassen.length ? `${tassen.join(" of ")} voor ${label.charAt(0).toLowerCase()}${label.slice(1)}` : label;
}

export const keuzeLabel = (id: string, profiel: RavProfiel | null) => materiaalKeuzes(profiel).find((k) => k.id === id)?.label ?? FUNCTIE_LABEL[id] ?? id;

const PROFIEL_KEY = "rav-profiel";
export function leesProfielKeuze(): string | null {
  try {
    const id = localStorage.getItem(PROFIEL_KEY);
    return ravProfiel(id) ? id : null;
  } catch {
    return null;
  }
}
export function bewaarProfielKeuze(id: string | null) {
  try {
    if (id) localStorage.setItem(PROFIEL_KEY, id);
    else localStorage.removeItem(PROFIEL_KEY);
  } catch {
    /* opslag geblokkeerd */
  }
}
