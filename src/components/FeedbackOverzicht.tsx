"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SOORTEN, feedbackAlsTekst, useIsAdmin, verwijderFeedback, volgFeedback, zetStatus, type Feedback, type Status } from "@/lib/feedback";

export function FeedbackOverzicht() {
  const admin = useIsAdmin();
  if (admin === null) return <div className="py-20 text-center text-slate-400">Laden…</div>;
  if (!admin)
    return (
      <div className="mx-auto max-w-lg space-y-3 rounded-2xl bg-white p-5 shadow-sm">
        <h1 className="text-xl font-extrabold">🔒 Alleen voor de admin</h1>
        <p className="text-sm text-slate-600">
          Ben jij de admin? <Link href="/account" className="text-blue-700 underline">Log dan in</Link> met je adminaccount.
        </p>
      </div>
    );
  return <Lijst />;
}

function Lijst() {
  const [lijst, setLijst] = useState<Feedback[] | null>(null);
  const [tab, setTab] = useState<Status>("nieuw");
  const [fout, setFout] = useState<string | null>(null);
  const [gekopieerd, setGekopieerd] = useState(false);

  useEffect(
    () =>
      volgFeedback(setLijst, (e) => {
        console.error("[feedback] laden mislukt", e);
        setFout("De feedback kon niet worden geladen.");
      }),
    [],
  );

  const doe = (actie: Promise<void>) => {
    setFout(null);
    actie.catch((e) => {
      console.error("[feedback] bijwerken mislukt", e);
      setFout("Bijwerken is niet gelukt.");
    });
  };
  async function kopieer() {
    setFout(null);
    try {
      await navigator.clipboard.writeText(feedbackAlsTekst(zichtbaar));
      setGekopieerd(true);
      setTimeout(() => setGekopieerd(false), 2500);
    } catch (e) {
      console.error("[feedback] kopiëren mislukt", e);
      setFout("Kopiëren is niet gelukt. Geeft je browser toegang tot het klembord?");
    }
  }
  const aantal = (s: Status) => lijst?.filter((f) => f.status === s).length ?? 0;
  const zichtbaar = lijst?.filter((f) => f.status === tab) ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-extrabold">🔑 Feedback van testers</h1>
      <div className="flex gap-2">
        {(["nieuw", "afgehandeld"] as const).map((s) => (
          <button key={s} onClick={() => setTab(s)} aria-pressed={tab === s} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === s ? "bg-ambu-donker text-white" : "bg-white shadow-sm"}`}>
            {s === "nieuw" ? "Nieuw" : "Afgehandeld"} ({aantal(s)})
          </button>
        ))}
      </div>
      {zichtbaar.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <button onClick={kopieer} className="rounded-xl bg-ambu-groen px-4 py-2 text-sm font-semibold text-white">
            <span aria-live="polite">{gekopieerd ? "✓ Gekopieerd" : `📋 Kopieer naar klembord (${zichtbaar.length})`}</span>
          </button>
          <span className="text-xs text-slate-500">Alles in deze lijst, zonder e-mailadressen.</span>
        </div>
      )}
      {fout && (
        <p role="alert" className="text-sm text-red-600">
          {fout}
        </p>
      )}
      {!lijst && !fout && <p className="text-slate-400">Laden…</p>}
      {lijst && zichtbaar.length === 0 && <p className="rounded-2xl bg-white p-5 text-sm text-slate-500 shadow-sm">{tab === "nieuw" ? "Geen nieuwe feedback." : "Nog niets afgehandeld."}</p>}
      {zichtbaar.map((f) => {
        const s = SOORTEN.find((x) => x.id === f.soort);
        return (
          <article key={f.id} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                {s?.emoji} {s?.label}
              </span>
              <span>{f.gemaakt?.toLocaleString("nl-NL", { dateStyle: "medium", timeStyle: "short" })}</span>
              <span>· {f.email ?? "geen e-mailadres"}</span>
            </div>
            <p className="whitespace-pre-wrap break-words">{f.tekst}</p>
            <p className="break-words text-xs text-slate-500">
              📍{" "}
              <Link href={f.pad} className="text-blue-700 underline">
                {f.plek || f.pad}
              </Link>
            </p>
            <div className="flex gap-2 text-sm">
              <button onClick={() => doe(zetStatus(f.id, f.status === "nieuw" ? "afgehandeld" : "nieuw"))} className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold hover:bg-slate-200">
                {f.status === "nieuw" ? "✓ Afgehandeld" : "↩ Terug naar nieuw"}
              </button>
              <button
                onClick={() => {
                  if (window.confirm("Deze feedback definitief verwijderen?")) doe(verwijderFeedback(f.id));
                }}
                className="ml-auto px-2 text-xs text-red-600 underline"
              >
                Verwijderen
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
