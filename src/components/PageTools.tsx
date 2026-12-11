"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { pageMastery, masteryColor } from "@/lib/mastery";
import { CARDS, PAGE } from "@/lib/data";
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
  const n = CARDS.filter((c) => c.pageId === id).length;
  const q = progress.quiz[id];
  if (!n && !isProtocol) return null;
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
      {ready && n > 0 && <Ring pct={m.pct} size={60} />}
      <div className="flex-1 text-sm">
        <div className="font-bold">Jouw beheersing</div>
        <div className="text-slate-500">
          {m.seen}/{n} kaarten gezien{q ? ` · quiz ${q[0]}/${q[1]} goed` : ""}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {n > 0 && (
          <Link href={`/leerpad/${PAGE[id]?.cat}/${PAGE[id]?.slug}`} className="rounded-xl bg-ambu-groen px-3 py-2 text-sm font-semibold text-white">
            🧭 Leren ({n} kaarten)
          </Link>
        )}
        {isProtocol && (
          <Link href={`/quiz?p=${encodeURIComponent(id)}`} className="rounded-xl bg-ambu-geel px-3 py-2 text-sm font-semibold">
            ❓ Quiz
          </Link>
        )}
      </div>
    </div>
  );
}
