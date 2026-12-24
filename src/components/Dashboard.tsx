"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useProgress, levelInfo, rang } from "@/lib/progress";
import { PROTOCOLS, THEMA, THEMAS, pageHref } from "@/lib/data";
import { pageMastery, themaMastery, totalMastery, masteryColor } from "@/lib/mastery";
import { INZETTEN, inzetKey, volgendeInzet } from "@/lib/inzet";
import { dayKey, addDays } from "@/lib/dates";
import { Ring, Bar } from "./Ring";

export function Dashboard() {
  const { progress, ready, user, firebaseEnabled } = useProgress();
  const lv = levelInfo(progress.xp);
  const next = useMemo(() => (ready ? volgendeInzet(progress) : null), [progress, ready]);
  const gedaan = INZETTEN.filter((i) => progress.casussen[inzetKey(i.id)] !== undefined).length;
  const today = dayKey();
  const vandaag = progress.days[today] ?? 0;
  const tot = totalMastery(progress);

  const protos = useMemo(
    () => PROTOCOLS.map((p) => ({ p, m: pageMastery(p.id, progress), inzet: volgendeInzet(progress, p.id) })),
    [progress],
  );
  const zwakste = [...protos].filter((x) => x.m.seen > 0).sort((a, b) => a.m.pct - b.m.pct).slice(0, 5);
  const week = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));

  if (!ready) return <div className="py-20 text-center text-slate-400">Laden…</div>;

  return (
    <div className="space-y-6">
      {next && (
        <Link
          href={`/inzet/${next.id}`}
          className="group block overflow-hidden rounded-2xl bg-ambu-geel p-5 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg sm:p-6"
        >
          <div className="flex items-center gap-4">
            <span className="text-5xl transition group-hover:scale-110">🚨</span>
            <div className="flex-1">
              <div className="text-xs font-bold uppercase tracking-wide text-ambu-donker/70">Verder leren · volgende inzet</div>
              <div className="mt-0.5 text-xl font-extrabold text-ambu-donker">{next.titel}</div>
              <p className="mt-1 line-clamp-2 text-sm text-ambu-donker/80">
                <b>{next.melding.urgentie}</b> · {next.melding.tekst}
              </p>
              <p className="mt-2 text-xs text-ambu-donker/60">
                {THEMA[next.thema]?.label} · {next.niveau} · {gedaan} van {INZETTEN.length} inzetten gedaan
              </p>
            </div>
            <span className="hidden rounded-xl bg-ambu-donker px-4 py-3 font-bold text-white sm:block">Start →</span>
          </div>
        </Link>
      )}

      <section className="relative overflow-hidden rounded-2xl bg-ambu-donker p-5 text-white shadow-lg sm:p-7">
        <div className="battenburg absolute inset-x-0 bottom-0 h-2 opacity-90" />
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex-1">
            <p className="text-sm text-white/70">{user ? `Hoi ${user.displayName?.split(" ")[0] ?? ""}!` : "Welkom!"}</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              Level {lv.level} · <span className="text-ambu-geel">{rang(lv.level)}</span>
            </h1>
            <div className="mt-3 max-w-sm">
              <Bar pct={lv.pct} color="#ffe500" />
              <p className="mt-1 text-xs text-white/60">
                {progress.xp - lv.from} / {lv.to - lv.from} punten naar level {lv.level + 1}
              </p>
            </div>
          </div>
          <div className="flex gap-5 text-center">
            <Stat big={`🔥 ${progress.streak.current}`} small={`streak · record ${progress.streak.best}`} />
            <Stat big={`${vandaag}/${progress.dagdoel}`} small="dagdoel" />
            <Stat big={`${Math.round(tot.pct * 100)}%`} small="LPA beheerst" />
          </div>
        </div>
      </section>

      {!user && firebaseEnabled && (
        <Link href="/account" className="block rounded-xl border border-ambu-groen/30 bg-ambu-groen/5 p-3 text-sm text-ambu-groen">
          💾 Je voortgang staat nu alleen in deze browser. <b>Log in</b> om hem op al je apparaten te bewaren.
        </Link>
      )}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Action href="/casussen" emoji="🚑" title="Alle inzetten" sub="Kies zelf een casus" />
        <Action href="/naslag" emoji="📖" title="Naslag" sub="Protocollen en theorie" />
        <Action href="/quiz?snel=1" emoji="⚡" title="Snelronde" sub="60 seconden doseringen" />
        <Action href="/rekenen" emoji="🧮" title="Rekentrainer" sub="mg/kg bij kinderen" />
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-bold">Laatste 14 dagen</h2>
        <div className="flex gap-1.5">
          {week.map((d) => {
            const n = progress.days[d] ?? 0;
            const pct = Math.min(1, n / progress.dagdoel);
            return (
              <div key={d} className="flex flex-1 flex-col items-center gap-1" title={`${d}: ${n} activiteiten`}>
                <div className="flex h-16 w-full items-end overflow-hidden rounded-md bg-slate-100">
                  <div className="w-full rounded-md" style={{ height: `${Math.max(n ? 8 : 0, pct * 100)}%`, background: pct >= 1 ? "#0f9b8e" : "#ffe500" }} />
                </div>
                <span className="text-[10px] text-slate-400">{d.slice(8)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-bold">Beheersing per thema</h2>
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {THEMAS.filter((t) => t.key !== "overig").map((t) => {
            const m = themaMastery(t.key, progress);
            if (!m.total) return null;
            return (
              <Link key={t.key} href="/casussen" className="flex flex-col items-center gap-1 rounded-xl p-2 text-center hover:bg-slate-50">
                <Ring pct={m.pct} />
                <span className="text-xs font-medium leading-tight">{t.label}</span>
                <span className="text-[10px] text-slate-400">
                  {m.seen}/{m.total}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {zwakste.length > 0 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-bold">Hier zitten je gaten 🎯</h2>
          <ul className="space-y-2">
            {zwakste.map(({ p, m, inzet }) => (
              <li key={p.id} className="flex items-center gap-3">
                <Link href={pageHref(p.id)} className="w-1/2 truncate text-sm hover:underline">
                  {p.title}
                </Link>
                <div className="flex-1">
                  <Bar pct={m.pct} />
                </div>
                <Link
                  href={inzet ? `/inzet/${inzet.id}` : `/quiz?p=${encodeURIComponent(p.id)}`}
                  className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium hover:bg-slate-200"
                >
                  {inzet ? "Inzet" : "Quiz"}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-bold">Alle protocollen</h2>
        <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {protos.map(({ p, m }) => (
            <Link key={p.id} href={pageHref(p.id)} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-slate-50">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: masteryColor(m.pct) }} />
              <span className="flex-1 truncate">{p.title}</span>
              <span className="text-xs tabular-nums text-slate-400">{Math.round(m.pct * 100)}%</span>
            </Link>
          ))}
        </div>
      </section>

      <Link href="/feedback" className="block rounded-xl bg-white p-4 text-center text-sm shadow-sm hover:bg-slate-50">
        💬 Iets gezien dat niet klopt, of een idee? <b>Geef feedback</b>
      </Link>
    </div>
  );
}

function Stat({ big, small }: { big: string; small: string }) {
  return (
    <div>
      <div className="text-2xl font-extrabold">{big}</div>
      <div className="text-[11px] text-white/60">{small}</div>
    </div>
  );
}

function Action({ href, emoji, title, sub, hot }: { href: string; emoji: string; title: string; sub: string; hot?: boolean }) {
  return (
    <Link
      href={href}
      className={`group flex items-center gap-3 rounded-2xl p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${hot ? "bg-ambu-geel" : "bg-white"}`}
    >
      <span className="text-3xl transition group-hover:scale-110">{emoji}</span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-xs text-slate-600">{sub}</span>
      </span>
    </Link>
  );
}
