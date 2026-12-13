import { CARDS, PROTOCOLS } from "./data";
import { strength } from "./srs";
import type { Progress } from "./types";

export type Mastery = { pct: number; seen: number; total: number };

const cardsByPage = new Map<string, string[]>();
for (const c of CARDS) {
  if (!cardsByPage.has(c.pageId)) cardsByPage.set(c.pageId, []);
  cardsByPage.get(c.pageId)!.push(c.id);
}

/** oude flashcardvoortgang, zodat eerder werk blijft meetellen */
function kaartenPct(pageId: string, p: Progress) {
  const ids = cardsByPage.get(pageId) ?? [];
  if (!ids.length) return 0;
  let sum = 0;
  for (const id of ids) {
    const s = p.cards[id];
    sum += s ? strength(s) : (p.mc?.[id] ?? 0) * 0.1;
  }
  return sum / ids.length;
}

/** vragen die nodig zijn voor volledige zekerheid over een pagina */
export const VRAGEN_DOEL = 5;

/**
 * Beheersing van één pagina. Gebaseerd op de vragen uit inzetten en quiz (goed/totaal),
 * gewogen naar hoeveel je er beantwoordde. Eerdere flashcardvoortgang telt mee als die hoger is.
 */
export function pageMastery(pageId: string, p: Progress): Mastery {
  const [goed, totaal] = p.quiz[pageId] ?? [0, 0];
  const vragen = totaal ? (goed / totaal) * Math.min(1, totaal / VRAGEN_DOEL) : 0;
  return { pct: Math.max(vragen, kaartenPct(pageId, p)), seen: totaal, total: VRAGEN_DOEL };
}

function gemiddelde(ids: string[], p: Progress): Mastery {
  if (!ids.length) return { pct: 0, seen: 0, total: 0 };
  let sum = 0;
  let seen = 0;
  for (const id of ids) {
    const m = pageMastery(id, p);
    sum += m.pct;
    if (m.pct > 0 || m.seen > 0) seen++;
  }
  return { pct: sum / ids.length, seen, total: ids.length };
}

/** gemiddelde over de protocollen van een thema; seen/total = aantal protocollen */
export function themaMastery(thema: string, p: Progress): Mastery {
  return gemiddelde(PROTOCOLS.filter((x) => x.thema === thema).map((x) => x.id), p);
}

export function totalMastery(p: Progress): Mastery {
  return gemiddelde(PROTOCOLS.map((x) => x.id), p);
}

export function masteryColor(pct: number) {
  if (pct >= 0.8) return "#16a34a";
  if (pct >= 0.5) return "#84cc16";
  if (pct >= 0.25) return "#f59e0b";
  if (pct > 0) return "#ef4444";
  return "#cbd5e1";
}
