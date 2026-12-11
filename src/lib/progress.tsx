"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { fb, firebaseEnabled } from "./firebase";
import type { Progress } from "./types";
import { schedule, type Rating } from "./srs";
import { addDays, dayKey } from "./dates";

const LOCAL_KEY = "ambubambu:progress:v1";

export const XP = { kaart: 2, kaartGoed: 3, quizGoed: 5, rekenGoed: 6, casusStap: 10 };

function empty(): Progress {
  return {
    version: 1,
    xp: 0,
    streak: { current: 0, best: 0, lastDay: null },
    days: {},
    cards: {},
    quiz: {},
    casussen: {},
    dagdoel: 30,
    updatedAt: 0,
  };
}

function withStreak(p: Progress): Progress {
  const today = dayKey();
  let cur = 0;
  let k = p.days[today] ? today : addDays(today, -1);
  while (p.days[k]) {
    cur++;
    k = addDays(k, -1);
  }
  const lastDay = Object.keys(p.days).filter((d) => p.days[d] > 0).sort().pop() ?? null;
  return { ...p, streak: { current: cur, best: Math.max(p.streak.best, cur), lastDay } };
}

/** Combineert twee voortgangen (bijv. lokaal + account) zonder iets kwijt te raken. */
export function merge(a: Progress, b: Progress): Progress {
  const out = empty();
  out.xp = Math.max(a.xp, b.xp);
  out.dagdoel = (a.updatedAt >= b.updatedAt ? a : b).dagdoel;
  for (const src of [a, b]) {
    for (const [d, n] of Object.entries(src.days)) out.days[d] = Math.max(out.days[d] ?? 0, n);
    for (const [id, s] of Object.entries(src.cards)) {
      const cur = out.cards[id];
      if (!cur || s.r > cur.r || (s.r === cur.r && s.d > cur.d)) out.cards[id] = s;
    }
    for (const [id, q] of Object.entries(src.quiz)) {
      const cur = out.quiz[id];
      if (!cur || q[1] > cur[1]) out.quiz[id] = q;
    }
    for (const [id, sc] of Object.entries(src.casussen)) out.casussen[id] = Math.max(out.casussen[id] ?? 0, sc);
  }
  out.streak.best = Math.max(a.streak.best, b.streak.best);
  out.updatedAt = Math.max(a.updatedAt, b.updatedAt);
  return withStreak(out);
}

function loadLocal(): Progress {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return withStreak({ ...empty(), ...JSON.parse(raw) });
  } catch {}
  return empty();
}

type Ctx = {
  progress: Progress;
  ready: boolean;
  user: User | null;
  syncing: boolean;
  firebaseEnabled: boolean;
  reviewCard: (id: string, rating: Rating) => void;
  recordQuiz: (pageId: string | undefined, correct: boolean, xp?: number) => void;
  recordCasus: (id: string, score: number, xp: number) => void;
  addXp: (xp: number) => void;
  setDagdoel: (n: number) => void;
  reset: () => void;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>(empty);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(progress);
  latest.current = progress;
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  // lokaal laden
  useEffect(() => {
    setProgress(loadLocal());
    setReady(true);
  }, []);

  // inloggen volgen + account-voortgang samenvoegen
  useEffect(() => {
    const f = fb();
    if (!f) return;
    let unsub = () => {};
    (async () => {
      const { onAuthStateChanged } = await import("firebase/auth");
      const { doc, getDoc } = await import("firebase/firestore");
      unsub = onAuthStateChanged(f.auth, async (u) => {
        setUser(u);
        if (!u) return;
        setSyncing(true);
        try {
          const snap = await getDoc(doc(f.db, "users", u.uid));
          const remote = snap.exists() ? ({ ...empty(), ...(snap.data().progress as Progress) } as Progress) : null;
          const merged = remote ? merge(latest.current, remote) : latest.current;
          setProgress(merged);
          await saveRemote(u, merged);
        } catch (e) {
          console.error("[sync] laden mislukt", e);
        } finally {
          setSyncing(false);
        }
      });
    })();
    return () => unsub();
  }, []);

  async function saveRemote(u: User, p: Progress) {
    const f = fb();
    if (!f) return;
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    await setDoc(
      doc(f.db, "users", u.uid),
      { progress: p, naam: u.displayName ?? null, email: u.email ?? null, bijgewerkt: serverTimestamp() },
      { mergeFields: ["progress", "naam", "email", "bijgewerkt"] },
    );
  }

  // opslaan bij elke wijziging (lokaal direct, account vertraagd)
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(progress));
    } catch {}
    if (!userRef.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const u = userRef.current;
      if (u) saveRemote(u, latest.current).catch((e) => console.error("[sync] opslaan mislukt", e));
    }, 2500);
  }, [progress, ready]);

  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === "hidden" && userRef.current && saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveRemote(userRef.current, latest.current).catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, []);

  const bump = useCallback((p: Progress, xp: number): Progress => {
    const today = dayKey();
    return withStreak({ ...p, xp: p.xp + xp, days: { ...p.days, [today]: (p.days[today] ?? 0) + 1 }, updatedAt: Date.now() });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      progress,
      ready,
      user,
      syncing,
      firebaseEnabled,
      reviewCard: (id, rating) =>
        setProgress((p) => bump({ ...p, cards: { ...p.cards, [id]: schedule(p.cards[id], rating) } }, rating >= 2 ? XP.kaartGoed : XP.kaart)),
      recordQuiz: (pageId, correct, xp = XP.quizGoed) =>
        setProgress((p) => {
          const quiz = { ...p.quiz };
          if (pageId) {
            const [g, t] = quiz[pageId] ?? [0, 0];
            quiz[pageId] = [g + (correct ? 1 : 0), t + 1];
          }
          return bump({ ...p, quiz }, correct ? xp : 1);
        }),
      recordCasus: (id, score, xp) =>
        setProgress((p) => bump({ ...p, casussen: { ...p.casussen, [id]: Math.max(p.casussen[id] ?? 0, score) } }, xp)),
      addXp: (xp) => setProgress((p) => bump(p, xp)),
      setDagdoel: (n) => setProgress((p) => ({ ...p, dagdoel: n, updatedAt: Date.now() })),
      reset: () => setProgress({ ...empty(), updatedAt: Date.now() }),
    }),
    [progress, ready, user, syncing, bump],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const c = useContext(ProgressContext);
  if (!c) throw new Error("useProgress buiten ProgressProvider");
  return c;
}

export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 40)) + 1;
  const from = 40 * (level - 1) ** 2;
  const to = 40 * level ** 2;
  return { level, from, to, pct: (xp - from) / (to - from) };
}

export const RANGEN = [
  "Stagiair",
  "Bijrijder",
  "Ambulanceverpleegkundige i.o.",
  "Ambulanceverpleegkundige",
  "Senior ambulanceverpleegkundige",
  "Praktijkopleider",
  "MMT-waardig",
  "LPA-legende",
];
export function rang(level: number) {
  return RANGEN[Math.min(RANGEN.length - 1, Math.floor((level - 1) / 3))];
}
