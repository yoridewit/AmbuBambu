"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MAX_TEKST, SOORTEN, stuurFeedback, useHuidigePlek, useIsAdmin, type Soort } from "@/lib/feedback";
import { useProgress } from "@/lib/progress";
import { Icon, Uitslag } from "./Icon";

/** Knop in de navigatie, dus op elk scherm. Opent een venster over de pagina heen: een lopende inzet blijft staan. */
export function FeedbackKnop({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const pad = usePathname();
  const plek = useHuidigePlek();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
        className={className}
      >
        {children}
      </button>
      <dialog
        ref={ref}
        aria-label="Feedback geven"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-left text-base text-[#14203d] shadow-xl backdrop:bg-black/50"
      >
        {open && (
          <div className="p-5">
            <div className="mb-3 flex items-center">
              <h2 className="text-lg font-extrabold">Feedback</h2>
              <button type="button" onClick={() => ref.current?.close()} aria-label="Sluiten" className="ml-auto grid h-8 w-8 place-items-center rounded-full bg-slate-100">
                <Icon naam="kruis" size={16} />
              </button>
            </div>
            <FeedbackFormulier pad={pad} plek={plek} />
          </div>
        )}
      </dialog>
    </>
  );
}

const CONCEPT_KEY = "ambubambu:feedbackconcept";

function FeedbackFormulier({ pad, plek }: { pad: string; plek: string }) {
  const { user, firebaseEnabled } = useProgress();
  const [soort, setSoort] = useState<Soort>("inhoud");
  const [tekst, setTekst] = useState("");
  const [status, setStatus] = useState<"invullen" | "bezig" | "verstuurd">("invullen");
  const [fout, setFout] = useState<string | null>(null);

  // een half getypt bericht blijft staan als je het venster even sluit
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is pas na hydratatie beschikbaar
      setTekst(sessionStorage.getItem(CONCEPT_KEY) ?? "");
    } catch {}
  }, []);
  function typ(t: string) {
    setTekst(t);
    try {
      sessionStorage.setItem(CONCEPT_KEY, t);
    } catch {}
  }

  async function verstuur(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !tekst.trim() || status === "bezig") return;
    if (!navigator.onLine) {
      setFout("Je hebt nu geen internet. Je bericht blijft staan, probeer het zo opnieuw.");
      return;
    }
    setFout(null);
    setStatus("bezig");
    try {
      await stuurFeedback({ soort, tekst, pad, plek }, user);
      typ("");
      setStatus("verstuurd");
    } catch (err) {
      console.error("[feedback] versturen mislukt", err);
      setFout("Versturen is niet gelukt. Je bericht blijft staan, probeer het later opnieuw.");
      setStatus("invullen");
    }
  }

  if (!firebaseEnabled) return <p className="rounded-xl bg-ambu-geel/25 p-3 text-sm text-ambu-donker">Feedback werkt pas als Firebase is gekoppeld. Zie de README.</p>;
  if (!user)
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-600">Log in om feedback te geven. Dan kunnen we reageren als we nog een vraag hebben. Een lopende inzet blijft bewaard.</p>
        <Link
          href="/account"
          onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          className="block w-full rounded-full bg-ambu-blauw py-3 text-center font-bold text-white"
        >
          Inloggen of account maken
        </Link>
      </div>
    );
  if (status === "verstuurd")
    return (
      <div className="space-y-3 text-center" role="status">
        <Uitslag goed />
        <p className="font-bold">Bedankt, je feedback is verstuurd!</p>
        <button type="button" onClick={() => setStatus("invullen")} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold">
          Nog iets doorgeven
        </button>
      </div>
    );
  return (
    <form onSubmit={verstuur} className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {SOORTEN.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={soort === s.id}
            onClick={() => setSoort(s.id)}
            className={`rounded-full border-2 px-3 py-1.5 text-sm font-semibold ${soort === s.id ? "border-ambu-blauw bg-ambu-blauw text-white" : "border-slate-200 bg-white"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <textarea
        value={tekst}
        onChange={(e) => typ(e.target.value)}
        required
        maxLength={MAX_TEKST}
        rows={5}
        aria-label="Je feedback"
        placeholder="Wat klopt er niet, of wat kan beter?"
        className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 outline-none focus:border-ambu-blauw"
      />
      {plek && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Gaat mee: <b>{plek}</b>
        </p>
      )}
      <p className="text-xs text-slate-500">
        Je e-mailadres ({user.email ?? "onbekend"}) gaat mee, zodat we kunnen reageren. Zet er geen patiëntgegevens in.
      </p>
      {fout && (
        <p role="alert" className="text-sm text-red-600">
          {fout}
        </p>
      )}
      <button disabled={!tekst.trim() || status === "bezig"} className="w-full rounded-full bg-ambu-blauw py-3 font-bold text-white disabled:opacity-50">
        {status === "bezig" ? "Versturen…" : "Verstuur"}
      </button>
    </form>
  );
}

/** Algemene feedbackpagina, los van een bepaald scherm. */
export function FeedbackPagina() {
  const admin = useIsAdmin();
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-extrabold">Feedback</h1>
      <p className="text-sm text-slate-600">
        Wat vind je van AmbuBambu? Gaat het over een bepaalde inzet of vraag, gebruik dan de knop <b>Feedback</b> in het menu op dat scherm. Dan zien we meteen waar het over gaat.
      </p>
      {admin && (
        <Link href="/admin/feedback" className="block rounded-xl bg-ambu-geel p-3 text-sm font-semibold">
          Alle feedback bekijken →
        </Link>
      )}
      <div className="rounded-2xl bg-white p-5 kaart">
        <FeedbackFormulier pad="/feedback" plek="" />
      </div>
    </div>
  );
}
