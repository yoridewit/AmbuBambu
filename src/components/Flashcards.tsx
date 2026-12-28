"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CARDS, CARD_TYPES, PAGE, THEMA, THEMAS, PROTOCOLS, pageHref } from "@/lib/data";
import { useProgress } from "@/lib/progress";
import { isDue, previewInterval, type Rating } from "@/lib/srs";
import type { Card } from "@/lib/types";
import { Icon, Uitslag } from "./Icon";


export function Flashcards() {
  const sp = useSearchParams();
  const { progress, ready, reviewCard } = useProgress();
  const [thema, setThema] = useState(sp.get("thema") ?? "");
  const [type, setType] = useState(sp.get("type") ?? "");
  const [pageId, setPageId] = useState(sp.get("p") ?? "");
  const [queue, setQueue] = useState<Card[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [goed, setGoed] = useState(0);

  const pool = useMemo(
    () => CARDS.filter((c) => (!thema || c.thema === thema) && (!type || c.type === type) && (!pageId || c.pageId === pageId)),
    [thema, type, pageId],
  );
  const now = Date.now();
  const dueCards = pool.filter((c) => isDue(progress.cards[c.id], now));
  const newCards = pool.filter((c) => !progress.cards[c.id]);

  const start = useCallback(
    (alles = false) => {
      const due = [...dueCards].sort((a, b) => progress.cards[a.id].d - progress.cards[b.id].d);
      setQueue(alles ? shuffle(pool) : due);
      setFlipped(false);
      setDone(0);
      setGoed(0);
    },
    [dueCards, pool, progress.cards],
  );

  const current = queue?.[0];

  const rate = useCallback(
    (r: Rating) => {
      if (!current || !queue) return;
      reviewCard(current.id, r);
      setDone((d) => d + 1);
      if (r >= 2) setGoed((g) => g + 1);
      const rest = queue.slice(1);
      if (r === 0) rest.splice(Math.min(3, rest.length), 0, current);
      setQueue(rest);
      setFlipped(false);
    },
    [current, queue, reviewCard],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!current) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) rate((Number(e.key) - 1) as Rating);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, flipped, rate]);

  if (!ready) return null;

  // ---------- startscherm ----------
  if (!queue) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold">🃏 Herhalen</h1>
        <p className="text-sm text-slate-600">
          Hier herhaal je kaarten die je in het <Link href="/leerpad" className="font-semibold text-ambu-blauw underline">Leerpad</Link> al hebt geleerd. Je haalt
          het antwoord nu uit je hoofd. Kaarten die je lastig vindt komen snel terug, kaarten die je goed kent pas na dagen of weken.
        </p>
        <div className="grid gap-3 rounded-2xl bg-white p-4 kaart sm:grid-cols-3">
          <Select label="Thema" value={thema} onChange={setThema} options={[["", "Alle thema's"], ...THEMAS.map((t) => [t.key, t.label] as [string, string])]} />
          <Select label="Soort" value={type} onChange={setType} options={[["", "Alle soorten"], ...Object.entries(CARD_TYPES)]} />
          <Select
            label="Protocol"
            value={pageId}
            onChange={setPageId}
            options={[["", "Alle protocollen"], ...PROTOCOLS.map((p) => [p.id, p.title] as [string, string]), ...(pageId && !PAGE[pageId]?.cat.endsWith("protocollen") && PAGE[pageId] ? [[pageId, PAGE[pageId].title] as [string, string]] : [])]}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Info n={dueCards.length} label="klaar om te herhalen" />
          <Info n={pool.length - newCards.length} label="al geleerd" />
          <Info n={pool.length} label="kaarten in deze selectie" />
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => start(false)}
            disabled={!dueCards.length}
            className="rounded-full bg-ambu-blauw px-5 py-3 font-bold text-white kaart hover:brightness-110 disabled:opacity-40"
          >
            Herhaal ({dueCards.length})
          </button>
          <Link href="/leerpad" className="rounded-full bg-ambu-blauw text-white px-5 py-3 font-bold kaart">
            Nieuwe kaarten leren
          </Link>
          <button onClick={() => start(true)} disabled={!pool.length} className="rounded-xl bg-white px-5 py-3 font-semibold kaart hover:bg-slate-50 disabled:opacity-40">
            Vrij oefenen (alles)
          </button>
        </div>
        {!dueCards.length && (
          <p className="rounded-xl bg-ambu-geel/40 p-3 text-sm">
            {pool.length - newCards.length === 0
              ? "Je hebt hier nog geen kaarten geleerd. Begin in het Leerpad: eerst lezen, dan meerkeuze."
              : "Niets te herhalen in deze selectie. Kom later terug, of leer nieuwe kaarten in het Leerpad."}
          </p>
        )}
      </div>
    );
  }

  // ---------- klaar ----------
  if (!current) {
    return (
      <div className="pop mx-auto max-w-md space-y-4 rounded-2xl bg-white p-8 text-center kaart">
        <Uitslag goed />
        <h2 className="text-xl font-extrabold">Sessie klaar!</h2>
        <p className="text-slate-600">
          {done} kaarten beoordeeld, waarvan {goed} goed ({done ? Math.round((goed / done) * 100) : 0}%).
        </p>
        <div className="flex justify-center gap-3">
          <button onClick={() => setQueue(null)} className="rounded-full bg-ambu-blauw px-4 py-2 font-semibold text-white">
            Nieuwe sessie
          </button>
          <Link href="/" className="rounded-xl bg-slate-100 px-4 py-2 font-semibold">
            Naar dashboard
          </Link>
        </div>
      </div>
    );
  }

  // ---------- kaart ----------
  const state = progress.cards[current.id];
  const page = PAGE[current.pageId];
  const th = current.thema ? THEMA[current.thema] : null;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <button onClick={() => setQueue(null)} className="hover:text-slate-800">
          <Icon naam="kruis" size={14} /> Stop
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-ambu-blauw transition-all" style={{ width: `${(done / (done + queue.length)) * 100}%` }} />
        </div>
        <span className="tabular-nums">{queue.length} te gaan</span>
      </div>

      <div key={current.id + done} className="pop rounded-2xl bg-white kaart">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-2.5 text-xs">
          {th && (
            <span className="rounded-full bg-ambu-blauw/10 px-2 py-0.5 font-semibold text-ambu-blauw">
              {th.label}
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-2 py-0.5">{CARD_TYPES[current.type] ?? current.type}</span>
          {!state && <span className="rounded-full bg-ambu-geel px-2 py-0.5 font-semibold">Nieuw</span>}
          {current.controleren && <span className="rounded-full bg-ambu-geel/40 px-2 py-0.5 text-ambu-donker">zelf samengesteld: controleer</span>}
        </div>
        <div className="md min-h-32 px-5 py-5 text-[17px]">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{current.front}</ReactMarkdown>
        </div>
        {flipped ? (
          <div className="md border-t-2 border-dashed border-ambu-blauw/30 bg-ambu-blauw/5 px-5 py-5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{current.back}</ReactMarkdown>
            {page && (
              <p className="mt-3 text-xs">
                <Link href={pageHref(page.id)} target="_blank">
                  <Icon naam="boek" size={14} /> {page.title} openen
                </Link>
                {current.bron && <span className="text-slate-500"> · bron: {current.bron}</span>}
              </p>
            )}
          </div>
        ) : null}
      </div>

      {!flipped ? (
        <button onClick={() => setFlipped(true)} className="w-full rounded-full bg-ambu-blauw py-4 text-lg font-bold text-white kaart hover:brightness-125">
          Toon antwoord <span className="text-xs font-normal opacity-60">(spatie)</span>
        </button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              [0, "Opnieuw", "bg-red-500"],
              [1, "Moeilijk", "bg-ambu-geel"],
              [2, "Goed", "bg-ambu-blauw"],
              [3, "Makkelijk", "bg-ambu-blauw"],
            ] as [Rating, string, string][]
          ).map(([r, l, c]) => (
            <button key={r} onClick={() => rate(r)} className={`${c} rounded-xl py-3 text-white kaart hover:brightness-110`}>
              <div className="font-bold">{l}</div>
              <div className="text-[11px] opacity-80">{previewInterval(state, r)}</div>
            </button>
          ))}
        </div>
      )}
      <p className="text-center text-xs text-slate-400">Tip: spatie = omdraaien, toetsen 1 - 4 = beoordelen</p>
    </div>
  );
}

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-slate-500">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-normal text-slate-900">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function Info({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 kaart">
      <div className="text-3xl font-extrabold text-ambu-donker">{n}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}
