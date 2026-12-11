import { CARDS, INDEX, THEMAS, ZIEKTESCRIPTS } from "./data";
import type { Card, PageIndex, Progress } from "./types";

export const STAPEL = 10;

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const plat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const firstLine = (s: string) => s.split("\n").filter(Boolean)[0] ?? "";
/** tweede alinea van de voorkant (bijv. de kop van een ziektescript-sectie) */
const kop = (c: Card) => (c.front.split("\n\n")[1] ?? "").trim();
const medVan = (c: Card) => c.front.match(/\*\*([^*]+)\*\*\??\s*$/m)?.[1] ?? c.front.match(/Dosering \*\*([^*]+)\*\*/)?.[1] ?? "";

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Verander alle doses (getal vlak voor een eenheid) met dezelfde factor. */
function verander(tekst: string, factor: number): string | null {
  let veranderd = false;
  const out = tekst.replace(/(\d+(?:,\d+)?)(\s*(?:mg|ml|IE|g|microgram|joule)\b)/g, (_, n: string, u: string) => {
    const v = Math.round(parseFloat(n.replace(",", ".")) * factor * 1000) / 1000;
    veranderd = true;
    return String(v).replace(".", ",") + u;
  });
  return veranderd && out !== tekst ? out : null;
}

const ZS_WOORDEN = [...new Set(ZIEKTESCRIPTS.flatMap((z) => z.title.split(/[^A-Za-zÀ-ÿ]+/).filter((w) => w.length >= 6)))];
/** Bij ziektescripts de naam van het ziektebeeld verbergen, zodat het antwoord niet wordt weggegeven. */
export function maskeer(card: Card, tekst: string): string {
  if (card.type !== "ziektescript") return tekst;
  let t = tekst;
  for (const w of ZS_WOORDEN) t = t.replace(new RegExp(`[\\p{L}]*${w}[\\p{L}]*`, "giu"), "…");
  return t;
}

/** Kies 3 afleiders die op het juiste antwoord lijken (zelfde soort kaart). */
export function afleiders(card: Card): string[] {
  const juist = norm(card.back);
  const zelfdeType = CARDS.filter((c) => c.type === card.type && c.id !== card.id && norm(c.back) !== juist);
  let lagen: Card[][];
  switch (card.type) {
    case "dosering": {
      const med = medVan(card);
      // eerst: dezelfde kaart met een verkeerde dosis (x2 / x0,5), dan andere doseringen van hetzelfde medicijn
      const varianten = [2, 0.5, 3]
        .map((f) => verander(card.back, f))
        .filter((t): t is string => !!t)
        .map((back) => ({ ...card, id: card.id + back, back }));
      lagen = [varianten.slice(0, 2), zelfdeType.filter((c) => medVan(c) === med), varianten, zelfdeType.filter((c) => c.pageId === card.pageId), zelfdeType];
      break;
    }
    case "medicijn": {
      const vraag = firstLine(card.front).replace(/\*\*[^*]+\*\*/, "");
      lagen = [zelfdeType.filter((c) => firstLine(c.front).replace(/\*\*[^*]+\*\*/, "") === vraag), zelfdeType];
      break;
    }
    case "ziektescript":
    case "redeneerhulp":
    case "verrichting":
      lagen = [zelfdeType.filter((c) => kop(c) === kop(card)), zelfdeType.filter((c) => c.pageId === card.pageId), zelfdeType];
      break;
    default:
      lagen = [zelfdeType.filter((c) => c.thema === card.thema), zelfdeType];
  }
  // afleiders die (deels) hetzelfde zeggen als het juiste antwoord zijn dubbelzinnig: weg ermee
  const regels = (t: string) => t.split("\n").map((r) => plat(r.replace(/^[-*>\s]+/, ""))).filter((r) => r.length > 2);
  const juisteRegels = new Set(regels(card.back));
  const overlapt = (t: string) => regels(t).some((r) => juisteRegels.has(r)) || plat(t) === plat(card.back) || plat(card.front).includes(plat(t));
  lagen = lagen.map((l) => l.filter((c) => c.id.startsWith(card.id) || !overlapt(c.back)));
  // liefst afleiders van vergelijkbare lengte
  const len = juist.length;
  const gekozen: string[] = [];
  for (const laag of lagen) {
    const kandidaten = shuffle(laag)
      .map((c) => c.back.trim())
      .filter((b) => !gekozen.includes(b) && norm(b) !== juist)
      .sort((a, b) => Math.abs(a.length - len) - Math.abs(b.length - len))
      .slice(0, 6);
    for (const k of shuffle(kandidaten)) {
      if (gekozen.length >= 3) break;
      if (!gekozen.some((g) => norm(g) === norm(k))) gekozen.push(k);
    }
    if (gekozen.length >= 3) break;
  }
  return gekozen;
}

export type LeerStatus = "nieuw" | "gelezen" | "bezig" | "klaar";

export function cardsVoor(pageId: string) {
  return CARDS.filter((c) => c.pageId === pageId);
}

/** Kaarten die nog in de leerfase zitten (nog niet in de herhaling). */
export function teLeren(pageId: string, p: Progress) {
  return cardsVoor(pageId).filter((c) => !p.cards[c.id]);
}

export function status(pageId: string, p: Progress): { status: LeerStatus; geleerd: number; totaal: number } {
  const all = cardsVoor(pageId);
  const geleerd = all.filter((c) => p.cards[c.id]).length;
  const totaal = all.length;
  if (totaal && geleerd === totaal) return { status: "klaar", geleerd, totaal };
  if (geleerd > 0 || all.some((c) => p.mc?.[c.id])) return { status: "bezig", geleerd, totaal };
  if (p.gelezen?.[pageId]) return { status: "gelezen", geleerd, totaal };
  return { status: "nieuw", geleerd, totaal };
}

export type Groep = { key: string; label: string; kleur: string; paginas: PageIndex[] };

const metKaarten = new Set(CARDS.map((c) => c.pageId));

/** Volgorde van het leerpad: eerst ABCDE, dan thema's; daarna medicatie, redeneerhulpen, ziektescripts, verrichtingen. */
export function groepen(): Groep[] {
  const out: Groep[] = [];
  for (const t of THEMAS) {
    const paginas = INDEX.filter((p) => p.cat === "protocollen" && p.thema === t.key && metKaarten.has(p.id)).sort((a, b) => a.nr - b.nr);
    if (paginas.length) out.push({ key: t.key, label: t.label, kleur: t.kleur, paginas });
  }
  const extra: [string, string, string][] = [
    ["medicatie", "Medicatie", "#16a34a"],
    ["redeneerhulpen", "Redeneerhulpen", "#eab308"],
    ["ziektescripts", "Ziektescripts", "#0891b2"],
    ["verrichtingen", "Verrichtingen", "#475569"],
  ];
  for (const [cat, label, kleur] of extra) {
    const paginas = INDEX.filter((p) => p.cat === cat && metKaarten.has(p.id)).sort((a, b) => a.nr - b.nr);
    if (paginas.length) out.push({ key: cat, label, kleur, paginas });
  }
  return out;
}

/** Eerstvolgende pagina in het leerpad die nog niet klaar is. */
export function volgende(p: Progress): PageIndex | null {
  for (const g of groepen()) for (const pg of g.paginas) if (status(pg.id, p).status !== "klaar") return pg;
  return null;
}
