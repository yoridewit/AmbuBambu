"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { maakOpgave, controleer, fmt, type RekenOpgave } from "@/lib/rekenen";
import { useProgress, XP } from "@/lib/progress";
import { useFeedbackPlek } from "@/lib/feedback";
import { pageHref } from "@/lib/data";
import { Icon } from "./Icon";

export function Rekenen() {
  const { recordQuiz } = useProgress();
  const [o, setO] = useState<RekenOpgave | null>(null);
  const [input, setInput] = useState("");
  const [res, setRes] = useState<null | boolean>(null);
  const [reeks, setReeks] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useFeedbackPlek(o ? `Rekentrainer: ${o.dose.med}, ${o.dose.line} (${fmt(o.gewicht)} kg)` : "Rekentrainer");

  useEffect(() => setO(maakOpgave()), []);

  function check(e: React.FormEvent) {
    e.preventDefault();
    if (!o || res !== null || !input) return;
    const ok = controleer(o, input);
    setRes(ok);
    setReeks((r) => (ok ? r + 1 : 0));
    recordQuiz(o.dose.pageId, ok, XP.rekenGoed);
  }
  function volgende() {
    setO(maakOpgave());
    setInput("");
    setRes(null);
    setTimeout(() => ref.current?.focus(), 0);
  }

  if (!o) return null;
  const [a, b] = o.antwoord;
  const wie = o.dose.group === "kind" ? "Kind" : o.dose.group?.includes("pasgeborene") ? "Pasgeborene" : "Volwassene";
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-extrabold">Rekentrainer</h1>
      <p className="text-sm text-slate-600">Reken de dosis uit op basis van het gewicht. Bij een bereik is elk antwoord binnen het bereik goed. Let op maximale doses!</p>
      <div className="flex items-center gap-2 text-sm">
        <span className="rounded-full bg-ambu-geel px-3 py-1 font-bold">Reeks {reeks}</span>
      </div>
      <form onSubmit={check} className="pop space-y-4 rounded-2xl bg-white p-5 kaart" key={o.dose.line + o.gewicht}>
        <div className="text-sm text-slate-500">
          {o.dose.protocol}
          {o.dose.context ? ` › ${o.dose.context}` : ""}
        </div>
        <div className="text-lg">
          <b>{wie}</b> van <b className="text-ambu-blauw">{fmt(o.gewicht)} kg</b>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <Icon naam="pil" size={16} /> <b>{o.dose.med}</b>: {o.dose.line}
          {o.dose.notes.length > 0 && <div className="mt-1 text-xs italic text-slate-500">{o.dose.notes.join(" · ")}</div>}
        </div>
        <label className="block text-sm font-semibold">
          Hoeveel {o.eenheid} geef je{o.alleenMax ? " maximaal" : ""}?
          <div className="mt-1 flex gap-2">
            <input
              ref={ref}
              autoFocus
              inputMode="decimal"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={res !== null}
              className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-lg outline-none focus:border-ambu-blauw"
              placeholder="bijv. 1,8"
            />
            <span className="self-center font-semibold">{o.eenheid}</span>
          </div>
        </label>
        {res === null ? (
          <button className="w-full rounded-full bg-ambu-blauw py-3 font-bold text-white">Controleer</button>
        ) : (
          <div className={`rounded-xl p-4 text-sm ${res ? "bg-green-50" : "bg-red-50 shake"}`}>
            <p className="font-bold">{res ? <span className="text-green-800">Goed gerekend</span> : <span className="text-ambu-rood">Niet juist</span>}</p>
            <p className="mt-1">
              Antwoord: <b>{a === b ? fmt(a) : `${fmt(a)} - ${fmt(b)}`} {o.eenheid}</b>
            </p>
            <p className="mt-1 text-slate-600">{o.uitleg}</p>
            <Link href={pageHref(o.dose.pageId)} target="_blank" className="mt-2 inline-block text-xs text-blue-700 underline">
              <Icon naam="boek" size={14} /> protocol openen
            </Link>
          </div>
        )}
      </form>
      {res !== null && (
        <button onClick={volgende} className="w-full rounded-full bg-ambu-blauw py-3 font-bold text-white">
          Volgende som →
        </button>
      )}
      <p className="text-xs text-slate-400">
        Oefenhulp: controleer doseringen in de praktijk altijd tegen het actuele protocol en de ampulsterkte.
      </p>
    </div>
  );
}
