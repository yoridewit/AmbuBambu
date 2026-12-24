"use client";
import Link from "next/link";
import { useState } from "react";
import { useIsAdmin } from "@/lib/feedback";
import { fb } from "@/lib/firebase";
import { useProgress, levelInfo, rang } from "@/lib/progress";

export function Account() {
  const { user, syncing, firebaseEnabled, progress, setDagdoel, reset } = useProgress();
  const admin = useIsAdmin();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function run(fn: () => Promise<unknown>) {
    setFout(null);
    setBezig(true);
    try {
      await fn();
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      setFout(MELDINGEN[code] ?? (e as Error).message);
    } finally {
      setBezig(false);
    }
  }
  const google = () =>
    run(async () => {
      const f = fb()!;
      const { GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
      await signInWithPopup(f.auth, new GoogleAuthProvider());
    });
  const login = (nieuw: boolean) =>
    run(async () => {
      const f = fb()!;
      const a = await import("firebase/auth");
      if (nieuw) await a.createUserWithEmailAndPassword(f.auth, email, pw);
      else await a.signInWithEmailAndPassword(f.auth, email, pw);
    });
  const logout = () =>
    run(async () => {
      const { signOut } = await import("firebase/auth");
      await signOut(fb()!.auth);
    });

  const lv = levelInfo(progress.xp);

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="text-2xl font-extrabold">👤 Account</h1>

      {!firebaseEnabled ? (
        <div className="rounded-2xl bg-orange-50 p-4 text-sm text-orange-900">
          Inloggen is nog niet ingesteld. Je voortgang wordt in deze browser bewaard. Zie de README om Firebase te koppelen (vul <code>.env.local</code> in).
        </div>
      ) : user ? (
        <div className="space-y-3 rounded-2xl bg-white p-5 shadow-sm">
          <p>
            Ingelogd als <b>{user.displayName ?? user.email}</b>
            {admin && <span className="ml-2 rounded-full bg-ambu-geel px-2 py-0.5 text-xs font-semibold">🔑 admin</span>}
          </p>
          <p className="text-sm text-slate-500">{syncing ? "⏳ Synchroniseren…" : "✅ Je voortgang wordt in je account bewaard."}</p>
          {admin && (
            <Link href="/admin/feedback" className="block font-semibold text-blue-700 underline">
              Feedback van testers bekijken
            </Link>
          )}
          <button onClick={logout} disabled={bezig} className="rounded-xl bg-slate-100 px-4 py-2 font-semibold">
            Uitloggen
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Log in om je voortgang op al je apparaten te bewaren. Wat je al in deze browser hebt gedaan, wordt samengevoegd.</p>
          <button onClick={google} disabled={bezig} className="w-full rounded-xl border-2 border-slate-200 py-3 font-semibold hover:bg-slate-50">
            Inloggen met Google
          </button>
          <div className="text-center text-xs text-slate-400">of met e-mail</div>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="e-mailadres" className="w-full rounded-xl border-2 border-slate-200 px-3 py-2" />
          <input value={pw} onChange={(e) => setPw(e.target.value)} type="password" placeholder="wachtwoord (min. 6 tekens)" className="w-full rounded-xl border-2 border-slate-200 px-3 py-2" />
          <div className="flex gap-2">
            <button onClick={() => login(false)} disabled={bezig} className="flex-1 rounded-xl bg-ambu-groen py-2 font-semibold text-white">
              Inloggen
            </button>
            <button onClick={() => login(true)} disabled={bezig} className="flex-1 rounded-xl bg-slate-100 py-2 font-semibold">
              Account maken
            </button>
          </div>
          {fout && <p className="text-sm text-red-600">{fout}</p>}
        </div>
      )}

      <div className="space-y-3 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">Jouw stats</h2>
        <p className="text-sm">
          Level {lv.level} ({rang(lv.level)}) · {progress.xp} punten · streak {progress.streak.current} (record {progress.streak.best}) ·{" "}
          {Object.keys(progress.cards).length} kaarten geleerd
        </p>
        <label className="flex items-center gap-3 text-sm">
          Dagdoel (activiteiten per dag)
          <input
            type="number"
            min={5}
            max={300}
            value={progress.dagdoel}
            onChange={(e) => setDagdoel(Math.max(5, Number(e.target.value) || 30))}
            className="w-20 rounded-lg border border-slate-200 px-2 py-1"
          />
        </label>
        <button
          onClick={() => {
            if (window.confirm("Weet je zeker dat je al je voortgang wilt wissen?")) reset();
          }}
          className="text-xs text-red-600 underline"
        >
          Voortgang wissen
        </button>
      </div>
    </div>
  );
}

const MELDINGEN: Record<string, string> = {
  "auth/invalid-credential": "E-mail of wachtwoord klopt niet.",
  "auth/invalid-email": "Dat is geen geldig e-mailadres.",
  "auth/weak-password": "Kies een wachtwoord van minimaal 6 tekens.",
  "auth/email-already-in-use": "Er bestaat al een account met dit e-mailadres.",
  "auth/popup-closed-by-user": "Het inlogvenster is gesloten.",
  "auth/unauthorized-domain": "Dit domein staat niet in Firebase > Authentication > Settings > Authorized domains.",
};
