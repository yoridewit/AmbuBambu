import { CARDS } from "./data";
import { strength } from "./srs";
import type { Progress } from "./types";

export type Mastery = { pct: number; seen: number; total: number };

const cardsByPage = new Map<string, string[]>();
const cardsByThema = new Map<string, string[]>();
for (const c of CARDS) {
  if (!cardsByPage.has(c.pageId)) cardsByPage.set(c.pageId, []);
  cardsByPage.get(c.pageId)!.push(c.id);
  const t = c.thema ?? "overig";
  if (!cardsByThema.has(t)) cardsByThema.set(t, []);
  cardsByThema.get(t)!.push(c.id);
}

function fromCards(ids: string[], p: Progress): Mastery {
  if (!ids.length) return { pct: 0, seen: 0, total: 0 };
  let sum = 0;
  let seen = 0;
  for (const id of ids) {
    const s = p.cards[id];
    const mc = p.mc?.[id] ?? 0;
    if (s || mc) seen++;
    sum += s ? strength(s) : mc * 0.1;
  }
  return { pct: sum / ids.length, seen, total: ids.length };
}

/** Beheersing van één pagina: 75% kaarten, 25% quizscore (als er quizdata is). */
export function pageMastery(pageId: string, p: Progress): Mastery {
  const m = fromCards(cardsByPage.get(pageId) ?? [], p);
  const q = p.quiz[pageId];
  if (q && q[1] > 0) {
    const acc = q[0] / q[1];
    const conf = Math.min(1, q[1] / 5);
    const quizPart = acc * conf;
    m.pct = m.total ? m.pct * 0.75 + quizPart * 0.25 : quizPart;
  }
  return m;
}

export function themaMastery(thema: string, p: Progress): Mastery {
  return fromCards(cardsByThema.get(thema) ?? [], p);
}

export function totalMastery(p: Progress): Mastery {
  return fromCards(CARDS.map((c) => c.id), p);
}

export function masteryColor(pct: number) {
  if (pct >= 0.8) return "#16a34a";
  if (pct >= 0.5) return "#84cc16";
  if (pct >= 0.25) return "#f59e0b";
  if (pct > 0) return "#ef4444";
  return "#cbd5e1";
}
