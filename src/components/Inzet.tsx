"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useProgress, XP } from "@/lib/progress";
import { useFeedbackPlek } from "@/lib/feedback";
import Controlepunten from "./Controlepunten";
import { THEMA, PAGE, pageHref } from "@/lib/data";
import {
  BEVINDINGEN,
  BEVINDING_LABEL,
  afwijkendeLetters,
  bevindingBekend,
  EXTRA,
  EXTRA_LABEL,
  extraReden,
  LAAGDREMPELIG,
  LETTERS,
  LETTER_NAAM,
  ONDERZOEK,
  ONDERZOEK_LABEL,
  onderzoekLabel,
  onderzoekUitkomst,
  ZIJDEN,
  hintPagina,
  benaming,
  hypotheseSuggesties,
  OORZAKEN,
  inzetKey,
  matchHypothese,
  scoreOnderzoek,
  scorePat,
  totaalScore,
  vitaleWaarden,
  volgendeInzet,
  type Inzet,
  type Zijde,
} from "@/lib/inzet";
import {
  RAV_PROFIELEN,
  bewaarProfielKeuze,
  functieLabel,
  functiesVan,
  herstelKeuze,
  keuzeLabel,
  leesProfielKeuze,
  materiaalKeuzes,
  ravProfiel,
  standaardKeuze,
  type RavProfiel,
} from "@/lib/materiaal";
import { Keuze } from "./Keuze";
import { Icon, Uitslag } from "./Icon";

/* ---------- hulpjes ---------- */

/** vaste (niet-willekeurige) volgorde per vraag, zodat het juiste antwoord niet steeds bovenaan staat */
function husselVolgorde(n: number, seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

function toggle<T>(lijst: T[], x: T) {
  return lijst.includes(x) ? lijst.filter((y) => y !== x) : [...lijst, x];
}

function Chip({ aan, onClick, children, kleur = "groen" }: { aan: boolean; onClick: () => void; children: React.ReactNode; kleur?: "groen" | "geel" }) {
  const on = kleur === "groen" ? "border-ambu-blauw bg-ambu-blauw text-white" : "border-ambu-donker bg-ambu-geel text-ambu-donker";
  return (
    <button onClick={onClick} className={`rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition ${aan ? on : "border-ambu-donker bg-white hover:bg-ambu-blauw/5"}`}>
      {children}
    </button>
  );
}

function Blok({ titel, sub, children }: { titel: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 rounded-2xl bg-white p-4 kaart">
      <h2 className="font-bold">{titel}</h2>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
      {children}
    </section>
  );
}

function Balk({ label, pct }: { label: string; pct: number }) {
  const kleur = pct >= 0.8 ? "#16a34a" : pct >= 0.5 ? "#1f479d" : "#d5281b";
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <b>{Math.round(pct * 100)}%</b>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: kleur }} />
      </div>
    </div>
  );
}

/* ---------- lijst ---------- */

