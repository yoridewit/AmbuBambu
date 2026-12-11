import { CARDS, DOSES, ZIEKTESCRIPTS, PAGE } from "./data";
import type { QuizVraag } from "./types";
import eigenQuiz from "../../content/quiz.json";

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
function pick<T>(a: T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}
function uniq(a: string[]) {
  return [...new Set(a)];
}
function build(id: string, vraag: string, juist: string, fout: string[], uitleg: string, pagina?: string): QuizVraag | null {
  const f = shuffle(uniq(fout.filter((x) => x && x !== juist))).slice(0, 3);
  if (f.length < 2) return null;
  const opties = shuffle([juist, ...f]);
  return { id, vraag, opties, juist: opties.indexOf(juist), uitleg, pagina };
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const plat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const route = (l: string) => (l.split(":")[0] ?? "").trim();
/** basisnaam van een medicijn: "midazolam intranasaal / i.m." -> "midazolam" */
const basisMed = (m: string) => m.replace(/\s+(intranasaal|i\.m\.|i\.v\.).*$/i, "").replace(/\s*\d+\s*%$/, (x) => x).trim();
const ALLE_MEDS = uniq(DOSES.map((d) => basisMed(d.med)));
const UNIT = "(mg|ml|IE|g|microgram|mcg|joule)";

/** Afleider maken door alleen de dosis (getal vlak voor de eenheid) te halveren of te verdubbelen. */
function verander(line: string, factor: number): string | null {
  const re = new RegExp(`(\\d+(?:,\\d+)?)(\\s*${UNIT}\\b)`, "i");
  const m = line.match(re);
  if (!m) return null;
  const v = parseFloat(m[1].replace(",", "."));
  const nv = Math.round(v * factor * 1000) / 1000;
  if (!isFinite(nv) || nv <= 0) return null;
  return line.replace(re, `${String(nv).replace(".", ",")}$2`);
}

/** Doseringsvraag: welke dosering hoort bij deze situatie? */
function doseVraag(filter?: (pageId: string) => boolean): QuizVraag | null {
  const pool = DOSES.filter((d) => /:/.test(d.line) && (!filter || filter(d.pageId)));
  if (!pool.length) return null;
  const d = pick(pool);
  const juist = norm(d.line);
  const sameBlock = new Set(DOSES.filter((x) => x.pageId === d.pageId && x.med === d.med && x.context === d.context && x.group === d.group).map((x) => norm(x.line)));
  // regels die elders bij precies dit medicijn en deze groep óók juist kunnen zijn, niet als afleider gebruiken
  const zelfdeMed = DOSES.filter((x) => basisMed(x.med) === basisMed(d.med) && !sameBlock.has(norm(x.line)) && route(x.line) === route(d.line)).map((x) => norm(x.line));
  const andereRoute = DOSES.filter((x) => basisMed(x.med) === basisMed(d.med) && !sameBlock.has(norm(x.line)) && route(x.line) !== route(d.line)).map((x) => norm(x.line));
  const gemaakt = [verander(juist, 2), verander(juist, 0.5)].filter(Boolean) as string[];
  // geen afleiders met exact dezelfde dosis/route als het juiste antwoord (dan zijn ze eigenlijk ook goed)
  const kern = (l: string) => plat(`${route(l)} ${l.match(new RegExp(`[\\d,]+(\\s*-\\s*[\\d,]+)?\\s*${UNIT}(\\s*/\\s*kg)?`, "i"))?.[0] ?? l}`);
  const juisteKernen = new Set([...sameBlock].map(kern));
  const fout = [...shuffle(zelfdeMed).slice(0, 3), ...shuffle(gemaakt).slice(0, 2), ...shuffle(andereRoute).slice(0, 1)].filter(
    (x) => !sameBlock.has(x) && !juisteKernen.has(kern(x)),
  );
  const ctx = d.context ? ` › ${d.context}` : "";
  return build(
    `dose-${d.pageId}-${d.med}-${juist}`,
    `**${d.protocol}**${ctx}${d.variant === "regionaal" ? " _(regionaal)_" : ""}\n\nWelke dosering **${d.med}** is juist${d.group ? ` bij een **${d.group}**` : ""}?`,
    juist,
    fout,
    [d.notes.join(" "), `Juist: ${juist}`].filter(Boolean).join("\n\n"),
    d.pageId,
  );
}

/** Welk medicijn geef je in deze situatie? (alleen als de vraag het antwoord niet al verraadt) */
function medVraag(filter?: (pageId: string) => boolean): QuizVraag | null {
  const pool = DOSES.filter((d) => {
    if (d.med === "zuurstof" || (filter && !filter(d.pageId))) return false;
    const tekst = plat(`${d.protocol} ${d.context}`);
    return !ALLE_MEDS.some((m) => tekst.includes(plat(m)));
  });
  if (!pool.length) return null;
  const d = pick(pool);
  const inProtocol = new Set(DOSES.filter((x) => x.pageId === d.pageId).map((x) => basisMed(x.med)));
  const inContext = uniq(DOSES.filter((x) => x.pageId === d.pageId && x.context === d.context).map((x) => basisMed(x.med)));
  const fout = ALLE_MEDS.filter((m) => !inProtocol.has(m) && m !== "zuurstof");
  return build(
    `med-${d.pageId}-${d.context}-${d.med}`,
    `**${d.protocol}**${d.context ? ` › ${d.context}` : ""}${d.group ? ` (${d.group})` : ""}\n\nWelk van deze medicijnen geef je hier volgens het protocol?`,
    basisMed(d.med),
    fout,
    `In deze situatie noemt het protocol: **${inContext.join(", ")}**.`,
    d.pageId,
  );
}

/** Ziektescript herkennen aan de klinische presentatie. */
function ziekteVraag(): QuizVraag | null {
  const pool = ZIEKTESCRIPTS.filter((z) => Object.keys(z.secties).some((k) => /klinische presentatie/i.test(k)));
  if (pool.length < 4) return null;
  const z = pick(pool);
  const key = Object.keys(z.secties).find((k) => /klinische presentatie/i.test(k))!;
  const tijd = Object.keys(z.secties).find((k) => /tijdsaspect/i.test(k));
  const txt = z.secties[key] + (tijd ? `\n\n_Tijdsaspect:_ ${z.secties[tijd]}` : "");
  // naam (of een kernwoord ervan) mag niet in de beschrijving staan
  const woorden = plat(z.title).split(" ").filter((w) => w.length >= 5);
  if (woorden.some((w) => plat(txt).includes(w)) || txt.length < 40 || /\?/.test(z.secties[key].split("\n")[0])) return null;
  return build(
    `zs-${z.id}`,
    `🧠 Welk ziektebeeld past het best bij deze presentatie?\n\n> ${txt.replace(/\n/g, "\n> ")}`,
    z.title,
    pool.filter((x) => x.id !== z.id).map((x) => x.title),
    `Dit is het ziektescript **${z.title}**. Vergelijk de mechanismen en het tijdsaspect met de afleiders.`,
    z.id,
  );
}

/** Medicijn herkennen aan eigenschappen / contra-indicaties. */
function medKennisVraag(): QuizVraag | null {
  const pool = CARDS.filter((c) => c.type === "medicijn" && /(eigenschappen|contra-indicatie)/.test(c.front));
  if (pool.length < 4) return null;
  const c = pick(pool);
  const naam = PAGE[c.pageId]?.title ?? "";
  const wat = /contra/.test(c.front) ? "contra-indicatie(s)" : "eigenschappen";
  return build(
    `mk-${c.id}`,
    `💊 Bij welk medicijn horen deze ${wat}?\n\n${c.back}`,
    naam,
    uniq(pool.map((x) => PAGE[x.pageId]?.title ?? "")).filter((n) => n !== naam),
    `Dit zijn de ${wat} van **${naam}**.`,
    c.pageId,
  );
}

/** Vangnet: antwoord mag niet in de vraag staan, opties moeten verschillen. */
function bruikbaar(v: QuizVraag): boolean {
  const opts = v.opties.map(plat);
  if (new Set(opts).size !== opts.length) return false;
  const j = opts[v.juist];
  if (EIGEN_VRAGEN.some((e) => e.id === v.id)) return true;
  return !(j.length > 3 && plat(v.vraag).includes(j));
}

export const EIGEN_VRAGEN = (eigenQuiz as unknown as { vragen: QuizVraag[] }).vragen;

export type QuizSoort = "mix" | "dosering" | "medicijn" | "ziektescript" | "eigen";

export function nieuweVraag(soort: QuizSoort, pageFilter?: (pageId: string) => boolean): QuizVraag | null {
  const eigen = EIGEN_VRAGEN.filter((v) => !pageFilter || (v.pagina && pageFilter(v.pagina)));
  const gens: (() => QuizVraag | null)[] =
    soort === "dosering"
      ? [() => doseVraag(pageFilter)]
      : soort === "medicijn"
        ? [() => medVraag(pageFilter), medKennisVraag]
        : soort === "ziektescript"
          ? [ziekteVraag]
          : soort === "eigen"
            ? [() => (eigen.length ? { ...pick(eigen) } : null)]
            : pageFilter
              ? [() => doseVraag(pageFilter), () => doseVraag(pageFilter), () => medVraag(pageFilter), () => (eigen.length ? { ...pick(eigen) } : null)]
              : [() => doseVraag(), () => doseVraag(), () => medVraag(), ziekteVraag, medKennisVraag, () => (eigen.length ? { ...pick(eigen) } : null)];
  for (let i = 0; i < 20; i++) {
    const v = pick(gens)();
    if (v && !bruikbaar(v)) continue;
    if (v) {
      if (v.id.startsWith("eigen") || EIGEN_VRAGEN.some((e) => e.id === v.id)) {
        // eigen vraag: opties husselen
        const juist = v.opties[v.juist];
        const opties = shuffle(v.opties);
        return { ...v, opties, juist: opties.indexOf(juist) };
      }
      return v;
    }
  }
  return null;
}
