import { DOSES } from "./data";
import type { DoseLine } from "./types";

const num = (s: string) => parseFloat(s.replace(",", "."));
const DOSE_RE = /(maximaal\s+)?(\d+(?:,\d+)?)(?:\s*-\s*(\d+(?:,\d+)?))?\s*(mg|ml|IE|g|microgram)\s*\/\s*kg/i;

export type RekenOpgave = {
  dose: DoseLine;
  gewicht: number;
  eenheid: string;
  perKg: [number, number];
  alleenMax: boolean;
  cap: number | null;
  min: number | null;
  /** juiste antwoord (ondergrens, bovengrens) na plafond */
  antwoord: [number, number];
  uitleg: string;
};

export const REKEN_DOSES = DOSES.filter((d) => DOSE_RE.test(d.line));

function fmt(n: number) {
  return (Math.round(n * 1000) / 1000).toString().replace(".", ",");
}

export function maakOpgave(): RekenOpgave {
  const dose = REKEN_DOSES[Math.floor(Math.random() * REKEN_DOSES.length)];
  const m = dose.line.match(DOSE_RE)!;
  const eenheid = m[4];
  const lo = num(m[2]);
  const hi = m[3] ? num(m[3]) : lo;
  const alleenMax = !!m[1];
  const rest = [dose.line.replace(m[0], ""), ...dose.notes].join(" ");
  const capM = rest.match(new RegExp(`maximaal\\s+(\\d+(?:,\\d+)?)\\s*${eenheid}(?!\\s*\\/)`, "i"));
  const minM = rest.match(new RegExp(`minimaal\\s+(\\d+(?:,\\d+)?)`, "i"));
  const cap = capM ? num(capM[1]) : null;
  const min = minM ? num(minM[1]) : null;

  const g = dose.group;
  const gewicht =
    g === "pasgeborene" || g === "natte pasgeborene"
      ? Math.round((1.5 + Math.random() * 3) * 10) / 10
      : g === "kind"
        ? [4, 6, 8, 10, 12, 14, 15, 16, 18, 20, 22, 25, 28, 30, 35, 40][Math.floor(Math.random() * 16)]
        : [55, 60, 65, 70, 75, 80, 85, 90, 100, 110][Math.floor(Math.random() * 10)];

  let a = lo * gewicht;
  let b = hi * gewicht;
  const stappen = [`${fmt(lo)}${hi !== lo ? ` - ${fmt(hi)}` : ""} ${eenheid}/kg × ${fmt(gewicht)} kg = ${fmt(a)}${hi !== lo ? ` - ${fmt(b)}` : ""} ${eenheid}`];
  if (alleenMax) a = 0;
  if (min !== null && a < min) {
    stappen.push(`minimaal ${fmt(min)} ${eenheid} per gift`);
    a = Math.max(a, min);
    b = Math.max(b, min);
  }
  if (cap !== null && b > cap) {
    stappen.push(`maar maximaal ${fmt(cap)} ${eenheid}, dus ${fmt(cap)} ${eenheid}`);
    b = cap;
    a = Math.min(a, cap);
  }
  return { dose, gewicht, eenheid, perKg: [lo, hi], alleenMax, cap, min, antwoord: [a, b], uitleg: stappen.join("; ") };
}

export function controleer(o: RekenOpgave, input: string): boolean {
  const v = num(input.trim());
  if (!isFinite(v) || v <= 0) return false;
  const [a, b] = o.antwoord;
  const tol = Math.max(0.02 * b, 0.0005);
  return v >= a - tol && v <= b + tol;
}

export { fmt };
