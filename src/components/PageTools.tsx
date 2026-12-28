"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { pageMastery, masteryColor } from "@/lib/mastery";
import { volgendeInzet } from "@/lib/inzet";
import { Ring } from "./Ring";

export function MasteryDot({ id }: { id: string }) {
  const { progress, ready } = useProgress();
  const m = pageMastery(id, progress);
  if (!ready || !m.total) return <span className="h-2.5 w-2.5 shrink-0" />;
  return <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: masteryColor(m.pct) }} title={`${Math.round(m.pct * 100)}% beheerst`} />;
}

export function PageTools({ id, isProtocol }: { id: string; isProtocol: boolean }) {
  const { progress, ready } = useProgress();
  const m = pageMastery(id, progress);
  const q = progress.quiz[id];
  const inzet = ready ? volgendeInzet(progress, id) : null;
  if (!isProtocol && !inzet && !q) return null;
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 kaart">
      {ready && <Ring pct={m.pct} size={60} />}
      <div className="flex-1 text-sm">
        <div className="font-bold">Jouw beheersing</div>
        <div className="text-slate-500">{q ? `${q[0]} van ${q[1]} vragen goed` : "Nog geen vragen over dit onderwerp beantwoord"}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        {inzet && (
          <Link href={`/inzet/${inzet.id}`} className="rounded-full bg-ambu-blauw px-3 py-2 text-sm font-semibold text-white">
            Oefen in een inzet
          </Link>
        )}
        {isProtocol && (
          <Link href={`/quiz?p=${encodeURIComponent(id)}`} className="rounded-full bg-ambu-blauw text-white px-3 py-2 text-sm font-semibold">
            Quiz
          </Link>
        )}
      </div>
    </div>
  );
}
