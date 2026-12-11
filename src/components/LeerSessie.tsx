"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useProgress, MC_NODIG } from "@/lib/progress";
import { afleiders, cardsVoor, maskeer, STAPEL, status, teLeren, volgende } from "@/lib/leerpad";
import { CARD_TYPES, pageHref } from "@/lib/data";
import type { Card } from "@/lib/types";

type Fase = "intro" | "oefenen" | "klaar";

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function Md({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

export function LeerSessie({ pageId, title, intro }: { pageId: string; title: string; intro: React.ReactNode }) {
  const { progress, ready, markGelezen, answerMc } = useProgress();
  const [fase, setFase] = useState<Fase | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  const [gekozen, setGekozen] = useState<number | null>(null);
  const [goed, setGoed] = useState(0);
  const [beurten, setBeurten] = useState(0);
  const [uitStapel, setUitStapel] = useState(0);
  const [uitkomst, setUitkomst] = useState<"weg" | "achteraan" | "straks">("weg");

  const st = ready ? status(pageId, progress) : null;
  const effectieveFase: Fase = fase ?? (progress.gelezen[pageId] ? "oefenen" : "intro");

  function startStapel() {
    const open = teLeren(pageId, progress);
    // kaarten waar je al mee bezig was eerst
    const sorted = [...open].sort((a, b) => (progress.mc[b.id] ?? 0) - (progress.mc[a.id] ?? 0));
    const stapel = shuffle(sorted.slice(0, STAPEL));
    setQueue(stapel);
    setUitStapel(stapel.length);
    setGekozen(null);
    setGoed(0);
    setBeurten(0);
    setFase(stapel.length ? "oefenen" : "klaar");
  }

  const current = queue[0];
  const vraag = useMemo(() => {
    if (!current) return null;
    const fout = afleiders(current);
    if (fout.length < 2) return { opties: [current.back], juist: 0, open: true };
    const opties = shuffle([current.back, ...fout]);
    return { opties, juist: opties.indexOf(current.back), open: false };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, beurten]);

  function antwoord(ok: boolean, idx: number) {
    if (!current || gekozen !== null) return;
    setGekozen(idx);
    const n = (progress.mc[current.id] ?? 0) + 1;
    answerMc(current.id, ok);
    if (ok) setGoed((g) => g + 1);
    // volgorde bepalen voor na "verder"
    setUitkomst(ok && n >= MC_NODIG ? "weg" : ok ? "achteraan" : "straks");
  }

  function verder() {
    if (!current) return;
    const rest = queue.slice(1);
    if (uitkomst === "achteraan") rest.push(current);
    if (uitkomst === "straks") rest.splice(Math.min(2, rest.length), 0, current);
    setQueue(rest);
    setGekozen(null);
    setBeurten((b) => b + 1);
    if (!rest.length) setFase("klaar");
  }

  if (!ready || !st) return null;
  const totaal = cardsVoor(pageId).length;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="text-sm text-slate-500">
        <Link href="/leerpad">← Leerpad</Link>
      </div>
      <header className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm text-slate-500">
            {st.geleerd}/{totaal} kaarten geleerd · <Link href={pageHref(pageId)}>naslag</Link>
          </p>
        </div>
        <div className="flex gap-1 rounded-xl bg-white p-1 text-sm shadow-sm">
          <Stap on={effectieveFase === "intro"} n={1} onClick={() => setFase("intro")}>
            Lezen
          </Stap>
          <Stap on={effectieveFase !== "intro"} n={2} onClick={startStapel}>
            Oefenen
          </Stap>
        </div>
      </header>

      {effectieveFase === "intro" && (
        <>
          {intro}
          <button
            onClick={() => {
              if (!progress.gelezen[pageId]) markGelezen(pageId);
              startStapel();
            }}
            className="w-full rounded-xl bg-ambu-groen py-4 text-lg font-bold text-white shadow hover:brightness-110"
          >
            Gelezen, start met oefenen →
          </button>
        </>
      )}

      {effectieveFase === "oefenen" && !queue.length && (
        <div className="space-y-3 rounded-2xl bg-white p-6 text-center shadow">
          <p>
            {st.geleerd === totaal
              ? "Je hebt alle kaarten van dit onderwerp geleerd. Ze komen terug bij Herhalen."
              : `Klaar voor een stapel van max. ${STAPEL} kaarten? ${totaal - st.geleerd} kaarten te gaan.`}
          </p>
          {st.geleerd < totaal && (
            <button onClick={startStapel} className="rounded-xl bg-ambu-groen px-6 py-3 font-bold text-white">
              Start stapel
            </button>
          )}
        </div>
      )}

      {effectieveFase === "oefenen" && current && vraag && (
        <>
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full bg-ambu-groen transition-all" style={{ width: `${(beurten / Math.max(1, beurten + queue.length)) * 100}%` }} />
            </div>
            <span>
              {queue.length} te gaan · stapel van {uitStapel}
            </span>
          </div>
          <div key={current.id + beurten} className="pop rounded-2xl bg-white shadow-md">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-2 text-xs">
              <span className="rounded-full bg-slate-100 px-2 py-0.5">{CARD_TYPES[current.type] ?? current.type}</span>
              <span className="text-slate-400">
                {"●".repeat(progress.mc[current.id] ?? 0)}
                {"○".repeat(Math.max(0, MC_NODIG - (progress.mc[current.id] ?? 0)))} {MC_NODIG}x goed = geleerd
              </span>
            </div>
            <div className="px-5 py-4 text-[17px]">
              <Md>{current.front}</Md>
            </div>
            <div className="grid gap-2 px-5 pb-5">
              {vraag.open ? (
                gekozen === null ? (
                  <div className="space-y-2">
                    <p className="text-sm text-slate-500">Bedenk het antwoord en bekijk het dan.</p>
                    <button onClick={() => setGekozen(-1)} className="w-full rounded-xl bg-ambu-donker py-3 font-bold text-white">
                      Toon antwoord
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-green-50 p-3 text-sm">
                      <Md>{current.back}</Md>
                    </div>
                    {gekozen === -1 && (
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => antwoord(false, -2)} className="rounded-xl bg-red-500 py-2 font-semibold text-white">
                          Nog niet
                        </button>
                        <button onClick={() => antwoord(true, -3)} className="rounded-xl bg-ambu-groen py-2 font-semibold text-white">
                          Wist ik
                        </button>
                      </div>
                    )}
                  </div>
                )
              ) : (
                vraag.opties.map((o, i) => {
                  const isJuist = i === vraag.juist;
                  const style =
                    gekozen === null
                      ? "bg-slate-50 hover:bg-ambu-geel/40 border-slate-200"
                      : isJuist
                        ? "bg-green-100 border-green-500"
                        : i === gekozen
                          ? "bg-red-100 border-red-400 shake"
                          : "bg-slate-50 border-slate-200 opacity-50";
                  return (
                    <button key={i} onClick={() => antwoord(isJuist, i)} className={`rounded-xl border-2 px-4 py-2 text-left text-sm transition ${style}`}>
                      <Md>{maskeer(current, o)}</Md>
                    </button>
                  );
                })
              )}
            </div>
            {gekozen !== null && gekozen !== -1 && (
              <div className="border-t border-slate-100 px-5 py-3 text-sm">
                {uitkomst === "weg" ? "🎉 Geleerd! Deze kaart komt terug bij Herhalen." : uitkomst === "achteraan" ? "✅ Goed! Nog één keer, dan zit hij erin." : "❌ Geen probleem, deze komt zo terug."}
              </div>
            )}
          </div>
          {gekozen !== null && gekozen !== -1 && (
            <button onClick={verder} className="w-full rounded-xl bg-ambu-donker py-3 font-bold text-white">
              Verder →
            </button>
          )}
        </>
      )}

      {effectieveFase === "klaar" && (
        <Klaar pageId={pageId} goed={goed} beurten={beurten} opnieuw={startStapel} />
      )}
    </div>
  );
}

