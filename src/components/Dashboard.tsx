"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useProgress, levelInfo, rang } from "@/lib/progress";
import { PROTOCOLS, THEMA, THEMAS, pageHref } from "@/lib/data";
import { pageMastery, themaMastery, totalMastery, masteryColor } from "@/lib/mastery";
import { INZETTEN, inzetKey, volgendeInzet } from "@/lib/inzet";
import { dayKey, addDays } from "@/lib/dates";
import { Ring, Bar } from "./Ring";
import { Icon, type IconNaam } from "./Icon";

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
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h1 className="text-xl font-bold">{user ? `Hoi ${user.displayName?.split(" ")[0] ?? ""}!` : "Welkom!"}</h1>
        <p className="text-sm font-semibold text-slate-500">
          Level {lv.level} · {rang(lv.level)}
        </p>
      </div>

      {next && (
        <Link href={`/inzet/${next.id}`} className="kaart group relative block overflow-hidden rounded-[1.625rem] bg-ambu-blauw p-5 text-white sm:p-7">
          {/* twee ambulancestrepen in de hoek */}
          <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute top-0 right-0 h-28 w-28">
            <path d="M50 0H72L100 28V50Z" fill="#d5281b" />
            <path d="M16 0H38L100 62V84Z" fill="#f6ea2d" />
          </svg>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="rounded-lg bg-ambu-rood px-2 py-0.5 font-bold">{next.melding.urgentie}</span>
            Volgende inzet
          </div>
          <h2 className="mt-9 text-2xl leading-tight font-bold sm:mt-4 sm:max-w-2xl sm:text-3xl">{next.titel}</h2>
          <p className="mt-2 line-clamp-2 max-w-2xl text-[15px] text-white/85">{next.melding.tekst}</p>
          <p className="mt-2 text-xs text-white/70">
            {THEMA[next.thema]?.label} · {next.niveau} · {gedaan} van {INZETTEN.length} inzetten gedaan
          </p>
          <span className="mt-4 flex h-12 items-center justify-center rounded-full bg-white font-bold text-ambu-blauw group-hover:bg-ambu-geel group-hover:text-ambu-donker sm:w-60">
            Start de inzet
          </span>
        </Link>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center gap-3 text-sm">
          <span>Dagdoel</span>
          <div className="flex-1">
            <Bar pct={Math.min(1, vandaag / progress.dagdoel)} color="#1f479d" />
          </div>
          <b>
            {vandaag}/{progress.dagdoel}
          </b>
        </div>
        <p className="text-xs text-slate-500">
          {progress.streak.current} dagen op rij (record {progress.streak.best}) · {Math.round(tot.pct * 100)}% LPA beheerst · {progress.xp - lv.from}/{lv.to - lv.from} punten naar level{" "}
          {lv.level + 1}
        </p>
      </div>

      {!user && firebaseEnabled && (
        <Link href="/account" className="block rounded-xl border border-ambu-blauw/30 bg-ambu-blauw/5 p-3 text-sm text-ambu-blauw">
          Je voortgang staat nu alleen in deze browser. <b>Log in</b> om hem op al je apparaten te bewaren.
        </Link>
      )}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Action href="/casussen" icon="ambu" vorm="rounded-full" title="Alle inzetten" sub="Kies zelf een casus" />
        <Action href="/naslag" icon="boek" vorm="rounded-full rounded-br-md" title="Naslag" sub="Protocollen en theorie" />
        <Action href="/quiz?snel=1" icon="klok" vorm="rounded-2xl" title="Snelronde" sub="60 seconden doseringen" />
        <Action href="/rekenen" icon="ampul" vorm="rounded-full rounded-tl-md" title="Rekentrainer" sub="mg/kg bij kinderen" />
      </section>

      <section className="rounded-2xl bg-white p-5 kaart">
        <h2 className="mb-3 font-bold">Laatste 14 dagen</h2>
        <div className="flex gap-1.5">
          {week.map((d) => {
            const n = progress.days[d] ?? 0;
            const pct = Math.min(1, n / progress.dagdoel);
            return (
              <div key={d} className="flex flex-1 flex-col items-center gap-1" title={`${d}: ${n} activiteiten`}>
                <div className="flex h-16 w-full items-end overflow-hidden rounded-md bg-slate-100">
                  <div className="w-full rounded-md" style={{ height: `${Math.max(n ? 8 : 0, pct * 100)}%`, background: pct >= 1 ? "#1f479d" : "#8aa0d6" }} />
                </div>
                <span className="text-[10px] text-slate-400">{d.slice(8)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 kaart">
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
        <section className="rounded-2xl bg-white p-5 kaart">
          <h2 className="mb-3 font-bold">Hier zitten je gaten</h2>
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

      <section className="rounded-2xl bg-white p-5 kaart">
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

      <Link href="/feedback" className="block rounded-xl bg-white p-4 text-center text-sm kaart hover:bg-slate-50">
        Iets gezien dat niet klopt, of een idee? <b>Geef feedback</b>
      </Link>
    </div>
  );
}

function Action({ href, icon, vorm, title, sub }: { href: string; icon: IconNaam; vorm: string; title: string; sub: string }) {
  return (
    <Link href={href} className="kaart group flex items-center gap-3 rounded-2xl bg-white p-2.5 hover:bg-ambu-blauw/5">
      <span className={`grid h-12 w-12 shrink-0 place-items-center bg-ambu-blauw/10 text-ambu-blauw ${vorm}`}>
        <Icon naam={icon} size={24} />
      </span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-slate-500">{sub}</span>
      </span>
    </Link>
  );
}
