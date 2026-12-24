"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useProgress, XP } from "@/lib/progress";
import { useFeedbackPlek } from "@/lib/feedback";
import { THEMA, PAGE, pageHref } from "@/lib/data";
import type { Casus } from "@/lib/types";

type Kort = { id: string; titel: string; thema: string; niveau: string; melding: string; stappen: number };

export function CasusLijst({ casussen }: { casussen: Kort[] }) {
  const { progress } = useProgress();
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-extrabold">🚑 Korte casussen</h2>
      <p className="text-sm text-slate-600">
        De oudere, lineaire casussen. Een melding komt binnen en je loopt stap voor stap door de casus: beoordelen, werkdiagnose, behandeling en overdracht. Elke keuze krijgt feedback met de
        redenering uit het protocol.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {casussen.map((c) => {
          const best = progress.casussen[c.id];
          const th = THEMA[c.thema];
          return (
            <Link key={c.id} href={`/casussen/${c.id}`} className="group rounded-2xl bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="mb-2 flex items-center gap-2 text-xs">
                {th && (
                  <span className="rounded-full px-2 py-0.5 font-semibold text-white" style={{ background: th.kleur }}>
                    {th.label}
                  </span>
                )}
                <span className="rounded-full bg-slate-100 px-2 py-0.5">{c.niveau}</span>
                <span className="text-slate-400">{c.stappen} stappen</span>
                {best !== undefined && <span className="ml-auto font-bold text-ambu-groen">{best}% {best === 100 ? "🏅" : ""}</span>}
              </div>
              <h2 className="font-bold group-hover:underline">{c.titel}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{c.melding}</p>
            </Link>
          );
        })}
      </div>
      <p className="rounded-xl bg-orange-50 p-3 text-xs text-orange-900">
        ⚠️ De casussen zijn zelf samengesteld op basis van de LPA-export. Controleer ze tegen de actuele LPA en je lesstof. Eigen casussen toevoegen kan in{" "}
        <code>content/casussen.json</code>.
      </p>
    </div>
  );
}

export function CasusSpeler({ casus }: { casus: Casus }) {
  const { recordCasus, recordQuiz } = useProgress();
  const [stap, setStap] = useState(-1); // -1 = melding
  const [gekozen, setGekozen] = useState<number | null>(null);
  const [goed, setGoed] = useState(0);
  const [klaar, setKlaar] = useState(false);
  const opties = useMemo(() => {
    if (stap < 0) return [];
    const o = casus.stappen[stap].opties.map((x, i) => ({ ...x, i }));
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  }, [stap, casus]);

  const s = stap >= 0 ? casus.stappen[stap] : null;
  useFeedbackPlek(`Casus: ${casus.titel} · ${klaar ? "afsluiting" : s ? `stap ${stap + 1}` : "melding"}`);

  function kies(idx: number) {
    if (gekozen !== null || !s) return;
    setGekozen(idx);
    const ok = s.opties[idx].juist;
    if (ok) setGoed((g) => g + 1);
    recordQuiz(casus.protocollen[0], ok, 0);
  }
  function verder() {
    if (stap + 1 >= casus.stappen.length) {
      const score = Math.round((goed / casus.stappen.length) * 100);
      recordCasus(casus.id, score, goed * XP.casusStap);
      setKlaar(true);
      return;
    }
    setStap(stap + 1);
    setGekozen(null);
  }

  const th = THEMA[casus.thema];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href="/casussen">← Casussen</Link>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-ambu-groen transition-all" style={{ width: `${((klaar ? casus.stappen.length : Math.max(0, stap)) / casus.stappen.length) * 100}%` }} />
        </div>
      </div>

      <div className="rounded-2xl bg-ambu-donker p-5 text-white shadow">
        <div className="mb-1 flex items-center gap-2 text-xs text-white/60">
          📟 MELDING {th && <span className="rounded-full px-2 text-white" style={{ background: th.kleur }}>{th.label}</span>}
        </div>
        <h1 className="text-xl font-extrabold">{casus.titel}</h1>
        <p className="mt-2 text-white/90">{casus.melding}</p>
      </div>

      {klaar ? (
        <div className="pop space-y-3 rounded-2xl bg-white p-6 text-center shadow">
          <div className="text-5xl">{goed === casus.stappen.length ? "🏅" : goed >= casus.stappen.length / 2 ? "👍" : "📚"}</div>
          <h2 className="text-xl font-extrabold">
            {goed} van de {casus.stappen.length} goed
          </h2>
          <p className="text-left text-sm text-slate-700">{casus.afsluiting}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2 text-sm">
            {casus.protocollen.map((p) =>
              PAGE[p] ? (
                <Link key={p} href={pageHref(p)} className="rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200">
                  📖 {PAGE[p].title}
                </Link>
              ) : null,
            )}
          </div>
          <p className="text-xs text-slate-400">Bron: {casus.bron}</p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setStap(-1);
                setGekozen(null);
                setGoed(0);
                setKlaar(false);
              }}
              className="rounded-xl bg-slate-100 px-4 py-2 font-semibold"
            >
              Opnieuw
            </button>
            <Link href="/casussen" className="rounded-xl bg-ambu-groen px-4 py-2 font-semibold text-white">
              Volgende casus
            </Link>
          </div>
        </div>
      ) : stap < 0 ? (
        <button onClick={() => setStap(0)} className="w-full rounded-xl bg-ambu-geel py-4 text-lg font-extrabold shadow hover:brightness-105">
          🚨 Aanrijden!
        </button>
      ) : (
        s && (
          <div key={stap} className="pop space-y-4 rounded-2xl bg-white p-5 shadow-md">
            <div className="text-xs font-semibold text-slate-400">
              STAP {stap + 1} / {casus.stappen.length}
            </div>
            <p className="rounded-xl bg-slate-50 p-3">{s.situatie}</p>
            <p className="font-bold">{s.vraag}</p>
            <div className="grid gap-2">
              {opties.map((o) => {
                const style =
                  gekozen === null
                    ? "bg-slate-50 hover:bg-ambu-geel/40 border-slate-200"
                    : o.juist
                      ? "bg-green-100 border-green-500"
                      : o.i === gekozen
                        ? "bg-red-100 border-red-400"
                        : "bg-slate-50 border-slate-200 opacity-60";
                return (
                  <button key={o.i} onClick={() => kies(o.i)} className={`rounded-xl border-2 px-4 py-3 text-left transition ${style}`}>
                    {o.tekst}
                    {gekozen !== null && o.feedback && (o.i === gekozen || o.juist) && <span className="mt-1 block text-xs text-slate-600">{o.feedback}</span>}
                  </button>
                );
              })}
            </div>
            {gekozen !== null && (
              <>
                <div className={`rounded-xl p-4 text-sm ${s.opties[gekozen].juist ? "bg-green-50" : "bg-red-50"}`}>
                  <p className="mb-1 font-bold">{s.opties[gekozen].juist ? "✅ Goed!" : "❌ Niet de beste keuze"}</p>
                  <p>{s.uitleg}</p>
                </div>
                <button onClick={verder} className="w-full rounded-xl bg-ambu-donker py-3 font-bold text-white">
                  {stap + 1 >= casus.stappen.length ? "Afronden" : "Verder →"}
                </button>
              </>
            )}
          </div>
        )
      )}
    </div>
  );
}
