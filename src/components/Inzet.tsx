"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useProgress, XP } from "@/lib/progress";
import { THEMA, PAGE, pageHref } from "@/lib/data";
import { pageMastery } from "@/lib/mastery";
import {
  EXTRA,
  EXTRA_LABEL,
  LETTERS,
  LETTER_NAAM,
  MATERIAAL,
  MATERIAAL_LABEL,
  ONDERZOEK,
  ONDERZOEK_LABEL,
  inzetKey,
  scoreOnderzoek,
  scorePat,
  totaalScore,
  type Inzet,
  type Letter,
} from "@/lib/inzet";
import type { Progress } from "@/lib/types";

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
  const on = kleur === "groen" ? "border-ambu-groen bg-ambu-groen text-white" : "border-ambu-donker bg-ambu-geel text-ambu-donker";
  return (
    <button onClick={onClick} className={`rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition ${aan ? on : "border-slate-200 bg-white hover:border-slate-400"}`}>
      {children}
    </button>
  );
}

function Blok({ titel, sub, children }: { titel: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-bold">{titel}</h2>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
      {children}
    </section>
  );
}

function Balk({ label, pct }: { label: string; pct: number }) {
  const kleur = pct >= 0.8 ? "#16a34a" : pct >= 0.5 ? "#f59e0b" : "#ef4444";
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

function prioriteit(i: Inzet, p: Progress) {
  const best = p.casussen[inzetKey(i.id)];
  const m = i.protocollen.map((id) => pageMastery(id, p).pct);
  const beheersing = m.length ? m.reduce((a, b) => a + b, 0) / m.length : 0;
  // nog niet gedaan gaat voor; daarna laagste score en zwakste protocollen
  return (best === undefined ? -1 : best / 100) + beheersing;
}

export function InzetLijst({ inzetten }: { inzetten: Inzet[] }) {
  const { progress, ready } = useProgress();
  const [thema, setThema] = useState<string | null>(null);
  const aanbevolen = useMemo(() => (ready ? [...inzetten].sort((a, b) => prioriteit(a, progress) - prioriteit(b, progress))[0] : null), [inzetten, progress, ready]);
  const themas = [...new Set(inzetten.map((i) => i.thema))];
  const zichtbaar = inzetten.filter((i) => !thema || i.thema === thema);
  const gedaan = inzetten.filter((i) => progress.casussen[inzetKey(i.id)] !== undefined).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">🚨 Inzetten</h1>
        <p className="mt-1 text-sm text-slate-600">
          Van melding tot overdracht. Je doet eerst je <b>PAT/PAP</b>: wat verwacht je, welke spullen neem je mee en wat vraag je extra aan? Ter plaatse krijg je de
          primary survey in één keer, kies je gericht aanvullend onderzoek en neem je je besluiten. Je antwoorden tellen mee in je LPA-beheersing.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {gedaan} van {inzetten.length} gedaan
        </p>
      </div>

      {aanbevolen && (
        <Link href={`/inzet/${aanbevolen.id}`} className="block rounded-2xl bg-ambu-donker p-4 text-white shadow transition hover:-translate-y-0.5">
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
            <Link key={i.id} href={`/inzet/${i.id}`} className="group rounded-2xl bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="mb-2 flex items-center gap-2 text-xs">
                {th && (
                  <span className="rounded-full px-2 py-0.5 font-semibold text-white" style={{ background: th.kleur }}>
                    {th.label}
                  </span>
                )}
                <span className="rounded-full bg-slate-100 px-2 py-0.5">{i.niveau}</span>
                <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-ambu-rood">{i.melding.urgentie}</span>
                {best !== undefined && <span className="ml-auto font-bold text-ambu-groen">{best}% {best >= 90 ? "🏅" : ""}</span>}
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

export function InzetSpeler({ inzet }: { inzet: Inzet }) {
  const { recordCasus, recordQuiz } = useProgress();
  const [fase, setFase] = useState<Fase>("melding");
  const [hyp, setHyp] = useState<number[]>([]);
  const [verwacht, setVerwacht] = useState<Letter[]>([]);
  const [mat, setMat] = useState<string[]>(MATERIAAL.filter((m) => m.standaard).map((m) => m.id));
  const [extra, setExtra] = useState<string[]>([]);
  const [onderzoek, setOnderzoek] = useState<string[]>([]);
  const [onderzocht, setOnderzocht] = useState(false);
  const [vraag, setVraag] = useState(0);
  const [gekozen, setGekozen] = useState<number | null>(null);
  const [antwoorden, setAntwoorden] = useState<boolean[]>([]);

  const pat = useMemo(() => scorePat(inzet, { hypothesen: hyp, verwacht, materiaal: mat, extra }), [inzet, hyp, verwacht, mat, extra]);
  const ond = useMemo(() => scoreOnderzoek(inzet, onderzoek), [inzet, onderzoek]);
  const th = THEMA[inzet.thema];
  const stappen: Fase[] = ["melding", "pat", "terplaatse", "vragen", "klaar"];

  function opnieuw() {
    setFase("melding");
    setHyp([]);
    setVerwacht([]);
    setMat(MATERIAAL.filter((m) => m.standaard).map((m) => m.id));
    setExtra([]);
    setOnderzoek([]);
    setOnderzocht(false);
    setVraag(0);
    setGekozen(null);
    setAntwoorden([]);
    window.scrollTo({ top: 0 });
  }

  function kies(idx: number) {
    if (gekozen !== null) return;
    const v = inzet.vragen[vraag];
    const ok = v.opties[idx].juist;
    setGekozen(idx);
    setAntwoorden((a) => [...a, ok]);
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
    setGekozen(null);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href="/casussen">← Inzetten</Link>
        <div className="flex flex-1 gap-1">
          {stappen.map((s, i) => (
            <div key={s} className={`h-2 flex-1 rounded-full ${stappen.indexOf(fase) >= i ? "bg-ambu-groen" : "bg-slate-200"}`} />
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-ambu-donker p-5 text-white shadow">
        <div className="mb-1 flex items-center gap-2 text-xs text-white/60">
          📟 MELDING <span className="rounded bg-ambu-rood px-1.5 font-bold text-white">{inzet.melding.urgentie}</span>
          {th && (
            <span className="rounded-full px-2 text-white" style={{ background: th.kleur }}>
              {th.label}
            </span>
          )}
        </div>
        <h1 className="text-xl font-extrabold">{inzet.titel}</h1>
        <p className="mt-2 text-white/90">{inzet.melding.tekst}</p>
      </div>

      {fase === "melding" && (
        <button onClick={() => setFase("pat")} className="w-full rounded-xl bg-ambu-geel py-4 text-lg font-extrabold shadow hover:brightness-105">
          📋 PAT/PAP: voorbereiden
        </button>
      )}

      {fase === "pat" && (
        <div className="pop space-y-3">
          <Blok titel="1. Wat verwacht je?" sub="Kies je werkhypothesen (meerdere mogelijk).">
            <div className="flex flex-wrap gap-2">
              {inzet.pat.hypothesen.map((h, i) => (
                <Chip key={i} aan={hyp.includes(i)} onClick={() => setHyp(toggle(hyp, i))}>
                  {h.tekst}
                </Chip>
              ))}
            </div>
          </Blok>
          <Blok titel="2. Waar verwacht je afwijkingen?" sub="Tik de ABCDE-letters aan waar je op basis van de melding iets afwijkends verwacht.">
            <div className="flex gap-2">
              {LETTERS.map((l) => (
                <button
                  key={l}
                  onClick={() => setVerwacht(toggle(verwacht, l))}
                  className={`flex-1 rounded-xl border-2 py-2 text-center transition ${verwacht.includes(l) ? "border-ambu-rood bg-red-50" : "border-slate-200 bg-white"}`}
                >
                  <div className="text-xl font-extrabold">{l}</div>
                  <div className="text-[10px] text-slate-500">{LETTER_NAAM[l]}</div>
                </button>
              ))}
            </div>
          </Blok>
          <Blok titel="3. Wat neem je mee naar de patiënt?" sub="De spoedkoffer staat al aan. Monitor, zuurstof, uitzuigunit en perfusorpomp neem je los mee als je ze nodig denkt te hebben.">
            <div className="flex flex-wrap gap-2">
              {MATERIAAL.map((m) => (
                <Chip key={m.id} aan={mat.includes(m.id)} onClick={() => setMat(toggle(mat, m.id))}>
                  {m.emoji} {m.label}
                </Chip>
              ))}
            </div>
          </Blok>
          <Blok titel="4. Iets extra aanvragen?" sub="Laat leeg als je niets extra nodig hebt.">
            <div className="flex flex-wrap gap-2">
              {EXTRA.map((m) => (
                <Chip key={m.id} kleur="geel" aan={extra.includes(m.id)} onClick={() => setExtra(toggle(extra, m.id))}>
                  {m.emoji} {m.label}
                </Chip>
              ))}
            </div>
          </Blok>
          <button
            onClick={() => {
              setFase("terplaatse");
              window.scrollTo({ top: 0 });
            }}
            className="w-full rounded-xl bg-ambu-geel py-4 text-lg font-extrabold shadow hover:brightness-105"
          >
            🚨 Vertrekken
          </button>
        </div>
      )}

      {fase === "terplaatse" && (
        <div className="pop space-y-3">
          <PatTerugkoppeling inzet={inzet} pat={pat} />

          <Blok titel="👀 Ter plaatse">
            <p className="rounded-xl bg-slate-50 p-3 text-sm">{inzet.terPlaatse}</p>
          </Blok>

          <Blok titel="Primary survey" sub="Standaard uitgevoerd. Rood = afwijkend. Rechts zie je hoe dat zich verhoudt tot je verwachting.">
            <div className="divide-y divide-slate-100">
              {LETTERS.map((l) => {
                const af = inzet.afwijkend.includes(l);
                const vw = verwacht.includes(l);
                const label = af && vw ? "✓ verwacht" : af ? "⚠️ niet verwacht" : vw ? "verwacht, maar normaal" : "";
                return (
                  <div key={l} className="flex gap-3 py-2">
                    <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg font-extrabold ${af ? "bg-red-100 text-ambu-rood" : "bg-green-50 text-green-700"}`}>{l}</div>
                    <p className="flex-1 text-sm">{inzet.abcde[l]}</p>
                    {label && <span className={`shrink-0 self-start text-xs font-semibold ${af && vw ? "text-green-700" : af ? "text-ambu-rood" : "text-slate-400"}`}>{label}</span>}
                  </div>
                );
              })}
            </div>
          </Blok>

          <Blok titel="🔎 Gericht aanvullend onderzoek" sub={onderzocht ? `Ongeveer ${ond.minuten} minuten extra ter plaatse.` : "Kies alleen wat je besluitvorming verandert."}>
            {!onderzocht ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {ONDERZOEK.map((o) => (
                    <Chip key={o.id} aan={onderzoek.includes(o.id)} onClick={() => setOnderzoek(toggle(onderzoek, o.id))}>
                      {o.label}
                    </Chip>
                  ))}
                </div>
                <button onClick={() => setOnderzocht(true)} className="mt-2 w-full rounded-xl bg-ambu-donker py-3 font-bold text-white">
                  {onderzoek.length ? `Uitvoeren (${onderzoek.length})` : "Geen aanvullend onderzoek"}
                </button>
              </>
            ) : (
              <ul className="space-y-2">
                {onderzoek.length === 0 && <li className="text-sm text-slate-500">Je hebt geen aanvullend onderzoek gedaan.</li>}
                {onderzoek.map((id) => {
                  const r = inzet.onderzoek[id];
                  const badge = !r
                    ? { t: "⏱️ niet nodig", c: "bg-slate-200 text-slate-600", rand: "border-slate-200" }
                    : r.belang === "kern"
                      ? { t: "✅ essentieel", c: "bg-green-100 text-green-800", rand: "border-green-400" }
                      : { t: "👍 nuttig", c: "bg-sky-100 text-sky-800", rand: "border-sky-300" };
                  return (
                    <li key={id} className={`rounded-xl border-l-4 bg-slate-50 p-3 text-sm ${badge.rand} ${r ? "" : "text-slate-400"}`}>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <b className="text-slate-700">{ONDERZOEK_LABEL[id]}</b>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${badge.c}`}>{badge.t}</span>
                      </div>
                      {r ? r.uitkomst : "Geen bijzonderheden; verandert je beleid hier niet en kost wel tijd."}
                    </li>
                  );
                })}
                {ond.gemist.length > 0 ? (
                  <li className="rounded-xl border-l-4 border-ambu-rood bg-red-50 p-3 text-sm text-red-900">
                    <b>❌ Gemist (essentieel):</b> {ond.gemist.map((id) => ONDERZOEK_LABEL[id]).join(", ")}. De uitkomst zie je in de nabespreking.
                  </li>
                ) : (
                  <li className="rounded-xl bg-green-50 p-3 text-sm text-green-900">✅ Je hebt al het essentiële onderzoek gedaan.</li>
                )}
                <li className="text-xs text-slate-500">
                  Score onderzoek: <b>{Math.round(ond.score * 100)}%</b>. Essentieel = nodig voor je werkdiagnose of beleid. Nuttig = mag, kost geen punten. Niet nodig = kost tijd
                  en een paar punten.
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
              className="w-full rounded-xl bg-ambu-groen py-3 font-bold text-white"
            >
              Naar je besluiten →
            </button>
          )}
        </div>
      )}

      {fase === "vragen" && <VraagKaart inzet={inzet} idx={vraag} gekozen={gekozen} kies={kies} verder={volgendeVraag} />}

      {fase === "klaar" && <Nabespreking inzet={inzet} pat={pat} ond={ond} antwoorden={antwoorden} hyp={hyp} verwacht={verwacht} opnieuw={opnieuw} />}
    </div>
  );
}

function PatTerugkoppeling({ inzet, pat }: { inzet: Inzet; pat: ReturnType<typeof scorePat> }) {
  const items: { kleur: string; tekst: string }[] = [];
  for (const id of pat.vergeten) items.push({ kleur: "bg-red-50 text-red-900", tekst: `🧳 ${MATERIAAL_LABEL[id]} ligt nog in de wagen. Je loopt terug.` });
  for (const id of pat.afgeraden) items.push({ kleur: "bg-orange-50 text-orange-900", tekst: `⚠️ ${MATERIAAL_LABEL[id]}: ${inzet.pat.materiaal.afgeraden?.[id]}` });
  for (const id of pat.extraGemist) items.push({ kleur: "bg-red-50 text-red-900", tekst: `📞 Je had ${EXTRA_LABEL[id]} moeten aanvragen.` });
  for (const id of pat.extraOverbodig) items.push({ kleur: "bg-slate-100 text-slate-700", tekst: `${EXTRA_LABEL[id]} is hier niet nodig; je kunt cancelen.` });
  if (!items.length) items.push({ kleur: "bg-green-50 text-green-900", tekst: "✅ Je hebt alles wat je nodig hebt bij je." });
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

function VraagKaart({ inzet, idx, gekozen, kies, verder }: { inzet: Inzet; idx: number; gekozen: number | null; kies: (i: number) => void; verder: () => void }) {
  const v = inzet.vragen[idx];
  const volgorde = useMemo(() => husselVolgorde(v.opties.length, inzet.id + idx), [v, inzet.id, idx]);
  const soortLabel: Record<string, string> = { diagnose: "🩺 Werkdiagnose", behandeling: "💉 Behandeling", kennis: "📚 Kennis", ziekenhuis: "🏥 Ziekenhuis", beleid: "🧭 Beleid" };
  return (
    <div key={idx} className="pop space-y-4 rounded-2xl bg-white p-5 shadow-md">
      <div className="flex justify-between text-xs font-semibold text-slate-400">
        <span>{soortLabel[v.soort]}</span>
        <span>
          {idx + 1} / {inzet.vragen.length}
        </span>
      </div>
      {v.situatie && <p className="rounded-xl bg-slate-50 p-3 text-sm">{v.situatie}</p>}
      <p className="font-bold">{v.vraag}</p>
      <div className="grid gap-2">
        {volgorde.map((i) => {
          const o = v.opties[i];
          const style =
            gekozen === null
              ? "bg-slate-50 hover:bg-ambu-geel/40 border-slate-200"
              : o.juist
                ? "bg-green-100 border-green-500"
                : i === gekozen
                  ? "bg-red-100 border-red-400"
                  : "bg-slate-50 border-slate-200 opacity-60";
          return (
            <button key={i} onClick={() => kies(i)} className={`rounded-xl border-2 px-4 py-3 text-left text-sm transition ${style}`}>
              {o.tekst}
              {gekozen !== null && o.feedback && (i === gekozen || o.juist) && <span className="mt-1 block text-xs text-slate-600">{o.feedback}</span>}
            </button>
          );
        })}
      </div>
      {gekozen !== null && (
        <>
          <div className={`rounded-xl p-4 text-sm ${v.opties[gekozen].juist ? "bg-green-50" : "bg-red-50"}`}>
            <p className="mb-1 font-bold">{v.opties[gekozen].juist ? "✅ Goed!" : "❌ Niet de beste keuze"}</p>
            <p>{v.uitleg}</p>
            {PAGE[v.pagina] && (
              <Link href={pageHref(v.pagina)} className="mt-2 inline-block text-xs text-ambu-blauw underline">
                📖 {PAGE[v.pagina].title}
              </Link>
            )}
          </div>
          <button onClick={verder} className="w-full rounded-xl bg-ambu-donker py-3 font-bold text-white">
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
  ond,
  antwoorden,
  hyp,
  verwacht,
  opnieuw,
}: {
  inzet: Inzet;
  pat: ReturnType<typeof scorePat>;
  ond: ReturnType<typeof scoreOnderzoek>;
  antwoorden: boolean[];
  hyp: number[];
  verwacht: Letter[];
  opnieuw: () => void;
}) {
  const goed = antwoorden.filter(Boolean).length;
  const score = totaalScore(pat.totaal, ond.score, goed / inzet.vragen.length);
  const gemisteHyp = inzet.pat.hypothesen.filter((h, i) => h.past && !hyp.includes(i)).map((h) => h.tekst);
  const nietVerwacht = inzet.afwijkend.filter((l) => !verwacht.includes(l));
  const teVeelVerwacht = verwacht.filter((l) => !inzet.afwijkend.includes(l));
  const fouteVragen = inzet.vragen.filter((_, i) => antwoorden[i] === false);
  const zwak = [...new Set(fouteVragen.map((v) => v.pagina))];

  return (
    <div className="pop space-y-3">
      <div className="rounded-2xl bg-white p-6 text-center shadow">
        <div className="text-5xl">{score >= 90 ? "🏅" : score >= 70 ? "👍" : "📚"}</div>
        <h2 className="mt-1 text-2xl font-extrabold">{score}%</h2>
        <p className="text-sm text-slate-500">
          {goed} van {inzet.vragen.length} besluiten goed · ongeveer {ond.minuten} min aanvullend onderzoek
        </p>
      </div>

      <Blok titel="📊 Per onderdeel">
        <div className="space-y-2">
          <Balk label="PAT/PAP: hypothesen" pct={pat.hyp} />
          <Balk label="PAT/PAP: verwachte ABCDE-afwijkingen" pct={pat.abcde} />
          <Balk label="PAT/PAP: materiaal" pct={pat.mat} />
          <Balk label="PAT/PAP: extra inzet" pct={pat.extra} />
          <Balk label="Gericht onderzoek" pct={ond.score} />
          <Balk label="Besluiten en kennis" pct={goed / inzet.vragen.length} />
        </div>
      </Blok>

      <Blok titel="🔁 Wat je verwachtte en wat er was">
        <ul className="space-y-1.5 text-sm">
          {gemisteHyp.length > 0 && <li>🧠 Niet overwogen: {gemisteHyp.join(", ")}.</li>}
          {nietVerwacht.length > 0 && <li>⚠️ Afwijkend maar niet verwacht: {nietVerwacht.join(", ")}.</li>}
          {teVeelVerwacht.length > 0 && <li>Verwacht, maar normaal: {teVeelVerwacht.join(", ")}.</li>}
          {pat.vergeten.length > 0 && <li>🧳 Vergeten mee te nemen: {pat.vergeten.map((x) => MATERIAAL_LABEL[x]).join(", ")}.</li>}
          {pat.afgeraden.length > 0 && <li>🧳 Minder geschikt materiaal: {pat.afgeraden.map((x) => MATERIAAL_LABEL[x]).join(", ")}.</li>}
          {pat.overbodigMat.length > 0 && <li>🎒 Extra gesjouwd: {pat.overbodigMat.map((x) => MATERIAAL_LABEL[x]).join(", ")}.</li>}
          {pat.extraGemist.length > 0 && <li>📞 Niet aangevraagd: {pat.extraGemist.map((x) => EXTRA_LABEL[x]).join(", ")}.</li>}
          {ond.gemist.length > 0 && (
            <li>
              🔎 Gemist onderzoek:
              <ul className="ml-5 mt-1 list-disc space-y-1">
                {ond.gemist.map((id) => (
                  <li key={id}>
                    <b>{ONDERZOEK_LABEL[id]}</b>: {inzet.onderzoek[id].uitkomst}
                  </li>
                ))}
              </ul>
            </li>
          )}
          {ond.overbodig.length > 0 && <li>⏱️ Niet nodig voor je besluitvorming: {ond.overbodig.map((x) => ONDERZOEK_LABEL[x]).join(", ")}.</li>}
          {gemisteHyp.length + nietVerwacht.length + pat.vergeten.length + ond.gemist.length === 0 && <li>✅ Je inschatting vooraf klopte goed met wat je aantrof.</li>}
        </ul>
        <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{inzet.pat.uitleg}</p>
      </Blok>

      <Blok titel="💬 Nabespreking">
        <p className="text-sm text-slate-700">{inzet.nabespreking}</p>
        {zwak.length > 0 && (
          <div className="pt-2 text-sm">
            <p className="font-semibold">Nog even nalezen:</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {zwak.map((p) =>
                PAGE[p] ? (
                  <Link key={p} href={pageHref(p)} className="rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200">
                    📖 {PAGE[p].title}
                  </Link>
                ) : null,
              )}
            </div>
          </div>
        )}
      </Blok>

      {inzet.controleren && inzet.controleren.length > 0 && (
        <div className="rounded-xl bg-orange-50 p-3 text-xs text-orange-900">
          <b>⚠️ Nog te controleren:</b>
          <ul className="ml-4 mt-1 list-disc">
            {inzet.controleren.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-2 text-sm">
        {inzet.protocollen.map((p) =>
          PAGE[p] ? (
            <Link key={p} href={pageHref(p)} className="rounded-lg bg-white px-3 py-1.5 shadow-sm hover:bg-slate-50">
              📖 {PAGE[p].title}
            </Link>
          ) : null,
        )}
      </div>
      <p className="text-center text-xs text-slate-400">Bron: {inzet.bron}</p>
      <div className="flex justify-center gap-3 pt-1">
        <button onClick={opnieuw} className="rounded-xl bg-slate-100 px-4 py-2 font-semibold">
          Opnieuw
        </button>
        <Link href="/casussen" className="rounded-xl bg-ambu-groen px-4 py-2 font-semibold text-white">
          Volgende inzet
        </Link>
      </div>
    </div>
  );
}
