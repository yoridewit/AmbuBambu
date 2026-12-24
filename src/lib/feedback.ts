"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { User } from "firebase/auth";
import { fb } from "./firebase";
import { useProgress } from "./progress";

export const SOORTEN = [
  { id: "inhoud", label: "Fout in de inhoud", emoji: "🩺" },
  { id: "bug", label: "Werkt niet goed", emoji: "🐞" },
  { id: "idee", label: "Idee", emoji: "💡" },
  { id: "anders", label: "Anders", emoji: "💬" },
] as const;
export type Soort = (typeof SOORTEN)[number]["id"];
export type Status = "nieuw" | "afgehandeld";
export const MAX_TEKST = 2000;

export type Feedback = {
  id: string;
  soort: Soort;
  tekst: string;
  /** pagina waar de feedback over gaat, bijv. /inzet/acs-1 */
  pad: string;
  /** leesbare plek binnen die pagina, bijv. "Inzet: … · vraag 2: …" */
  plek: string;
  email: string | null;
  status: Status;
  gemaakt: Date | null;
};

/* ---------- waar is de gebruiker nu? ---------- */

let plek = "";
const luisteraars = new Set<() => void>();
function zetPlek(p: string) {
  plek = p;
  luisteraars.forEach((l) => l());
}

/** Laat een scherm vertellen waar de gebruiker precies is, zodat dat met de feedback meegaat. */
export function useFeedbackPlek(tekst: string) {
  // quizvragen zijn markdown: opmaaktekens en regeleinden weg, en niet te lang
  const p = tekst.replace(/^\s*>+/gm, " ").replace(/\*\*/g, "").replace(/\s+/g, " ").trim().slice(0, 200);
  useEffect(() => {
    zetPlek(p);
    return () => zetPlek("");
  }, [p]);
}

export function useHuidigePlek() {
  return useSyncExternalStore(
    (l) => {
      luisteraars.add(l);
      return () => luisteraars.delete(l);
    },
    () => plek,
    () => "",
  );
}

/* ---------- opslag ---------- */

export async function stuurFeedback(f: { soort: Soort; tekst: string; pad: string; plek: string }, user: User) {
  const { db } = fb()!;
  const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
  await addDoc(collection(db, "feedback"), {
    soort: f.soort,
    tekst: f.tekst.trim().slice(0, MAX_TEKST),
    pad: f.pad.slice(0, 300),
    plek: f.plek.slice(0, 300),
    uid: user.uid,
    email: user.email,
    status: "nieuw",
    gemaakt: serverTimestamp(),
  });
}

export async function zetStatus(id: string, status: Status) {
  const { doc, updateDoc } = await import("firebase/firestore");
  await updateDoc(doc(fb()!.db, "feedback", id), { status });
}

export async function verwijderFeedback(id: string) {
  const { doc, deleteDoc } = await import("firebase/firestore");
  await deleteDoc(doc(fb()!.db, "feedback", id));
}

/** Volgt alle feedback live, nieuwste eerst. Alleen de admin mag dit volgens firestore.rules. */
export function volgFeedback(onData: (f: Feedback[]) => void, onFout: (e: Error) => void) {
  let gestopt = false;
  let stop = () => {};
  (async () => {
    const { collection, limit, onSnapshot, orderBy, query } = await import("firebase/firestore");
    if (gestopt) return;
    stop = onSnapshot(
      query(collection(fb()!.db, "feedback"), orderBy("gemaakt", "desc"), limit(500)),
      (snap) => onData(snap.docs.map((d) => ({ ...d.data(), id: d.id, gemaakt: d.data().gemaakt?.toDate() ?? null }) as Feedback)),
      onFout,
    );
  })().catch(onFout);
  return () => {
    gestopt = true;
    stop();
  };
}

/** Feedback als platte tekst om in een AI-chatbot te plakken. Bewust zonder e-mailadressen van testers. */
export function feedbackAlsTekst(lijst: Feedback[]) {
  const berichten = lijst.map((f, i) => {
    const soort = SOORTEN.find((s) => s.id === f.soort)?.label ?? f.soort;
    const datum = f.gemaakt?.toLocaleString("nl-NL", { dateStyle: "medium", timeStyle: "short" }) ?? "onbekend";
    const waar = f.plek ? `${f.plek} (${f.pad})` : f.pad === "/feedback" ? "algemeen" : f.pad;
    return `## ${i + 1}. ${soort}\nDatum: ${datum}\nWaar: ${waar}\n\n${f.tekst}`;
  });
  return [`# Feedback van testers op AmbuBambu, een leerwebsite voor het Landelijk Protocol Ambulancezorg (${lijst.length})`, ...berichten].join("\n\n");
}

/* ---------- rol ---------- */

/**
 * Is de ingelogde gebruiker admin? null = nog niet bekend.
 * Dit bepaalt alleen wat de site laat zien; de echte controle zit in firestore.rules.
 */
export function useIsAdmin(): boolean | null {
  const { user } = useProgress();
  const uid = user?.uid;
  const [rol, setRol] = useState<{ uid: string; admin: boolean } | null>(null);
  useEffect(() => {
    if (!uid) return;
    let actueel = true;
    (async () => {
      const { doc, getDoc } = await import("firebase/firestore");
      const snap = await getDoc(doc(fb()!.db, "admins", uid));
      if (actueel) setRol({ uid, admin: snap.exists() });
    })().catch((e) => {
      console.error("[rol] ophalen mislukt", e);
      if (actueel) setRol({ uid, admin: false });
    });
    return () => {
      actueel = false;
    };
  }, [uid]);
  if (!uid) return false;
  return rol?.uid === uid ? rol.admin : null;
}