function Klaar({ pageId, goed, beurten, opnieuw }: { pageId: string; goed: number; beurten: number; opnieuw: () => void }) {
  const { progress } = useProgress();
  const st = status(pageId, progress);
  const next = volgende(progress);
  return (
    <div className="pop space-y-3 rounded-2xl bg-white p-6 text-center shadow">
      <div className="text-5xl">{st.status === "klaar" ? "🏅" : "💪"}</div>
      <h2 className="text-xl font-extrabold">Stapel klaar!</h2>
      <p className="text-sm text-slate-600">
        {goed} van de {beurten} antwoorden goed. {st.geleerd}/{st.totaal} kaarten van dit onderwerp geleerd.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {st.status !== "klaar" && (
          <button onClick={opnieuw} className="rounded-xl bg-ambu-groen px-4 py-2 font-semibold text-white">
            Volgende stapel
          </button>
        )}
        {next && next.id !== pageId && (
          <Link href={`/leerpad/${next.cat}/${next.slug}`} className="rounded-xl bg-ambu-geel px-4 py-2 font-semibold">
            Verder: {next.title}
          </Link>
        )}
        <Link href="/leerpad" className="rounded-xl bg-slate-100 px-4 py-2 font-semibold">
          Leerpad
        </Link>
      </div>
    </div>
  );
}

function Stap({ on, n, onClick, children }: { on: boolean; n: number; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded-lg px-3 py-1.5 font-semibold ${on ? "bg-ambu-donker text-white" : "text-slate-500"}`}>
      {n}. {children}
    </button>
  );
}