export function InzetLijst({ inzetten }: { inzetten: Inzet[] }) {
  const { progress, ready } = useProgress();
  const [thema, setThema] = useState<string | null>(null);
  const aanbevolen = useMemo(() => (ready ? volgendeInzet(progress) : null), [progress, ready]);
  const themas = [...new Set(inzetten.map((i) => i.thema))];
  const zichtbaar = inzetten.filter((i) => !thema || i.thema === thema);
  const gedaan = inzetten.filter((i) => progress.casussen[inzetKey(i.id)] !== undefined).length;
  const [lopend, setLopend] = useState<string[]>([]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is pas na hydratatie beschikbaar
    setLopend(inzetten.filter((i) => leesLopend(i.id)).map((i) => i.id));
  }, [inzetten]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Inzetten</h1>
        <p className="mt-1 text-sm text-slate-600">
          Van melding tot overdracht. Onderweg doe je je <b>PAP</b> met je chauffeur: wat verwacht je, welke spullen neem je mee en wat vraag je extra aan? Bij aankomst doe je je <b>PAT</b>: zorgelijk of niet? Daarna krijg je de
          primary survey in één keer, kies je gericht aanvullend onderzoek en neem je je besluiten. Je antwoorden tellen mee in je LPA-beheersing.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {gedaan} van {inzetten.length} gedaan
        </p>
      </div>

      {aanbevolen && (
        <Link href={`/inzet/${aanbevolen.id}`} className="block rounded-2xl bg-ambu-blauw p-4 text-white kaart transition hover:-translate-y-0.5">
          <div className="text-xs font-semibold text-ambu-geel">AANBEVOLEN VOLGENDE INZET</div>
          <div className="mt-1 font-bold">{aanbevolen.titel}</div>
          <p className="mt-1 line-clamp-2 text-sm text-white/80">{aanbevolen.melding.tekst}</p>
          <p className="mt-2 text-xs text-white/50">Gekozen op basis van wat je nog niet deed en je zwakste protocollen.</p>
        </Link>
      )}

      <div className="flex flex-wrap gap-2">
        <Chip aan={!thema} onClick={() => setThema(null)}>
          Alles
        </Chip>
        {themas.map((t) => (
          <Chip key={t} aan={thema === t} onClick={() => setThema(thema === t ? null : t)}>
            {THEMA[t]?.label ?? t}
          </Chip>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {zichtbaar.map((i) => {
          const best = progress.casussen[inzetKey(i.id)];
          const th = THEMA[i.thema];
          return (
            <Link key={i.id} href={`/inzet/${i.id}`} className="group rounded-2xl bg-white p-4 kaart transition hover:-translate-y-0.5 hover:border-ambu-blauw">
              <div className="mb-2 flex items-center gap-2 text-xs">
                {th && (
                  <span className="rounded-full bg-ambu-blauw/10 px-2 py-0.5 font-semibold text-ambu-blauw">
                    {th.label}
                  </span>
                )}
                <span className="rounded-full bg-slate-100 px-2 py-0.5">{i.niveau}</span>
                <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-ambu-rood">{i.melding.urgentie}</span>
                {lopend.includes(i.id) && <span className="rounded-full bg-ambu-geel px-2 py-0.5 font-semibold">bezig</span>}
                {best !== undefined && <span className="ml-auto font-bold text-ambu-blauw">{best}%</span>}
              </div>
              <h2 className="font-bold group-hover:underline">{i.titel}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{i.melding.tekst}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- speler ---------- */

type Fase = "melding" | "pat" | "terplaatse" | "vragen" | "klaar";

/** een lopende inzet wordt lokaal bewaard, zodat je verder kunt na wegklikken of herladen */
const lopendKey = (id: string) => `ambu-inzet-lopend:${id}`;
type Lopend = {
  fase: Fase;
  hyp: number[];
  vrij?: string[];
  /** de gekozen hypothesen als tekst: nummers verschuiven als een inzet andere hypothesen krijgt */
  hypTeksten?: string[];
  /** overwogen oorzaken, als "hypothese|oorzaak" */
  oorzaken?: string[];
  verwacht: string[];
  mat: string[];
  /** gekozen RAV-profiel (null = functioneel) */
  profiel?: string | null;
  extra: string[];
  onderzoek: string[];
  onderzocht: boolean;
  zijden?: Partial<Record<Zijde, boolean>>;
  zorg?: boolean | null;
  vraag: number;
  /** gekozen optie per beantwoorde vraag; -1 = fout beantwoord, keuze onbekend (oude opslag) */
  keuzes?: number[];
  /** oude opslag, van vóór "Stap terug" */
  gekozen?: number | null;
  antwoorden?: boolean[];
  /** aantal vragen bij het bewaren: verandert dat, dan kloppen de vraagnummers niet meer */
  aantalVragen?: number;
};
function leesLopend(id: string): Lopend | null {
  try {
    const raw = localStorage.getItem(lopendKey(id));
    return raw ? (JSON.parse(raw) as Lopend) : null;
  } catch {
    return null;
  }
}

/** gekozen opties uit de opslag; oude opslag bewaarde alleen goed/fout plus de keuze bij de huidige vraag */
function leesKeuzes(l: Lopend, inzet: Inzet): number[] {
  if (l.keuzes) return l.keuzes;
  const keuzes = (l.antwoorden ?? []).map((ok, i) => (ok ? inzet.vragen[i].opties.findIndex((o) => o.juist) : -1));
  if (typeof l.gekozen === "number") keuzes[l.vraag] = l.gekozen;
  return keuzes;
}

export function InzetSpeler({ inzet }: { inzet: Inzet }) {
  const { recordCasus, recordQuiz } = useProgress();
  const [fase, setFase] = useState<Fase>("melding");
  const [hyp, setHyp] = useState<number[]>([]);
  const [vrij, setVrij] = useState<string[]>([]);
  const [oorzaken, setOorzaken] = useState<string[]>([]);
  const [verwacht, setVerwacht] = useState<string[]>([]);
  const [profielId, setProfielId] = useState<string | null>(null);
  const profiel = ravProfiel(profielId);
  const [mat, setMat] = useState<string[]>(standaardKeuze(null));
  const [extra, setExtra] = useState<string[]>([]);
  const [onderzoek, setOnderzoek] = useState<string[]>([]);
  const [onderzocht, setOnderzocht] = useState(false);
  const [zijden, setZijden] = useState<Partial<Record<Zijde, boolean>>>({});
  const [zorg, setZorg] = useState<boolean | null>(null);
  const [vraag, setVraag] = useState(0);
  const [keuzes, setKeuzes] = useState<number[]>([]);
  const gekozen = keuzes[vraag] ?? null;
  const antwoorden = keuzes.map((k, i) => !!inzet.vragen[i].opties[k]?.juist);
  const [geladen, setGeladen] = useState(false);

  // eenmalig een bewaarde, nog lopende inzet herstellen
  useEffect(() => {
    const l = leesLopend(inzet.id);
    /* eslint-disable react-hooks/set-state-in-effect -- herstellen uit localStorage kan pas na hydratatie */
    const p = l ? ravProfiel(l.profiel) : ravProfiel(leesProfielKeuze());
    setProfielId(p?.id ?? null);
    if (!l) setMat(standaardKeuze(p));
    if (l) {
      setFase(l.fase);
      setHyp((l.hypTeksten ?? []).map((t) => inzet.pat.hypothesen.findIndex((h) => h.tekst === t)).filter((i) => i >= 0));
      setOorzaken(l.oorzaken ?? []);
      setVrij(l.vrij ?? []);
      setVerwacht(l.verwacht);
      setMat(herstelKeuze(l.mat, p));
      setExtra(l.extra);
      setOnderzoek(l.onderzoek.filter((id) => ONDERZOEK_LABEL[id]));
      setOnderzocht(l.onderzocht);
      setZijden(l.zijden ?? {});
      setZorg(l.zorg ?? null);
      // zijn er sindsdien vragen bij gekomen, begin dan opnieuw bij de eerste vraag
      if (l.aantalVragen === inzet.vragen.length) {
        setVraag(l.vraag);
        setKeuzes(leesKeuzes(l, inzet));
      }
    }
    setGeladen(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [inzet]);

  useEffect(() => {
    if (!geladen) return;
    try {
      if (fase === "melding" || fase === "klaar") localStorage.removeItem(lopendKey(inzet.id));
      else {
        const l: Lopend = { fase, hyp, hypTeksten: hyp.map((i) => inzet.pat.hypothesen[i].tekst), vrij, oorzaken, verwacht, mat, profiel: profielId, extra, onderzoek, onderzocht, zijden, zorg, vraag, keuzes, aantalVragen: inzet.vragen.length };
        localStorage.setItem(lopendKey(inzet.id), JSON.stringify(l));
      }
    } catch {
      /* opslag vol of geblokkeerd: dan maar niet bewaren */
    }
  }, [geladen, inzet, fase, hyp, vrij, oorzaken, verwacht, mat, profielId, extra, onderzoek, onderzocht, zijden, zorg, vraag, keuzes]);

  const pat = useMemo(() => {
    const alle = materiaalKeuzes(profiel);
    const materiaalKeuzesGekozen = alle.filter((k) => mat.includes(k.id));
    return scorePat(inzet, { hypothesen: hyp, vrij: vrij.length, bevindingen: verwacht, materiaal: functiesVan(mat, profiel), materiaalKeuzes: materiaalKeuzesGekozen, extra });
  }, [inzet, hyp, vrij, verwacht, mat, profiel, extra]);

  function kiesProfiel(id: string | null) {
    const p = ravProfiel(id);
    setProfielId(p?.id ?? null);
    setMat(standaardKeuze(p));
    bewaarProfielKeuze(p?.id ?? null);
  }
  const ond = useMemo(() => scoreOnderzoek(inzet, onderzoek), [inzet, onderzoek]);
  // hypothesen in vaste, gehusselde volgorde: de passende staan niet meer bovenaan
  const hypVolgorde = useMemo(() => husselVolgorde(inzet.pat.hypothesen.length, "hyp" + inzet.id), [inzet]);
  const stappen: Fase[] = ["melding", "pat", "terplaatse", "vragen", "klaar"];
  const stapNaam = { melding: "melding", pat: "PAP", terplaatse: "ter plaatse", vragen: `vraag ${vraag + 1}: ${inzet.vragen[vraag]?.vraag}`, klaar: "nabespreking" }[fase];
  useFeedbackPlek(`Inzet: ${inzet.titel} · ${stapNaam}`);

  function opnieuw() {
    setFase("melding");
    setHyp([]);
    setVrij([]);
    setOorzaken([]);
    setVerwacht([]);
    setMat(standaardKeuze(profiel));
    setExtra([]);
    setOnderzoek([]);
    setOnderzocht(false);
    setZijden({});
    setZorg(null);
    setVraag(0);
    setKeuzes([]);
    window.scrollTo({ top: 0 });
  }

  function kies(idx: number) {
    if (gekozen !== null) return;
    const v = inzet.vragen[vraag];
    const ok = v.opties[idx].juist;
    setKeuzes((k) => [...k, idx]);
    recordQuiz(v.pagina, ok, ok ? XP.quizGoed : 1);
  }

  function volgendeVraag() {
    if (vraag + 1 >= inzet.vragen.length) {
      const goed = antwoorden.filter(Boolean).length;
      const score = totaalScore(pat.totaal, ond.score, goed / inzet.vragen.length);
      recordCasus(inzetKey(inzet.id), score, Math.round(score / 10) * XP.casusStap / 2);
      setFase("klaar");
      window.scrollTo({ top: 0 });
      return;
    }
    setVraag(vraag + 1);
  }

  /**
   * waar "Stap terug" heen gaat, of null als er geen vorige stap is. PAP, PAT en onderzoek kun je daarna aanpassen;
   * vragen blijven beantwoord, want het juiste antwoord is al getoond en telt al mee in de beheersing.
   */
  function vorigeStap(): { naam: string; ga: () => void } | null {
    if (fase === "vragen") return vraag > 0 ? { naam: `vraag ${vraag}`, ga: () => setVraag(vraag - 1) } : { naam: "ter plaatse", ga: () => setFase("terplaatse") };
    if (fase !== "terplaatse") return null;
    if (onderzocht) return { naam: "onderzoek kiezen", ga: () => setOnderzocht(false) };
    if (zorg !== null) return { naam: "PAT", ga: () => setZorg(null) };
    return { naam: "PAP", ga: () => setFase("pat") };
  }
  const terug = vorigeStap();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href="/casussen">← Inzetten</Link>
        <div className="flex flex-1 gap-1">
          {stappen.map((s, i) => (
            <div key={s} className={`h-2 flex-1 rounded-full ${stappen.indexOf(fase) >= i ? "bg-ambu-blauw" : "bg-slate-200"}`} />
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-ambu-blauw p-5 text-white kaart">
        <div className="mb-1 flex items-center gap-2 text-xs text-white/60">
          MELDING <span className="rounded bg-ambu-rood px-1.5 font-bold text-white">{inzet.melding.urgentie}</span>
        </div>
        <h1 className="text-xl font-extrabold">{inzet.titel}</h1>
        <p className="mt-2 text-white/90">{inzet.melding.tekst}</p>
      </div>

      {fase === "melding" && (
        <button onClick={() => setFase("pat")} className="w-full knop bg-ambu-blauw text-white py-4 text-lg font-extrabold hover:brightness-105">
          Onderweg: PAP
        </button>
      )}

      {fase === "pat" && (
        <div className="pop space-y-3">
          <div className="rounded-2xl bg-ambu-geel/30 p-3 text-sm">
            <b>PAP: patiënt-assessment-plan.</b> Dit bespreek je onderweg met je chauffeur: wat verwacht je, wat neem je mee en wat vraag je extra aan?
          </div>
          <Blok titel="1. Wat verwacht je?" sub="Typ je werkhypothesen: het protocol of toestandsbeeld. Enter kiest de bovenste suggestie.">
            <HypotheseInvoer inzet={inzet} volgorde={hypVolgorde} hyp={hyp} setHyp={setHyp} vrij={vrij} setVrij={setVrij} />
            <OorzaakVragen teksten={hypTeksten(inzet, hyp, vrij)} oorzaken={oorzaken} setOorzaken={setOorzaken} />
          </Blok>
          <Blok titel="2. Welke afwijkingen verwacht je?" sub="Tik per letter aan wat je denkt aan te treffen. Laat een letter leeg als je daar niets afwijkends verwacht.">
            <div className="space-y-2">
              {LETTERS.map((l) => (
                <div key={l} className="flex gap-2">
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 font-extrabold" title={LETTER_NAAM[l]}>
                    {l}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {BEVINDINGEN[l].map((bv) => (
                      <Chip key={bv.id} aan={verwacht.includes(bv.id)} onClick={() => setVerwacht(toggle(verwacht, bv.id))}>
                        {bv.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Blok>
          <Blok
            titel="3. Wat neem je mee naar de patiënt?"
            sub={
              profiel
                ? `De tassen van ${profiel.naam}. Wat standaard meegaat staat al aan; materiaal dat in geen tas zit, kies je los.`
                : "Kies welk materiaal je bij de patiënt nodig hebt, niet in welke tas het zit: die indeling verschilt per RAV. De basisuitrusting staat al aan."
            }
          >
            {RAV_PROFIELEN.length > 0 && <ProfielKiezer profiel={profiel} kies={kiesProfiel} />}
            <div className="flex flex-wrap gap-2">
              {materiaalKeuzes(profiel).map((m) => (
                <Chip key={m.id} aan={mat.includes(m.id)} onClick={() => setMat(toggle(mat, m.id))}>
                  {m.label}
                </Chip>
              ))}
            </div>
          </Blok>
          <Blok titel="4. Iets extra aanvragen?" sub="Laat leeg als je niets extra nodig hebt.">
            <div className="flex flex-wrap gap-2">
              {EXTRA.map((m) => (
                <Chip key={m.id} kleur="geel" aan={extra.includes(m.id)} onClick={() => setExtra(toggle(extra, m.id))}>
                  {m.label}
                </Chip>
              ))}
            </div>
          </Blok>
          <button
            onClick={() => {
              setFase("terplaatse");
              window.scrollTo({ top: 0 });
            }}
            className="w-full knop bg-ambu-blauw text-white py-4 text-lg font-extrabold hover:brightness-105"
          >
            Aankomst patiënt
          </button>
        </div>
      )}

      {fase === "terplaatse" && (
        <div className="pop space-y-3">
          <PatTerugkoppeling inzet={inzet} pat={pat} profiel={profiel} />

          <Blok titel="Aankomst: PAT" sub="Patiënt-assessment-triangle: je eerste indruk op afstand. Is elke zijde normaal of afwijkend, en is de patiënt zorgelijk?">
            <p className="rounded-xl bg-slate-50 p-3 text-sm">{inzet.terPlaatse}</p>
            <PatDriehoek inzet={inzet} zijden={zijden} setZijden={setZijden} zorg={zorg} setZorg={setZorg} />
          </Blok>

          {zorg !== null && (
          <>

          <Blok titel="Primary survey" sub="Standaard uitgevoerd volgens de handreiking ABCDE: inclusief auscultatie, saturatie, ritme, RR, AVPU/EMV en pupillen. Rood = afwijkend. Onder elke letter zie je hoe dat zich verhoudt tot je verwachting.">
            <div className="divide-y divide-slate-100">
              {LETTERS.map((l) => {
                const gemeten = onderzocht ? onderzoek : [];
                const af = afwijkendeLetters(inzet, gemeten).includes(l);
                const lk = l.toLowerCase();
                // koorts en onderkoeling blijken pas uit je eigen meting; verklap ze hier niet
                const bekend = (x: string) => bevindingBekend(x, gemeten);
                const kern = inzet.pat.bevindingen.kern.filter((x) => x[0] === lk && bekend(x));
                const aanwezig = inzet.pat.bevindingen.aanwezig ?? [];
                const ok = inzet.pat.bevindingen.ok ?? [];
                const verwachtHier = verwacht.filter((x) => x[0] === lk);
                const mijn = verwachtHier.filter(bekend);
                const chips = [
                  ...kern.map((x) => (mijn.includes(x) ? { x, t: " ✓", c: "bg-green-100 text-green-800" } : { x, t: " · niet verwacht", c: "bg-red-100 text-red-800" })),
                  ...mijn.filter((x) => aanwezig.includes(x)).map((x) => ({ x, t: " ✓", c: "bg-green-100 text-green-800" })),
                  ...mijn
                    .filter((x) => !kern.includes(x) && !aanwezig.includes(x))
                    .map((x) => (ok.includes(x) ? { x, t: " · goed te verdedigen", c: "bg-ambu-blauw/10 text-ambu-blauw" } : { x, t: " · past niet bij dit beeld", c: "bg-slate-100 text-slate-500" })),
                  ...verwachtHier.filter((x) => !bekend(x)).map((x) => ({ x, t: " · niet gemeten", c: "border border-dashed border-slate-300 text-slate-500" })),
                ];
                return (
                  <div key={l} className="flex gap-3 py-2">
                    <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg font-extrabold ${af ? "bg-red-100 text-ambu-rood" : "bg-green-50 text-green-700"}`}>{l}</div>
                    <div className="flex-1">
                      <p className="text-sm">{inzet.abcde[l]}</p>
                      {chips.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {chips.map((c) => (
                            <span key={c.x} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.c}`}>
                              {BEVINDING_LABEL[c.x]}
                              <span className="font-normal">{c.t}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="pt-1 text-xs text-slate-500">
              Groen = verwacht en gevonden. Rood = hoofdbevinding die je niet had verwacht. Blauw = kun je bij dit beeld goed verwachten, maar hier niet gevonden. Grijs = past in principe niet bij
              zo&apos;n casus. Niet gemeten = weet je pas na een meting bij het aanvullend onderzoek.
            </p>
          </Blok>

          <Blok titel="Gericht aanvullend onderzoek" sub={onderzocht ? `Ongeveer ${ond.minuten} minuten extra ter plaatse.` : "Kies alleen wat je besluitvorming verandert."}>
            {!onderzocht ? (
              <>
                {(["abcde", "na"] as const).map((g) => (
                  <div key={g} className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">{g === "abcde" ? "Op indicatie binnen je ABCDE" : "Na je ABCDE"}</p>
                    <div className="flex flex-wrap gap-2">
                      {ONDERZOEK.filter((o) => o.groep === g).map((o) => (
                        <Chip key={o.id} aan={onderzoek.includes(o.id)} onClick={() => setOnderzoek(toggle(onderzoek, o.id))}>
                          {o.letter && <span className="mr-1 opacity-60">{o.letter}</span>}
                          {onderzoekLabel(inzet, o.id)}
                        </Chip>
                      ))}
                    </div>
                    {ONDERZOEK.filter((o) => o.groep === g && o.wat).map((o) => (
                      <p key={o.id} className="text-xs text-slate-500">
                        <b>{o.label}:</b> {o.wat}
                      </p>
                    ))}
                  </div>
                ))}
                <button onClick={() => setOnderzocht(true)} className="mt-2 w-full knop bg-ambu-blauw py-3 font-bold text-white">
                  {onderzoek.length ? `Uitvoeren (${onderzoek.length})` : "Geen aanvullend onderzoek"}
                </button>
              </>
            ) : (
              <ul className="space-y-2">
                {onderzoek.length === 0 && <li className="text-sm text-slate-500">Je hebt geen aanvullend onderzoek gedaan.</li>}
                {onderzoek.map((id) => {
                  const r = inzet.onderzoek[id];
                  const badge = !r || r.belang === "weinig"
                    ? LAAGDREMPELIG.includes(id)
                      ? { t: "laagdrempelig", c: "bg-slate-200 text-slate-700", rand: "border-slate-300" }
                      : { t: "weinig toegevoegd", c: "bg-slate-200 text-slate-600", rand: "border-slate-200" }
                    : r.belang === "kern"
                      ? { t: "essentieel", c: "bg-green-100 text-green-800", rand: "border-green-400" }
                      : r.belang === "later"
                        ? { t: "nu nog niet", c: "bg-slate-200 text-slate-600", rand: "border-slate-200" }
                        : { t: "nuttig", c: "bg-ambu-blauw/10 text-ambu-blauw", rand: "border-ambu-blauw/40" };
                  return (
                    <li key={id} className={`rounded-xl border-l-4 bg-slate-50 p-3 text-sm ${badge.rand} ${r ? "" : "text-slate-400"}`}>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <b className="text-slate-700">{onderzoekLabel(inzet, id)}</b>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${badge.c}`}>{badge.t}</span>
                      </div>
                      {onderzoekUitkomst(inzet, id)}
                    </li>
                  );
                })}
                {ond.gemist.length > 0 ? (
                  <li className="rounded-xl border-l-4 border-ambu-rood bg-red-50 p-3 text-sm text-red-900">
                    <b>Gemist (essentieel):</b> {ond.gemist.map((id) => onderzoekLabel(inzet, id)).join(", ")}. De uitkomst zie je in de nabespreking.
                  </li>
                ) : (
                  <li className="rounded-xl bg-green-50 p-3 text-sm text-green-900">{ond.kern.length ? "Je hebt al het essentiële onderzoek gedaan." : "In deze casus is geen aanvullend onderzoek essentieel."}</li>
                )}
                <li className="text-xs text-slate-500">
                  Score onderzoek: <b>{Math.round(ond.score * 100)}%</b>. Essentieel = nodig voor je werkdiagnose of beleid. Nuttig en laagdrempelig (glucose, temperatuur,
                  pijnscore) kosten nooit punten. Weinig toegevoegd = hier geen extra informatie voor je beleid.
                </li>
              </ul>
            )}
          </Blok>

          {onderzocht && (
            <button
              onClick={() => {
                setFase("vragen");
                window.scrollTo({ top: 0 });
              }}
              className="w-full knop bg-ambu-blauw py-3 font-bold text-white"
            >
              Naar je besluiten →
            </button>
          )}
          </>
          )}
        </div>
      )}

      {fase === "vragen" && <BevindingenTotDusver inzet={inzet} hyp={hyp} vrij={vrij} onderzoek={onderzoek} totVraag={vraag} />}

      {fase === "vragen" && <VraagKaart inzet={inzet} idx={vraag} gekozen={gekozen} kies={kies} verder={volgendeVraag} />}

      {terug && (
        <button
          onClick={() => {
            terug.ga();
            // binnen "ter plaatse" blijf je op dezelfde pagina: niet naar boven springen
            if (fase === "vragen" || zorg === null) window.scrollTo({ top: 0 });
          }}
          className="w-full rounded-[0.875rem] border-2 border-ambu-donker bg-white py-3 font-bold text-ambu-donker hover:bg-ambu-blauw/5"
        >
          ← Stap terug: {terug.naam}
        </button>
      )}

      {fase === "klaar" && <BevindingenTotDusver inzet={inzet} hyp={hyp} vrij={vrij} onderzoek={onderzoek} totVraag={inzet.vragen.length} />}

      {fase === "klaar" && <Nabespreking inzet={inzet} pat={pat} profiel={profiel} ond={ond} antwoorden={antwoorden} hyp={hyp} vrij={vrij} oorzaken={oorzaken} verwacht={verwacht} opnieuw={opnieuw} />}
    </div>
  );
}

const SOORT_LABEL: Record<string, string> = { diagnose: "Werkdiagnose", protocol: "Protocol", behandeling: "Behandeling", kennis: "Kennis", ziekenhuis: "Ziekenhuis", beleid: "Beleid" };

/**
 * compact overzicht van alles wat je tot nu toe weet: PAP, PAT, vitale waarden, ABCDE, aanvullend onderzoek
 * en het verloop (nieuwe situaties en genomen besluiten uit de vragen vóór `totVraag`)
 */
function BevindingenTotDusver({
  inzet,
  hyp,
  vrij,
  onderzoek,
  totVraag,
  dicht = true,
}: {
  inzet: Inzet;
  hyp: number[];
  vrij: string[];
  onderzoek: string[];
  totVraag: number;
  dicht?: boolean;
}) {
  const vitaal = vitaleWaarden(inzet, onderzoek);
  const d = inzet.driehoek;
  const afwijkendeZijden = ZIJDEN.filter((z) => d[z.id].afwijkend);
  const afwijkend = afwijkendeLetters(inzet, onderzoek);
  const normaal = LETTERS.filter((l) => !afwijkend.includes(l));
  const metUitkomst = onderzoek.filter((id) => inzet.onderzoek[id]);
  const zonderUitkomst = onderzoek.filter((id) => !inzet.onderzoek[id]);
  const hypothesen = [...hyp.map((i) => inzet.pat.hypothesen[i]?.tekst).filter(Boolean), ...vrij];
  // "Stel: ..." is een gedachte-experiment bij één vraag, geen bevinding die blijft gelden
  const verloop = inzet.vragen.slice(0, totVraag).flatMap((v) => {
    const regels: { icoon: string; tekst: string }[] = [];
    if (v.situatie && !/^stel\b/i.test(v.situatie.trim())) regels.push({ icoon: "Daarna", tekst: v.situatie });
    const juist = v.opties.find((o) => o.juist);
    if (juist && v.soort !== "kennis") regels.push({ icoon: SOORT_LABEL[v.soort], tekst: juist.tekst });
    return regels;
  });

  return (
    <details open={!dicht} className="group rounded-2xl border border-slate-200 bg-white kaart">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-bold">
        <span>Bevindingen tot dusver</span>
        <span className="text-xs font-normal text-slate-400 group-open:hidden">tonen ▾</span>
        <span className="hidden text-xs font-normal text-slate-400 group-open:inline">verbergen ▴</span>
      </summary>
      <div className="space-y-3 px-4 pb-4 text-sm">
        {vitaal.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {vitaal.map((v) => (
              <span key={v.label} className="rounded-lg bg-slate-100 px-2 py-1 text-xs">
                <span className="text-slate-500">{v.label}</span> <b>{v.waarde}</b>
              </span>
            ))}
          </div>
        )}

        <ul className="space-y-1 text-slate-700">
          <li>{inzet.terPlaatse}</li>
          <li>
            <b>PAT: {d.zorgelijk ? "zorgelijk" : "niet zorgelijk"}</b>
            {afwijkendeZijden.length > 0 && (
              <>
                {" "}
                · afwijkend: {afwijkendeZijden.map((z) => `${z.sub} (${d[z.id].tekst.replace(/\.$/, "").toLowerCase()})`).join("; ")}
              </>
            )}
          </li>
          {hypothesen.length > 0 && <li>Jouw werkhypothesen onderweg: {hypothesen.join(", ")}</li>}
        </ul>

        <div>
          <p className="mb-1 text-xs font-semibold text-slate-500">PRIMARY SURVEY</p>
          <div className="space-y-1">
            {afwijkend.map((l) => (
              <div key={l} className="flex gap-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-red-100 text-xs font-extrabold text-ambu-rood">{l}</span>
                <span>{inzet.abcde[l]}</span>
              </div>
            ))}
            {normaal.length > 0 && (
              <div className="flex gap-2 text-slate-500">
                <span className="grid h-6 shrink-0 place-items-center rounded-md bg-green-50 px-1.5 text-xs font-extrabold text-green-700">{normaal.join(" ")}</span>
                <span>geen afwijkingen</span>
              </div>
            )}
          </div>
        </div>

        {onderzoek.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500">AANVULLEND ONDERZOEK</p>
            <ul className="space-y-1">
              {metUitkomst.map((id) => (
                <li key={id}>
                  <b>{onderzoekLabel(inzet, id)}:</b> {inzet.onderzoek[id].uitkomst}
                </li>
              ))}
              {zonderUitkomst.length > 0 && <li className="text-slate-500">Geen nieuwe bevindingen: {zonderUitkomst.map((id) => onderzoekLabel(inzet, id)).join(", ")}.</li>}
            </ul>
          </div>
        )}

        {verloop.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500">VERLOOP</p>
            <ul className="space-y-1">
              {verloop.map((r, i) => (
                <li key={i}>
                  <span className="text-slate-500">{r.icoon}:</span> {r.tekst}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}

function PatDriehoek({
  inzet,
  zijden,
  setZijden,
  zorg,
  setZorg,
}: {
  inzet: Inzet;
  zijden: Partial<Record<Zijde, boolean>>;
  setZijden: (z: Partial<Record<Zijde, boolean>>) => void;
  zorg: boolean | null;
  setZorg: (z: boolean) => void;
}) {
  const klaar = zorg !== null;
  const d = inzet.driehoek;
  return (
    <div className="space-y-2">
      {ZIJDEN.map((z) => {
        const keuze = zijden[z.id];
        const juist = d[z.id].afwijkend;
        return (
          <div key={z.id} className="rounded-xl border border-slate-200 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <b className="text-sm">
                {z.label} <span className="font-normal text-slate-500">({z.sub})</span>
              </b>
              {klaar && keuze !== undefined && (
                <span className={`text-xs font-semibold ${keuze === juist ? "text-green-700" : "text-ambu-rood"}`}>{keuze === juist ? "✓" : "✗"} {juist ? "afwijkend" : "normaal"}</span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-700">{d[z.id].tekst}</p>
            {!klaar && (
              <div className="mt-2 flex gap-2">
                <Chip aan={keuze === false} onClick={() => setZijden({ ...zijden, [z.id]: false })}>
                  Normaal
                </Chip>
                <Chip kleur="geel" aan={keuze === true} onClick={() => setZijden({ ...zijden, [z.id]: true })}>
                  Afwijkend
                </Chip>
              </div>
            )}
          </div>
        );
      })}
      {!klaar ? (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            disabled={ZIJDEN.some((z) => zijden[z.id] === undefined)}
            onClick={() => setZorg(true)}
            className="knop bg-ambu-rood py-3 font-bold text-white disabled:opacity-40"
          >
            Zorgelijk
          </button>
          <button
            disabled={ZIJDEN.some((z) => zijden[z.id] === undefined)}
            onClick={() => setZorg(false)}
            className="knop bg-ambu-blauw py-3 font-bold text-white disabled:opacity-40"
          >
            Niet zorgelijk
          </button>
        </div>
      ) : (
        <div className={`rounded-xl p-3 text-sm ${zorg === d.zorgelijk ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"}`}>
          <b>
            <Icon naam={zorg === d.zorgelijk ? "check" : "kruis"} size={14} /> {d.zorgelijk ? "Zorgelijk" : "Niet zorgelijk"}.
          </b>{" "}
          {d.uitleg} Geef je SITRAP door (in ieder geval de S en de R).
        </div>
      )}
    </div>
  );
}

const hypTeksten = (inzet: Inzet, hyp: number[], vrij: string[]) => [...hyp.map((i) => inzet.pat.hypothesen[i].tekst), ...vrij];

/** korte vervolgvraag bij hypothesen waarbij de oorzaak telt, zoals collaps en circulatiestilstand */
function OorzaakVragen({ teksten, oorzaken, setOorzaken }: { teksten: string[]; oorzaken: string[]; setOorzaken: (o: string[]) => void }) {
  return teksten
    .filter((t) => OORZAKEN[t])
    .map((t) => {
      const gekozen = OORZAKEN[t].opties.filter((o) => oorzaken.includes(`${t}|${o.id}`));
      return (
        <div key={t} className="pop mt-3 rounded-xl bg-slate-50 p-3">
          <p className="mb-2 text-sm">
            <b>{t}:</b> {OORZAKEN[t].vraag}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {OORZAKEN[t].opties.map((o) => (
              <Chip key={o.id} aan={gekozen.includes(o)} onClick={() => setOorzaken(toggle(oorzaken, `${t}|${o.id}`))}>
                {o.label}
              </Chip>
            ))}
          </div>
          {gekozen.map((o) => (
            <p key={o.id} className="mt-2 text-xs text-slate-600">
              <b>{o.label}:</b> {o.uitleg}.
            </p>
          ))}
        </div>
      );
    });
}

/** terugblik op de oorzaken: wat je overwoog, wat je nog had kunnen openhouden en wat het hier was */
function OorzaakTerugblik({ inzet, teksten, oorzaken }: { inzet: Inzet; teksten: string[]; oorzaken: string[] }) {
  const { oorzaak, hypothesen } = inzet.pat;
  const regels = teksten.filter((t) => OORZAKEN[t] && hypothesen.some((h) => h.past && h.tekst === t));
  if (oorzaak && !regels.includes(oorzaak.hypothese)) regels.push(oorzaak.hypothese);
  return regels.map((t) => {
    const { opties } = OORZAKEN[t];
    const niet = opties.filter((o) => !oorzaken.includes(`${t}|${o.id}`));
    const wel = opties.filter((o) => !niet.includes(o));
    return (
      <li key={t}>
        <b>Oorzaak bij {t}.</b> {teksten.includes(t) && wel.length > 0 && <>Overwogen: {wel.map((o) => o.label).join(", ")}. </>}
        {teksten.includes(t) && niet.length > 0 && <>Ook openhouden: {niet.map((o) => o.label).join(", ")}. </>}
        {oorzaak?.hypothese === t && <>Hier: {oorzaak.tekst}</>}
      </li>
    );
  });
}

function HypotheseInvoer({
  inzet,
  volgorde,
  hyp,
  setHyp,
  vrij,
  setVrij,
}: {
  inzet: Inzet;
  volgorde: number[];
  hyp: number[];
  setHyp: (h: number[]) => void;
  vrij: string[];
  setVrij: (v: string[]) => void;
}) {
  const [tekst, setTekst] = useState("");
  const [actief, setActief] = useState(0);
  const [hints, setHints] = useState(false);
  const sugg = useMemo(() => hypotheseSuggesties(tekst), [tekst]);

  function voegToe(t: string) {
    const schoon = benaming(t);
    if (!schoon) return;
    const i = matchHypothese(inzet, schoon);
    if (i >= 0) {
      if (!hyp.includes(i)) setHyp([...hyp, i]);
    } else if (!vrij.some((v) => v.toLowerCase() === schoon.toLowerCase())) setVrij([...vrij, schoon]);
    setTekst("");
    setActief(0);
  }

  return (
    <div className="space-y-2">
      {(hyp.length > 0 || vrij.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {hyp.map((i) => (
            <button key={i} onClick={() => setHyp(hyp.filter((x) => x !== i))} className="rounded-full bg-ambu-blauw px-3 py-1 text-sm font-semibold text-white">
              {inzet.pat.hypothesen[i].tekst} ✕
            </button>
          ))}
          {vrij.map((v) => (
            <button key={v} onClick={() => setVrij(vrij.filter((x) => x !== v))} className="rounded-full bg-ambu-blauw px-3 py-1 text-sm font-semibold text-white">
              {v} ✕
            </button>
          ))}
        </div>
      )}
      <div className="relative">
        <input
          value={tekst}
          onChange={(e) => {
            setTekst(e.target.value);
            setActief(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              voegToe(sugg[actief] ?? tekst);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setActief(Math.min(actief + 1, sugg.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActief(Math.max(actief - 1, 0));
            } else if (e.key === "Escape") setTekst("");
          }}
          placeholder="Bijv. acuut coronair syndroom"
          autoComplete="off"
          enterKeyHint="done"
          className="w-full rounded-xl border-2 border-ambu-donker px-3 py-2 outline-none focus:border-ambu-blauw"
        />
        {sugg.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white kaart">
            {sugg.map((t, i) => (
              <li key={t}>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => voegToe(t)}
                  className={`block w-full px-3 py-2 text-left text-sm ${i === actief ? "bg-ambu-geel/40" : "hover:bg-slate-50"}`}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button onClick={() => setHints(!hints)} className="text-sm font-semibold text-ambu-blauw underline">
        {hints ? "Hints verbergen" : "Hints"}
      </button>
      {hints && (
        <div className="flex flex-wrap gap-2">
          {volgorde.map((i) => (
            <Chip key={i} aan={hyp.includes(i)} onClick={() => setHyp(toggle(hyp, i))}>
              {inzet.pat.hypothesen[i].tekst}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfielKiezer({ profiel, kies }: { profiel: RavProfiel | null; kies: (id: string | null) => void }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
      Indeling:
      <select value={profiel?.id ?? ""} onChange={(e) => kies(e.target.value || null)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm">
        <option value="">Algemeen (per functie, elke RAV)</option>
        {RAV_PROFIELEN.map((p) => (
          <option key={p.id} value={p.id}>
            {p.naam}
          </option>
        ))}
      </select>
    </label>
  );
}

function PatTerugkoppeling({ inzet, pat, profiel }: { inzet: Inzet; pat: ReturnType<typeof scorePat>; profiel: RavProfiel | null }) {
  const items: { kleur: string; tekst: string }[] = [];
  for (const id of pat.vergeten) items.push({ kleur: "bg-red-50 text-red-900", tekst: `${functieLabel(id, profiel)} ligt nog in de wagen. Je loopt terug.` });
  for (const id of pat.afgeraden) items.push({ kleur: "bg-ambu-geel/25 text-ambu-donker", tekst: `${functieLabel(id, profiel)}: ${inzet.pat.materiaal.afgeraden?.[id]}` });
  const reden = (id: string) => (extraReden(inzet, id) ? ` ${extraReden(inzet, id)}` : "");
  for (const id of pat.extraGemist) items.push({ kleur: "bg-red-50 text-red-900", tekst: `Je had ${EXTRA_LABEL[id]} moeten aanvragen.${reden(id)}` });
  for (const id of pat.extraOverbodig) items.push({ kleur: "bg-slate-100 text-slate-700", tekst: `${EXTRA_LABEL[id]} is hier niet nodig; je kunt cancelen.${reden(id)}` });
  if (!items.length) items.push({ kleur: "bg-green-50 text-green-900", tekst: "Je hebt alles wat je nodig hebt bij je." });
  return (
    <div className="space-y-1.5">
      {items.map((x, i) => (
        <p key={i} className={`rounded-xl px-3 py-2 text-sm ${x.kleur}`}>
          {x.tekst}
        </p>
      ))}
    </div>
  );
}

function ExtraInzetTerugkoppeling({ inzet, pat }: { inzet: Inzet; pat: ReturnType<typeof scorePat> }) {
  const regels: { id: string; icoon: "check" | "min" | "kruis"; kop: string }[] = [
    ...pat.extraGoed.map((id) => ({ id, icoon: "check" as const, kop: "goed aangevraagd" })),
    ...pat.extraNuttig.map((id) => ({ id, icoon: "check" as const, kop: "goed te verdedigen" })),
    ...pat.extraOverbodig.map((id) => ({ id, icoon: "min" as const, kop: "hier niet nodig" })),
    ...pat.extraGemist.map((id) => ({ id, icoon: "kruis" as const, kop: "niet aangevraagd, maar hoort erbij" })),
    ...pat.extraKon.map((id) => ({ id, icoon: "min" as const, kop: "had ook gekund" })),
  ];
  if (!regels.length) return <li>Extra inzet: niet nodig, en je vroeg ook niets extra aan.</li>;
  return (
    <li>
      Extra inzet:
      <ul className="ml-5 mt-1 space-y-1">
        {regels.map(({ id, icoon, kop }) => (
          <li key={id}>
            <Icon naam={icoon} size={14} /> <b>{EXTRA_LABEL[id]}</b>: {kop}.{extraReden(inzet, id) && <> {extraReden(inzet, id)}</>}
          </li>
        ))}
      </ul>
    </li>
  );
}

function VraagKaart({ inzet, idx, gekozen, kies, verder }: { inzet: Inzet; idx: number; gekozen: number | null; kies: (i: number) => void; verder: () => void }) {
  const v = inzet.vragen[idx];
  const volgorde = useMemo(() => husselVolgorde(v.opties.length, inzet.id + idx), [v, inzet.id, idx]);
  const hint = hintPagina(inzet, idx);
  return (
    <div key={idx} className="pop space-y-4 rounded-2xl bg-white p-5 kaart">
      <div className="flex justify-between text-xs font-semibold text-slate-400">
        <span>{SOORT_LABEL[v.soort]}</span>
        <span>
          {idx + 1} / {inzet.vragen.length}
        </span>
      </div>
      {v.situatie && <p className="rounded-xl bg-slate-50 p-3 text-sm">{v.situatie}</p>}
      <p className="font-bold">{v.vraag}</p>
      <div className="grid gap-3 pr-1">
        {volgorde.map((i) => {
          const o = v.opties[i];
          return (
            <Keuze key={i} beantwoord={gekozen !== null} juist={o.juist} gekozen={i === gekozen} onClick={() => kies(i)} className="text-sm">
              {o.tekst}
              {gekozen !== null && o.feedback && (i === gekozen || o.juist) && <span className="mt-1 block text-xs font-normal text-slate-600">{o.feedback}</span>}
            </Keuze>
          );
        })}
      </div>
      {gekozen === null && hint && PAGE[hint] && (
        <Link
          href={pageHref(hint)}
          target="_blank"
          title="Opent het protocol in een nieuw tabblad"
          className="inline-flex items-center gap-2 rounded-full border-2 border-ambu-donker bg-ambu-geel px-4 py-2 text-sm font-bold text-ambu-donker hover:brightness-105"
        >
          <Icon naam="boek" size={16} /> Hint: bekijk het protocol
        </Link>
      )}
      {gekozen !== null && (
        <>
          <div className={`rounded-xl p-4 text-sm ${v.opties[gekozen]?.juist ? "bg-green-50" : "bg-red-50"}`}>
            <p className="mb-1 font-bold">{v.opties[gekozen]?.juist ? <span className="text-green-800">Juist</span> : <span className="text-ambu-rood">Niet de beste keuze</span>}</p>
            <p>{v.uitleg}</p>
            {PAGE[v.pagina] && (
              <Link href={pageHref(v.pagina)} target="_blank" className="mt-2 inline-block text-xs text-ambu-blauw underline">
                <Icon naam="boek" size={14} /> {PAGE[v.pagina].title}
              </Link>
            )}
          </div>
          <button onClick={verder} className="w-full knop bg-ambu-blauw py-3 font-bold text-white">
            {idx + 1 >= inzet.vragen.length ? "Naar de nabespreking" : "Verder →"}
          </button>
        </>
      )}
    </div>
  );
}

function Nabespreking({
  inzet,
  pat,
  profiel,
  ond,
  antwoorden,
  hyp,
  vrij = [],
  oorzaken,
  verwacht,
  opnieuw,
}: {
  inzet: Inzet;
  pat: ReturnType<typeof scorePat>;
  profiel: RavProfiel | null;
  ond: ReturnType<typeof scoreOnderzoek>;
  antwoorden: boolean[];
  hyp: number[];
  vrij?: string[];
  oorzaken: string[];
  verwacht: string[];
  opnieuw: () => void;
}) {
  const goed = antwoorden.filter(Boolean).length;
  const score = totaalScore(pat.totaal, ond.score, goed / inzet.vragen.length);
  const gemisteHyp = inzet.pat.hypothesen.filter((h, i) => h.past && !h.algemeen && !h.neutraal && !hyp.includes(i)).map((h) => h.tekst);
  const fouteHyp = inzet.pat.hypothesen.filter((h, i) => !h.past && hyp.includes(i)).map((h) => h.tekst);
  const nietVerwacht = pat.bevGemist;
  const teVeelVerwacht = pat.bevOnterecht.filter((x) => verwacht.includes(x));
  const fouteVragen = inzet.vragen.filter((_, i) => antwoorden[i] === false);
  const zwak = [...new Set(fouteVragen.map((v) => v.pagina))];

  return (
    <div className="pop space-y-3">
      <div className="rounded-2xl bg-white p-6 text-center kaart">
        <Uitslag goed={score >= 70} />
        <h2 className="mt-1 text-2xl font-extrabold">{score}%</h2>
        <p className="text-sm text-slate-500">
          {goed} van {inzet.vragen.length} besluiten goed · ongeveer {ond.minuten} min aanvullend onderzoek
        </p>
      </div>

      <Blok titel="Per onderdeel">
        <div className="space-y-2">
          <Balk label="PAP: hypothesen" pct={pat.hyp} />
          <Balk label="PAP: materiaal" pct={pat.mat} />
          <Balk label="PAP: extra inzet" pct={pat.extra} />
          <Balk label="Gericht onderzoek" pct={ond.score} />
          <Balk label="Besluiten en kennis" pct={goed / inzet.vragen.length} />
        </div>
      </Blok>

      <Blok titel="Wat je verwachtte en wat er was">
        <ul className="space-y-1.5 text-sm">
          <li>
            PAT: {inzet.driehoek.zorgelijk ? "zorgelijk" : "niet zorgelijk"}. {inzet.driehoek.uitleg}
          </li>
          {gemisteHyp.length > 0 && <li>Niet overwogen: {gemisteHyp.join(", ")}.</li>}
          {fouteHyp.length > 0 && <li>Minder passend: {fouteHyp.join(", ")}.</li>}
          {vrij.length > 0 && <li>Ook overwogen (past hier niet direct): {vrij.join(", ")}.</li>}
          <OorzaakTerugblik inzet={inzet} teksten={hypTeksten(inzet, hyp, vrij)} oorzaken={oorzaken} />
          {nietVerwacht.length > 0 && <li>Aanwezig maar niet verwacht: {nietVerwacht.map((x) => BEVINDING_LABEL[x]).join(", ")}.</li>}
          {teVeelVerwacht.length > 0 && <li>Verwacht, maar past niet bij dit beeld: {teVeelVerwacht.map((x) => BEVINDING_LABEL[x]).join(", ")}.</li>}
          {pat.vergeten.length > 0 && <li>Vergeten mee te nemen: {pat.vergeten.map((x) => functieLabel(x, profiel)).join(", ")}.</li>}
          {pat.afgeraden.length > 0 && <li>Minder geschikt materiaal: {pat.afgeraden.map((x) => functieLabel(x, profiel)).join(", ")}.</li>}
          {pat.overbodigMat.length > 0 && <li>Extra gesjouwd: {pat.overbodigMat.map((x) => keuzeLabel(x, profiel)).join(", ")}.</li>}
          <ExtraInzetTerugkoppeling inzet={inzet} pat={pat} />
          {ond.gemist.length > 0 && (
            <li>
              Gemist onderzoek:
              <ul className="ml-5 mt-1 list-disc space-y-1">
                {ond.gemist.map((id) => (
                  <li key={id}>
                    <b>{onderzoekLabel(inzet, id)}</b>: {inzet.onderzoek[id].uitkomst}
                  </li>
                ))}
              </ul>
            </li>
          )}
          {ond.overbodig.length > 0 && <li>Voegde hier weinig toe: {ond.overbodig.map((x) => onderzoekLabel(inzet, x)).join(", ")}.</li>}
          {gemisteHyp.length + nietVerwacht.length + pat.vergeten.length + ond.gemist.length === 0 && <li>Je inschatting vooraf klopte goed met wat je aantrof.</li>}
        </ul>
        <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{inzet.pat.uitleg}</p>
      </Blok>

      <Blok titel="Nabespreking">
        <p className="text-sm text-slate-700">{inzet.nabespreking}</p>
        {zwak.length > 0 && (
          <div className="pt-2 text-sm">
            <p className="font-semibold">Nog even nalezen:</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {zwak.map((p) =>
                PAGE[p] ? (
                  <Link key={p} href={pageHref(p)} target="_blank" className="rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200">
                    <Icon naam="boek" size={14} /> {PAGE[p].title}
                  </Link>
                ) : null,
              )}
            </div>
          </div>
        )}
      </Blok>

      {inzet.controleren && inzet.controleren.length > 0 && (
        <Controlepunten punten={inzet.controleren} />
      )}

      <div className="flex flex-wrap justify-center gap-2 text-sm">
        {inzet.protocollen.map((p) =>
          PAGE[p] ? (
            <Link key={p} href={pageHref(p)} target="_blank" className="rounded-lg bg-white px-3 py-1.5 kaart hover:bg-slate-50">
              <Icon naam="boek" size={14} /> {PAGE[p].title}
            </Link>
          ) : null,
        )}
      </div>
      <p className="text-center text-xs text-slate-400">Bron: {inzet.bron}</p>
      <div className="flex justify-center gap-3 pt-1">
        <button onClick={opnieuw} className="knop bg-white px-4 py-2 font-semibold">
          Opnieuw
        </button>
        <Link href="/casussen" className="knop bg-ambu-blauw px-4 py-2 font-semibold text-white">
          Volgende inzet
        </Link>
      </div>
    </div>
  );
}
