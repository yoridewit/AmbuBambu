import type { CardState } from "./types";

export type Rating = 0 | 1 | 2 | 3; // opnieuw, moeilijk, goed, makkelijk

const DAY = 24 * 60 * 60 * 1000;

/** Vereenvoudigde SM-2: kaarten die je goed kent komen steeds later terug. */
export function schedule(prev: CardState | undefined, rating: Rating, now = Date.now()): CardState {
  const s: CardState = prev ? { ...prev } : { e: 2.5, i: 0, d: now, r: 0, l: 0 };
  s.r += 1;
  if (rating === 0) {
    s.l += 1;
    s.e = Math.max(1.3, s.e - 0.2);
    s.i = 0;
    s.d = now + 60 * 1000; // over een minuut, nog in deze sessie
    return s;
  }
  if (rating === 1) s.e = Math.max(1.3, s.e - 0.15);
  if (rating === 3) s.e = s.e + 0.15;
  let next: number;
  if (s.i < 1) next = rating === 1 ? 0.5 : rating === 2 ? 1 : 3;
  else next = s.i * (rating === 1 ? 1.2 : rating === 2 ? s.e : s.e * 1.3);
  s.i = Math.round(next * 10) / 10;
  s.d = now + s.i * DAY;
  return s;
}

/** Hoe goed ken je een kaart, 0..1 */
export function strength(s: CardState | undefined): number {
  if (!s || s.r === 0) return 0;
  if (s.i < 1) return 0.2;
  if (s.i < 3) return 0.45;
  if (s.i < 7) return 0.65;
  if (s.i < 21) return 0.85;
  return 1;
}

export function isDue(s: CardState | undefined, now = Date.now()) {
  return !!s && s.d <= now;
}

export function previewInterval(prev: CardState | undefined, rating: Rating): string {
  const n = schedule(prev, rating, 0);
  if (rating === 0) return "<1 min";
  if (n.i < 1) return "12 u";
  const d = Math.round(n.i);
  return d === 1 ? "1 dag" : d < 30 ? `${d} dgn` : `${Math.round(d / 30)} mnd`;
}
